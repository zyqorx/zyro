// zyroapp server: no packages needed. Node 12+ (13.14 for Windows 7)
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const DB=path.join(__dirname,'data.json'),PORT=process.env.PORT||3000;
let db={users:{},chats:{},statuses:[]};
if(fs.existsSync(DB))db=JSON.parse(fs.readFileSync(DB,'utf8'));
const tokens=new Map(),signals=new Map();let ver=1,timer;
function save(){ver++;clearTimeout(timer);timer=setTimeout(()=>{fs.writeFileSync(DB+'.tmp',JSON.stringify(db));fs.renameSync(DB+'.tmp',DB)},300)}
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const user=n=>has(db.users,n)?db.users[n]:null;
const hash=(p,s)=>crypto.scryptSync(p,s,32).toString('hex');
const img=s=>typeof s==='string'&&s.length<1500000&&/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+\/=]+$/.test(s)?s:'';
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
 const u=user(me),pub=n=>({username:n,name:user(n).name,avatar:user(n).avatar}),seen=new Set([me,...u.friends,...u.requests,...u.blocked]);
 const chats=Object.values(db.chats).filter(c=>c.members.includes(me));chats.forEach(c=>c.members.forEach(m=>seen.add(m)));
 const people={};seen.forEach(n=>people[n]=pub(n));
 db.statuses=db.statuses.filter(s=>Date.now()-s.time<864e5);
 return{v:ver,signals:sig,me,open:u.open,friends:u.friends,requests:u.requests,blocked:u.blocked,people,
 chats:chats.map(c=>Object.assign({},c,{msgs:c.msgs.filter(m=>!u.blocked.includes(m.from)).slice(-100)})),
 statuses:db.statuses.filter(s=>s.from===me||(u.friends.includes(s.from)&&!blocked(me,s.from)))}},
profile(b,me){const u=user(me);if(b.name)u.name=txt(b.name,30);if(b.avatar)u.avatar=img(b.avatar);if(typeof b.open==='boolean')u.open=b.open;save()},
friend(b,me){const n=txt(b.user,20).toLowerCase(),u=user(n),mine=user(me);
 if(!u||n===me||blocked(me,n))fail('ما تقدر ترسل لهذا اليوزر');if(mine.friends.includes(n))fail('هو صديقك من قبل');
 if(!u.open)fail('هذا الشخص موقف استقبال الطلبات');if(!u.requests.includes(me))u.requests.push(me);save()},
answer(b,me){const u=user(me),n=b.user;if(!u.requests.includes(n))return;u.requests=u.requests.filter(x=>x!==n);
 if(b.ok&&!blocked(me,n)){u.friends.push(n);user(n).friends.push(me);const id=[me,n].sort().join('-');
 if(!has(db.chats,id))db.chats[id]={id,group:false,members:[me,n],msgs:[]}}save()},
block(b,me){const u=user(me);if(!user(b.user)||b.user===me)return;u.blocked=u.blocked.filter(x=>x!==b.user);if(b.on)u.blocked.push(b.user);u.requests=u.requests.filter(x=>x!==b.user);save()},
group(b,me){const m=(Array.isArray(b.members)?b.members:[]).filter(n=>user(me).friends.includes(n)&&!blocked(me,n));
 const id='g'+crypto.randomBytes(6).toString('hex');db.chats[id]={id,group:true,name:txt(b.name,40)||'جروب',owner:me,members:[me,...new Set(m)],msgs:[]};save();return{id}},
add(b,me){const c=chat(me,b.chat);if(!c.group||c.owner!==me)fail('بس صاحب الجروب يضيف');if(!user(me).friends.includes(b.user)||blocked(me,b.user))fail('تقدر تضيف أصدقاءك فقط');if(!c.members.includes(b.user))c.members.push(b.user);save()},
leave(b,me){const c=chat(me,b.chat);if(!c.group)return;c.members=c.members.filter(x=>x!==me);if(c.owner===me)c.owner=c.members[0];if(!c.members.length)delete db.chats[c.id];save()},
send(b,me){const c=chat(me,b.chat);if(!c.group&&blocked(...c.members))fail('المحادثة محظورة');const t=txt(b.text),i=img(b.img);if(!t&&!i)return;
 c.msgs.push({id:crypto.randomBytes(8).toString('hex'),from:me,text:t,img:i,time:Date.now()});c.msgs=c.msgs.slice(-500);save()},
del(b,me){const c=chat(me,b.chat);c.msgs=c.msgs.filter(m=>!(m.id===b.id&&m.from===me));save()},
status(b,me){const t=txt(b.text,200),i=img(b.img);if(t||i)db.statuses.push({from:me,text:t,img:i,time:Date.now()});save()},
signal(b,me){const n=b.to;if(!user(n)||!user(me).friends.includes(n)||blocked(me,n))fail('الاتصال للأصدقاء فقط');const q=signals.get(n)||[];q.push({from:me,data:b.data});signals.set(n,q.slice(-10))}
};
const types={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png'};
http.createServer((req,res)=>{
 const send=(c,o)=>{res.writeHead(c,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(o))};
 if(req.method==='POST'&&req.url.startsWith('/api/')){let body='';
  req.on('data',d=>{body+=d;if(body.length>2e6)req.destroy()});
  req.on('end',()=>{try{const name=req.url.slice(5),b=JSON.parse(body||'{}');if(!has(api,name))return send(404,{});
   const me=tokens.get(b.token);if(name!=='login'&&name!=='register'&&!me)return send(401,{error:'سجّل دخولك'});
   send(200,api[name](b,me)||{})}catch(e){send(400,{error:e.user?e.message:'طلب غير صالح'})}});return}
 const f=path.basename(req.url.split('?')[0])||'index.html',p=path.join(__dirname,'public',f);
 if(!fs.existsSync(p))return send(404,{});res.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain'});fs.createReadStream(p).pipe(res);
}).listen(PORT,()=>console.log('zyroapp: http://localhost:'+PORT));
