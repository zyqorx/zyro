// zyroapp server: no packages needed for the file mode. Node 12+ (13.14 for Windows 7)
// Data lives in data.json locally, or in Postgres when DATABASE_URL is set (Neon free tier),
// so a restart on a free host no longer wipes accounts and messages.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const DB=path.join(__dirname,'data.json'),PORT=process.env.PORT||3000;
const DBURL=(process.env.DATABASE_URL||'').replace(/[?&]channel_binding=[^&]*/,'');
let db={users:{},chats:{},statuses:[]};
let pool=null;
if(!DBURL&&fs.existsSync(DB)){try{db=JSON.parse(fs.readFileSync(DB,'utf8'))}catch(e){console.error('data.json unreadable:',e.message)}}
const tokens=new Map(),signals=new Map(),presence=new Map();let ver=1,timer;

async function initStore(){
 if(!DBURL){console.log('storage: data.json (no DATABASE_URL)');return}
 const {Pool}=require('pg');
 pool=new Pool({connectionString:DBURL,ssl:{rejectUnauthorized:false},max:3});
 await pool.query('create table if not exists zyro_state (id int primary key, doc jsonb not null, updated timestamptz not null default now())');
 const r=await pool.query('select doc from zyro_state where id=1');
 if(r.rows.length&&r.rows[0].doc)db=r.rows[0].doc;
 console.log('storage: postgres, loaded',Object.keys(db.users||{}).length,'users');
}

