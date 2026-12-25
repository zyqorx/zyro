var $=function(i){return document.getElementById(i)},S=null,tok=localStorage.z,tab='chats',cur=null,v=0,busy=false;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function api(n,d){return fetch('api/'+n,{method:'POST',body:JSON.stringify(Object.assign({token:tok},d))}).then(function(r){return r.json().then(function(j){if(r.status===401){logout()}if(!r.ok)throw new Error(j.error);return j})})}
function act(n,d){return api(n,d).then(function(j){v=0;sync();return j}).catch(function(e){alert(e.message)})}
function logout(){delete localStorage.z;tok=null;location.reload()}
function auth(n){api(n,{username:$('u').value,password:$('pw').value}).then(function(j){tok=localStorage.z=j.token;start()}).catch(function(e){alert(e.message)})}
$('auth').onsubmit=function(e){e.preventDefault();auth('login')};$('reg').onclick=function(){auth('register')};$('out').onclick=logout;
function theme(){var r=document.documentElement.style;r.setProperty('--a',localStorage.a||'#3a55d9');r.setProperty('--w',localStorage.w||'#eef1f8')}
function pick(cb){var i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=function(){shrink(i.files[0],cb)};i.click()}
function shrink(f,cb){if(!f)return;var im=new Image();im.onload=function(){var k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);cb(c.toDataURL(f.type==='image/png'?'image/png':'image/jpeg',.8));URL.revokeObjectURL(im.src)};im.src=URL.createObjectURL(f)}
function av(p){return p.avatar?'<img class="av" src="'+p.avatar+'">':'<span class="av">'+esc(p.name.charAt(0))+'</span>'}
function other(c){return c.members.filter(function(m){return m!==S.me})[0]}
function title(c){return c.group?c.name:S.people[other(c)].name}
function row(p,sub,btns,attr){return'<div class="row" '+(attr||'')+'>'+av(p)+'<div><b>'+esc(p.name)+'</b><br><small>'+esc(sub)+'</small></div>'+(btns||'')+'</div>'}
function btn(a,x,l){return'<button data-a="'+a+'" data-x="'+x+'">'+l+'</button>'}
function list(){var h='';
if(tab==='chats'){h='<div class="row">'+btn('group','','جروب جديد')+'</div>';S.chats.forEach(function(c){var m=c.msgs[c.msgs.length-1];h+=row(c.group?{name:c.name}:S.people[other(c)],m?(m.text||'صورة'):'ابدأ المحادثة','','data-a="open" data-x="'+c.id+'"')})}
if(tab==='status'){h='<div class="row">'+btn('stext','','حالة نصية')+btn('simg','','حالة بصورة')+'</div>';S.statuses.slice().reverse().forEach(function(s){h+='<div class="st"><b>'+esc(S.people[s.from].name)+'</b> <small>'+new Date(s.time).toLocaleTimeString()+'</small><div>'+esc(s.text)+'</div>'+(s.img?'<img src="'+s.img+'">':'')+'</div>'})}
if(tab==='friends'){h='<div class="row">'+btn('friend','','إرسال طلب صداقة باليوزر')+'</div>';
S.requests.forEach(function(n){h+=row(S.people[n],'يبي يضيفك',btn('yes',n,'قبول')+btn('no',n,'رفض'))});
S.friends.forEach(function(n){var b=S.blocked.indexOf(n)>-1;h+=row(S.people[n],'@'+n,btn(b?'unblock':'block',n,b?'فك الحظر':'حظر'))})}
if(tab==='me'){var p=S.people[S.me];h=row(p,'@'+S.me)+'<div class="row">'+btn('name','','تغيير الاسم')+btn('avatar','','صورة البروفايل')+'</div><div class="row">'+btn('privacy','',S.open?'طلبات الصداقة: مفتوحة':'طلبات الصداقة: مقفلة')+'</div><div class="row">لون التطبيق <input type="color" data-c="a" value="'+(localStorage.a||'#3a55d9')+'"> الخلفية <input type="color" data-c="w" value="'+(localStorage.w||'#eef1f8')+'"></div>'}
$('list').innerHTML=h;document.querySelectorAll('nav button').forEach(function(b){b.className=b.dataset.t===tab?'on':''})}
function view(){var c=S.chats.filter(function(x){return x.id===cur})[0];$('bar').hidden=!c;$('app').className=c?'open':'';
if(!c){$('head').innerHTML='<b>اختر محادثة</b>';$('msgs').innerHTML='';return}
var o=other(c),h='<button id="back" data-a="back">رجوع</button><b>'+esc(title(c))+'</b>';
h+=c.group?(c.owner===S.me?btn('add',c.id,'إضافة عضو'):'')+btn('leave',c.id,'خروج من الجروب'):btn('voice',o,'مكالمة')+btn('video',o,'فيديو')+btn(S.blocked.indexOf(o)>-1?'unblock':'block',o,S.blocked.indexOf(o)>-1?'فك الحظر':'حظر');
$('head').innerHTML=h;var box=$('msgs'),end=box.scrollHeight-box.scrollTop-box.clientHeight<80;
box.innerHTML=c.msgs.map(function(m){var me=m.from===S.me;return'<div class="m'+(me?' me':'')+'"'+(me?' data-a="del" data-x="'+m.id+'"':'')+'>'+(c.group&&!me?'<small>'+esc(S.people[m.from]?S.people[m.from].name:m.from)+'</small>':'')+(m.img?'<img src="'+m.img+'">':'')+esc(m.text)+'<small>'+new Date(m.time).toLocaleTimeString()+'</small></div>'}).join('');if(end)box.scrollTop=box.scrollHeight}
function sync(){if(!tok||busy)return;busy=true;api('sync',{v:v}).then(function(j){if(j.me){S=j;v=j.v;list();view()}j.signals.forEach(signal)}).catch(function(){}).then(function(){busy=false})}
var A={open:function(x){cur=x;view();$('msgs').scrollTop=1e9},back:function(){cur=null;view()},
group:function(){var n=prompt('اسم الجروب');if(!n)return;var m=prompt('يوزرات أصدقائك، بينها فاصلة')||'';act('group',{name:n,members:m.split(/[,،\s]+/)})},
add:function(x){var u=prompt('يوزر الصديق');if(u)act('add',{chat:x,user:u.toLowerCase()})},
leave:function(x){if(confirm('تطلع من الجروب؟')){cur=null;act('leave',{chat:x})}},
del:function(x){if(confirm('تمسح الرسالة عند الجميع؟'))act('del',{chat:cur,id:x})},
friend:function(){var u=prompt('اليوزر');if(u)act('friend',{user:u}).then(function(j){if(j)alert('انرسل الطلب')})},
yes:function(x){act('answer',{user:x,ok:true})},no:function(x){act('answer',{user:x})},
block:function(x){act('block',{user:x,on:true})},unblock:function(x){act('block',{user:x})},
stext:function(){var t=prompt('حالتك');if(t)act('status',{text:t})},simg:function(){pick(function(d){act('status',{img:d})})},
name:function(){var n=prompt('اسمك');if(n)act('profile',{name:n})},avatar:function(){pick(function(d){act('profile',{avatar:d})})},
privacy:function(){act('profile',{open:!S.open})},voice:function(x){call(x,false)},video:function(x){call(x,true)}};
document.addEventListener('click',function(e){var t=e.target.closest('[data-t]'),a=e.target.closest('[data-a]');if(t){tab=t.dataset.t;list()}else if(a)A[a.dataset.a](a.dataset.x)});
document.addEventListener('change',function(e){var k=e.target.dataset.c;if(k){localStorage[k]=e.target.value;theme()}});
function send(d){if(cur)act('send',Object.assign({chat:cur},d))}
$('go').onclick=function(){send({text:$('text').value});$('text').value=''};$('text').onkeydown=function(e){if(e.key==='Enter')$('go').onclick()};
$('pic').onclick=function(){pick(function(d){send({img:d})})};
var pc=null,stream=null,peer=null,offer=null;
function sig(d){return api('signal',{to:peer,data:d}).catch(function(e){alert(e.message);end()})}
function screen(t,ring){$('call').hidden=false;$('who').textContent=t;$('yes').hidden=!ring}
function media(video){if(!navigator.mediaDevices)return Promise.reject(new Error('المكالمات تحتاج رابط https أو localhost'));return navigator.mediaDevices.getUserMedia({audio:true,video:video}).then(function(s){stream=s;$('lv').srcObject=s;pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});s.getTracks().forEach(function(t){pc.addTrack(t,s)});pc.ontrack=function(e){$('rv').srcObject=e.streams[0]}})}
function ready(){return new Promise(function(r){setTimeout(r,2500);pc.onicegatheringstatechange=function(){if(pc.iceGatheringState==='complete')r()}})}
function call(to,video){if(pc)return;peer=to;screen('جاري الاتصال بـ '+S.people[to].name);media(video).then(function(){return pc.createOffer()}).then(function(o){return pc.setLocalDescription(o)}).then(ready).then(function(){sig({type:'offer',video:video,sdp:pc.localDescription})}).catch(function(e){alert(e.message);end()})}
function end(){if(stream)stream.getTracks().forEach(function(t){t.stop()});if(pc)pc.close();pc=stream=peer=offer=null;$('call').hidden=true}
function signal(s){var d=s.data;if(d.type==='offer'){if(peer)return;peer=s.from;offer=d;screen((S.people[peer]||{name:peer}).name+' يتصل عليك',true)}
else if(s.from!==peer)return;else if(d.type==='answer'){pc.setRemoteDescription(d.sdp);screen('متصل')}else end()}
$('yes').onclick=function(){$('yes').hidden=true;media(offer.video).then(function(){return pc.setRemoteDescription(offer.sdp)}).then(function(){return pc.createAnswer()}).then(function(a){return pc.setLocalDescription(a)}).then(ready).then(function(){$('who').textContent='متصل';sig({type:'answer',sdp:pc.localDescription})}).catch(function(e){alert(e.message);end()})};
$('no').onclick=function(){if(peer)sig({type:'end'});end()};
var timer;function start(){$('auth').hidden=true;$('app').hidden=false;v=0;sync();clearInterval(timer);timer=setInterval(sync,1500)}
theme();if(tok)start();