function save(){
 ver++;clearTimeout(timer);
 timer=setTimeout(()=>{
 const snap=JSON.stringify(db);
 if(pool){
 pool.query('insert into zyro_state (id,doc,updated) values (1,$1::jsonb,now()) on conflict (id) do update set doc=excluded.doc, updated=now()',[snap])
 .catch(e=>console.error('save failed:',e.message));
 return;
 }
 try{fs.writeFileSync(DB+'.tmp',snap);fs.renameSync(DB+'.tmp',DB)}catch(e){console.error('save failed:',e.message)}
 },300);
}
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const user=n=>has(db.users,n)?db.users[n]:null;
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
const img=s=>typeof s==='string'&&s.length<1500000&&/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+\/=]+$/.test(s)?s:'';
const aud=s=>typeof s==='string'&&s.length<1600000&&/^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+$/i.test(s)?s:'';
const txt=(s,n)=>String(s||'').trim().slice(0,n||2000);
const blocked=(a,b)=>user(a).blocked.includes(b)||user(b).blocked.includes(a);
function fail(m){const e=new Error(m);e.user=true;throw e}
function login(n){const t=crypto.randomBytes(24).toString('hex');tokens.set(t,n);return{token:t}}
function chat(me,id){const c=has(db.chats,id)?db.chats[id]:null;if(!c||!c.members.includes(me))fail('المحادثة غير موجودة');return c}
const api={
register(b){const n=txt(b.username,20).toLowerCase(),p=String(b.password||'');
 if(!/^[a-z][a-z0-9_]{2,19}$/.test(n))fail('اليوزر: من 3 إلى 20 حرف إنجليزي أو رقم ويبدأ بحرف');
 if(p.length<6)fail('كلمة السر 6 خانات على الأقل');if(user(n))fail('اليوزر محجوز');
 const salt=crypto.randomBytes(12).toString('hex');
 db.users[n]={salt,pass:hash(p,salt),name:n,avatar:'',open:true,friends:[],requests:[],blocked:[]};save();return login(n)},
login(b){const n=txt(b.username,20).toLowerCase(),u=user(n);if(!u||hash(String(b.password||''),u.salt)!==u.pass)fail('اليوزر أو كلمة السر غلط');return login(n)},
sync(b,me){const sig=signals.get(me)||[];signals.delete(me);if(b.v===ver)return{v:ver,signals:sig};
 const u=user(me),pub=n=>{const p=user(n),at=presence.get(n)||0;return{username:n,name:p.name,avatar:p.avatar,seenAt:at,online:Date.now()-at<70000}},seen=new Set([me,...u.friends,...u.requests,...u.blocked]);
 const chats=Object.values(db.chats).filter(c=>c.members.includes(me));chats.forEach(c=>c.members.forEach(m=>seen.add(m)));
 const people={};seen.forEach(n=>people[n]=pub(n));
 db.statuses=db.statuses.filter(s=>Date.now()-s.time<864e5);
 return{v:ver,signals:sig,me,open:u.open,friends:u.friends,requests:u.requests,blocked:u.blocked,people,
 chats:chats.map(c=>Object.assign({},c,{msgs:c.msgs.filter(m=>!u.blocked.includes(m.from)).slice(-100)})),
 statuses:db.statuses.filter(s=>s.from===me||(u.friends.includes(s.from)&&!blocked(me,s.from))).map(s=>s.from===me
  ?{id:s.id,from:s.from,text:s.text,img:s.img,time:s.time,seenCount:(s.seen||[]).length}
  :{id:s.id,from:s.from,text:s.text,img:s.img,time:s.time,seenByMe:(s.seen||[]).indexOf(me)>-1})}},
profile(b,me){const u=user(me);if(b.name)u.name=txt(b.name,30);if(b.avatar)u.avatar=img(b.avatar);if(typeof b.open==='boolean')u.open=b.open;save()},
friend(b,me){const n=txt(b.user,20).toLowerCase(),u=user(n),mine=user(me);
 if(!u||n===me||blocked(me,n))fail('ما تقدر ترسل لهذا اليوزر');if(mine.friends.includes(n))fail('هو صديقك من قبل');
 if(!u.open)fail('هذا الشخص موقف استقبال الطلبات');if(!u.requests.includes(me))u.requests.push(me);save()},
answer(b,me){const u=user(me),n=b.user;if(!u.requests.includes(n))return;u.requests=u.requests.filter(x=>x!==n);
 if(b.ok&&!blocked(me,n)){u.friends.push(n);user(n).friends.push(me);const id=[me,n].sort().join('-');
 if(!has(db.chats,id))db.chats[id]={id,group:false,members:[me,n],msgs:[]}}save()},
block(b,me){const u=user(me);if(!user(b.user)||b.user===me)return;u.blocked=u.blocked.filter(x=>x!==b.user);if(b.on)u.blocked.push(b.user);u.requests=u.requests.filter(x=>x!==b.user);save()},
chan(b,me){const id='c'+crypto.randomBytes(6).toString('hex');
 db.chats[id]={id,group:true,chan:true,name:txt(b.name,40)||'قناة',owner:me,members:[me],msgs:[]};save();return{id}},
group(b,me){const m=(Array.isArray(b.members)?b.members:[]).filter(n=>user(me).friends.includes(n)&&!blocked(me,n));
 const id='g'+crypto.randomBytes(6).toString('hex');db.chats[id]={id,group:true,name:txt(b.name,40)||'جروب',owner:me,members:[me,...new Set(m)],msgs:[]};save();return{id}},
add(b,me){const c=chat(me,b.chat);if(!c.group||c.owner!==me)fail('بس صاحب الجروب يضيف');if(!user(me).friends.includes(b.user)||blocked(me,b.user))fail('تقدر تضيف أصدقاءك فقط');if(!c.members.includes(b.user))c.members.push(b.user);save()},
leave(b,me){const c=chat(me,b.chat);if(!c.group)return;c.members=c.members.filter(x=>x!==me);if(c.owner===me)c.owner=c.members[0];if(!c.members.length)delete db.chats[c.id];save()},
send(b,me){const c=chat(me,b.chat);if(c.chan&&c.owner!==me)fail('القنوات: صاحب القناة فقط يرسل');if(!c.group&&blocked(...c.members))fail('المحادثة محظورة');const t=txt(b.text),i=img(b.img),a=aud(b.aud);if(!t&&!i&&!a)return;
 const rp=b.reply&&c.msgs.some(x=>x.id===b.reply)?b.reply:null;
 c.msgs.push({id:crypto.randomBytes(8).toString('hex'),from:me,text:t,img:i,time:Date.now(),aud:a||undefined,dur:a?Math.max(0,Math.min(600,Number(b.dur)||0)):undefined,reply:rp||undefined});c.msgs=c.msgs.slice(-500);save()},
del(b,me){const c=chat(me,b.chat);c.msgs=c.msgs.filter(m=>!(m.id===b.id&&m.from===me));save()},
status(b,me){const t=txt(b.text,200),i=img(b.img);if(t||i)db.statuses.push({id:crypto.randomBytes(6).toString('hex'),from:me,text:t,img:i,time:Date.now(),seen:[]});save()},
statusSeen(b,me){const f=txt(b.from,20).toLowerCase();if(f===me)return{seen:0};if(!user(me).friends.includes(f))return;
 let n=0;db.statuses.forEach(s=>{if(s.from!==f)return;s.seen=s.seen||[];if(s.seen.indexOf(me)<0){s.seen.push(me);n++}});if(n)save();return{seen:n}},
fwd(b,me){const src=chat(me,b.chat),dst=chat(me,b.to);const m=src.msgs.filter(x=>x.id===b.id)[0];if(!m)fail('الرسالة غير موجودة');
 if(!m.text&&!m.img)return;
 dst.msgs.push({id:crypto.randomBytes(8).toString('hex'),from:me,text:m.text,img:m.img,time:Date.now(),fwd:(user(m.from)||{name:m.from}).name||m.from});
 dst.msgs=dst.msgs.slice(-500);save();return{id:dst.id}},
pin(b,me){const c=chat(me,b.chat);const m=c.msgs.filter(x=>x.id===b.id)[0];if(!m)fail('الرسالة غير موجودة');
 c.pin={id:m.id,text:txt(m.text,140),from:m.from,by:me,time:Date.now()};save()},
unpin(b,me){const c=chat(me,b.chat);delete c.pin;save()},
react(b,me){const c=chat(me,b.chat);const m=c.msgs.filter(x=>x.id===b.id)[0];if(!m)fail('الرسالة غير موجودة');
 const e=String(b.emoji||'').slice(0,8);if(!e)return;
 m.r=m.r||{};const l=m.r[e]||[];const i=l.indexOf(me);
 if(i>-1)l.splice(i,1);else l.push(me);
 if(l.length)m.r[e]=l;else delete m.r[e];
 if(!Object.keys(m.r).length)delete m.r;
 save()},
signal(b,me){const n=b.to;if(!user(n)||!user(me).friends.includes(n)||blocked(me,n))fail('الاتصال للأصدقاء فقط');const q=signals.get(n)||[];q.push({from:me,data:b.data});signals.set(n,q.slice(-10))}
};
// ---- Google sign-in (OAuth 2.0, no packages) ----
const https=require('https');
const GID=process.env.GOOGLE_CLIENT_ID||'',GSEC=process.env.GOOGLE_CLIENT_SECRET||'';
const BASE=(process.env.RENDER_EXTERNAL_URL||'https://zyro-4jah.onrender.com').replace(/\/$/,'');
const GREDIR=BASE+'/api/google/callback';
function gsig(nonce){return crypto.createHmac('sha256',GSEC||'zyro-google').update(nonce).digest('hex').slice(0,32)}
function gstate(app){const n=crypto.randomBytes(12).toString('hex')+(app?'1':'0');return n+'.'+gsig(n)}
function gapp(s){const i=String(s||'').indexOf('.');return i>0&&s.charAt(i-1)==='1'}
function gcheck(s){s=String(s||'');const i=s.indexOf('.');if(i<1)return false;
 const n=s.slice(0,i),sig=s.slice(i+1),want=gsig(n);
 return sig.length===want.length&&crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(want))}
function gpost(host,pathname,body){return new Promise((resolve,reject)=>{
 const r=https.request({hostname:host,path:pathname,method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(body)}},res=>{
  let out='';res.on('data',d=>out+=d);res.on('end',()=>{try{resolve(JSON.parse(out))}catch(e){reject(new Error('token endpoint: '+out.slice(0,160)))}})});
 r.on('error',reject);r.write(body);r.end()})}
function jwtd(t){const p=String(t||'').split('.');if(p.length<2)return null;
 try{return JSON.parse(Buffer.from(p[1].replace(/-/g,'+').replace(/_/g,'/'),'base64').toString('utf8'))}catch(e){return null}}
function uniqUser(email){
 let b=String(email||'').split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g,'').replace(/^[^a-z]+/,'');
 if(b.length<3)b='user'+crypto.randomBytes(2).toString('hex');
 b=b.slice(0,14);let n=b,i=1;
 while(user(n)){const s=String(i++);n=(b.slice(0,20-s.length)+s)}
 return n}
function googleUser(p){
 db.gsub=db.gsub||{};
 let n=db.gsub[p.sub];
 if(n&&user(n))return n;
 const em=String(p.email||'').toLowerCase();
 for(const k in db.users){if(db.users[k].email&&db.users[k].email===em){db.users[k].google=p.sub;db.gsub[p.sub]=k;save();return k}}
 n=uniqUser(em);
 const salt=crypto.randomBytes(12).toString('hex');
 db.users[n]={salt,pass:hash(crypto.randomBytes(16).toString('hex'),salt),name:txt(p.name||n,30),avatar:'',open:true,friends:[],requests:[],blocked:[],google:p.sub,email:em,gname:txt(p.name||'',30)};
 db.gsub[p.sub]=n;save();return n}

const types={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const send=(c,o)=>{res.writeHead(c,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(o))};
 if(req.method==='POST'&&req.url.startsWith('/api/')){let body='';
 req.on('data',d=>{body+=d;if(body.length>2e6)req.destroy()});
 req.on('end',()=>{try{const name=req.url.slice(5),b=JSON.parse(body||'{}');if(!has(api,name))return send(404,{});
 const me=tokens.get(b.token);if(name!=='login'&&name!=='register'&&!me)return send(401,{error:'سجّل دخولك'});if(me)presence.set(me,Date.now());
 send(200,api[name](b,me)||{})}catch(e){send(400,{error:e.user?e.message:'طلب غير صالح'})}});return}
 const gurl=req.url.split('?')[0];
 if(req.method==='GET'&&gurl==='/api/google/start'){
  if(!GID||!GSEC)return send(500,{error:'Google sign-in is not configured'});
  const wantApp=new URLSearchParams(req.url.split('?')[1]||'').get('app')==='1';
  const q=new URLSearchParams({client_id:GID,redirect_uri:GREDIR,response_type:'code',scope:'openid email profile',state:gstate(wantApp),prompt:'select_account'});
  res.writeHead(302,{Location:'https://accounts.google.com/o/oauth2/v2/auth?'+q.toString()});return res.end();
 }
 if(req.method==='GET'&&gurl==='/api/google/callback'){
  const q=new URLSearchParams(req.url.split('?')[1]||'');
  const toApp=gapp(q.get('state'));
  const back=m=>{const loc=toApp?('zyroapp://auth#gerr='+encodeURIComponent(m||'')):('/'+(m?'?gerr='+encodeURIComponent(m):''));res.writeHead(302,{Location:loc});res.end()};
  const code=q.get('code');
  if(q.get('error')||!code)return back('تم إلغاء الدخول بجوجل');
  if(!gcheck(q.get('state')))return back('طلب غير صالح');
  const body=new URLSearchParams({code:code,client_id:GID,client_secret:GSEC,redirect_uri:GREDIR,grant_type:'authorization_code'}).toString();
  gpost('oauth2.googleapis.com','/token',body).then(t=>{
   if(!t.id_token)throw new Error(t.error_description||t.error||'no id_token');
   const p=jwtd(t.id_token);
   if(!p||!p.sub)throw new Error('bad id_token');
   const n=googleUser(p);
   const tok2=login(n).token;res.writeHead(302,{Location:toApp?('zyroapp://auth#gt='+tok2):('/#gt='+tok2)});res.end();
  }).catch(e=>{console.error('google callback failed:',e.message);back('تعذر الدخول بجوجل')});
  return;
 }
 const f=path.basename(req.url.split('?')[0])||'index.html',p=path.join(__dirname,'public',f);
 if(!fs.existsSync(p))return send(404,{});res.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain'});fs.createReadStream(p).pipe(res);
});

async function boot(){
 for(let i=0;i<3;i++){
 try{await initStore();break}
 catch(e){console.error('db init failed (try '+(i+1)+'):',e.message);await new Promise(r=>setTimeout(r,2000))}
 }
 server.listen(PORT,()=>console.log('zyroapp: http://localhost:'+PORT));
}
boot();

