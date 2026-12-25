var $=function(i){return document.getElementById(i)},S=null,tok=localStorage.z,tab='chats',cur=null,v=0,busy=false,filter='',replyTo=null;
var I={
back:'<svg viewBox="0 0 24 24"><path d="M14.7 5.3 20.4 11a1.4 1.4 0 0 1 0 2l-5.7 5.7-1.4-1.4L18 12.7H3.6v-2H18l-4.7-4z"/></svg>',
phone:'<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.3.2 2.5.57 3.6a1 1 0 0 1-.25 1l-2.22 2.2z"/></svg>',
video:'<svg viewBox="0 0 24 24"><path d="M4 6h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm15 1.8 4-2.3v9l-4-2.3V7.8z"/></svg>',
more:'<svg viewBox="0 0 24 24"><path d="M12 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/></svg>',
tick:'<svg viewBox="0 0 24 24" width="15" height="15" style="display:inline-block;vertical-align:-2px;fill:none;stroke:currentColor;stroke-width:2.2"><path d="M2 13l4.5 4.5L14 9"/><path d="M9 13l4.5 4.5L21 9"/></svg>'
};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function api(n,d){return fetch('api/'+n,{method:'POST',body:JSON.stringify(Object.assign({token:tok},d))}).then(function(r){return r.json().then(function(j){if(r.status===401){logout()}if(!r.ok)throw new Error(j.error);return j})})}
function act(n,d){return api(n,d).then(function(j){v=0;sync();bannerClear();return j}).catch(function(e){banner(e.message)})}
function logout(){delete localStorage.z;tok=null;location.reload()}
function auth(n){autherr('');api(n,{username:$('u').value,password:$('pw').value}).then(function(j){tok=localStorage.z=j.token;autherr('');start()}).catch(function(e){autherr(e.message)})}
['u','pw'].forEach(function(k){var el=$(k);if(el)el.addEventListener('input',function(){autherr('')})})
$('auth').onsubmit=function(e){e.preventDefault();auth('login')};$('reg').onclick=function(){auth('register')};$('out').onclick=logout;

var tt,bt;
function toast(m){var t=$('toast');if(!t)return;t.textContent=m;t.className='on';clearTimeout(tt);tt=setTimeout(function(){t.className=''},2200)}
function banner(m){var b=$('banner');if(!b)return;b.textContent=m;b.className='errline banner on';clearTimeout(bt);bt=setTimeout(function(){b.className='errline banner'},4200)}
function bannerClear(){var b=$('banner');if(b)b.className='errline banner'}
function autherr(m){var e=$('autherr');if(!e)return;e.textContent=m||'';e.className=m?'errline on':'errline'}
window.alert=function(m){banner(m)};

function theme(){var r=document.documentElement.style;if(localStorage.a2)r.setProperty('--accent',localStorage.a2);if(localStorage.w2)r.setProperty('--chat',localStorage.w2)}
function dark(on){if(on)document.documentElement.setAttribute('data-dark','1');else document.documentElement.removeAttribute('data-dark');localStorage.d=on?'1':'0';$('darkLbl').textContent=on?'الوضع النهاري':'الوضع الليلي'}
function pick(cb){var i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=function(){shrink(i.files[0],cb)};i.click()}
function shrink(f,cb){if(!f)return;var im=new Image();im.onload=function(){var k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);cb(c.toDataURL(f.type==='image/png'?'image/png':'image/jpeg',.8));URL.revokeObjectURL(im.src)};im.src=URL.createObjectURL(f)}
var PAL=[['#3a9bd9','#2b7fb5'],['#5b8def','#3f6fd8'],['#38b48b','#269a74'],['#e08a3c','#c46f22'],['#a06be0','#8452c6'],['#e0679b','#c44b7f'],['#4bb3c4','#2f95a6'],['#7a86e0','#5c69c9']];
function pal(n){var h=0,s=String(n||'?');for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%997;return PAL[h%PAL.length]}
function hue(n){return 0}
function av(p,cls){p=p||{};var n=p.name||'?';if(p.avatar)return '<img class="av '+(cls||'')+'" src="'+p.avatar+'" alt="">';if(p.group)return '<span class="av '+(cls||'')+'" style="background:hsl('+hue(n)+',52%,48%)"><svg viewBox="0 0 24 24" style="width:56%;height:56%;fill:#fff"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4 0-7 2-7 4.5V20h14v-2.5C16 15 13 13 9 13zm8.5-4.5V6h-2v2.5H13v2h2.5V13h2v-2.5H20v-2h-2.5z"/></svg></span>';var c=pal(n);return '<span class="av '+(cls||'')+'" style="background:linear-gradient(135deg,'+c[0]+','+c[1]+')">'+esc(n.charAt(0))+'</span>'}
function other(c){return c.members.filter(function(m){return m!==S.me})[0]}
function title(c){return c.group?c.name:(S.people[other(c)]||{name:'؟'}).name}
function relTime(t){if(!t)return'';var d=Date.now()-t;if(d<60e3)return'الآن';if(d<36e5)return Math.round(d/6e4)+' دقيقة';if(d<864e5)return Math.round(d/36e5)+' ساعة';return Math.round(d/864e5)+' يوم'}
function presenceText(p){if(p.online)return'متصل الآن';if(p.seenAt)return'آخر ظهور '+relTime(p.seenAt);return'آخر ظهور مؤخراً'}
function hm(t){var d=new Date(t),h=d.getHours(),m=d.getMinutes();return(h<10?'0':'')+h+':'+(m<10?'0':'')+m}
function when(t){var d=new Date(t),n=new Date();if(d.toDateString()===n.toDateString())return hm(t);var y=new Date(n.getTime()-864e5);if(d.toDateString()===y.toDateString())return'أمس';return d.getDate()+'/'+(d.getMonth()+1)}
function row(p,sub,time,attr,extra){return '<div class="row" '+(attr||'')+'>'+av(p)+'<div class="txt"><div class="l1"><b>'+esc(p.name)+'</b>'+(time?'<time>'+esc(time)+'</time>':'')+'</div><div class="l2"><span class="prev">'+esc(sub)+'</span></div></div>'+(extra||'')+'</div>'}
function btn(a,x,l,cls){return'<button class="mini '+(cls||'')+'" data-a="'+a+'" data-x="'+esc(x||'')+'">'+esc(l)+'</button>'}
function mrow(a,l,val,icon){return'<div class="mrow" data-a="'+a+'">'+(icon||'')+'<span>'+esc(l)+'</span><span class="val">'+(val||'')+'</span></div>'}

function list(){
var h='';$('find').hidden=$('fab').hidden=tab!=='chats';
document.querySelectorAll('[data-f]').forEach(function(b){b.className=b.dataset.f===filter?'on':''});
if(tab==='chats'){
 var q=($('q').value||'').toLowerCase().trim();
 var arr=S.chats.filter(function(c){return(!filter||c.group)&&title(c).toLowerCase().indexOf(q)>-1}).sort(function(a,b){return last(b)-last(a)});
 function chatRow(c){var m=c.msgs[c.msgs.length-1];var p=c.group?{name:c.name+(c.chan?' · قناة':''),group:1}:S.people[other(c)];
  return row(p,m?(m.text||'صورة'):'ابدأ المحادثة',m?when(m.time):'','data-a="open" data-x="'+esc(c.id)+'"')}
 if(q){
  var ppl=S.friends.filter(function(n){var p=S.people[n]||{};return (n+' '+(p.name||'')).toLowerCase().indexOf(q)>-1}).slice(0,6);
  var hits=[];S.chats.forEach(function(c){c.msgs.forEach(function(m){if((m.text||'').toLowerCase().indexOf(q)>-1)hits.push({c:c,m:m})})});
  hits=hits.sort(function(x,y){return y.m.time-x.m.time}).slice(0,25);
  h='';
  if(arr.length){h+='<div class="sect">محادثات</div>';arr.forEach(function(c){h+=chatRow(c)})}
  if(ppl.length){h+='<div class="sect">أصدقاء</div>';ppl.forEach(function(n){var p=S.people[n]||{name:n};h+=row(p,'@'+n,'','data-a="openFriend" data-x="'+esc(n)+'"')})}
  if(hits.length){h+='<div class="sect">رسائل</div>';hits.forEach(function(x){var p=S.people[x.m.from]||{name:x.m.from};
   h+=row(p,(x.m.text||'صورة').slice(0,80),when(x.m.time),'data-a="open" data-x="'+esc(x.c.id)+'"')})}
  if(!h)h='<div class="empty"><div class="ico"><svg viewBox="0 0 24 24"><path d="M10 4a6 6 0 1 0 3.7 10.7l4.8 4.8 1.4-1.4-4.8-4.8A6 6 0 0 0 10 4zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/></svg></div><b>مفيش نتائج</b>جرّب كلمة تانية أو اسم صاحبك.</div>';
 } else {
  if(!arr.length)h='<div class="empty"><div class="ico"><svg viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2z"/></svg></div><b>مفيش محادثات لسه</b>ابعت طلب صداقة وابدأ الكلام.</div>';
  arr.forEach(function(c){h+=chatRow(c)});
 }
}
if(tab==='status'){
 h=mrow('stext','حالة نصية','')+mrow('simg','حالة بصورة','');
 if(!S.statuses.length)h+='<div class="empty">مفيش حالات من أصدقائك دلوقتي.</div>';
 var by={};S.statuses.forEach(function(s){(by[s.from]=by[s.from]||[]).push(s)});
 Object.keys(by).forEach(function(f){var arr=by[f].sort(function(x,y){return x.time-y.time});var last=arr[arr.length-1];var p=S.people[f]||{name:f};
  var unseen=arr.some(function(s){return !s.seenByMe});
  h+='<div class="st" data-a="stories" data-x="'+esc(f)+'"><div class="ring'+(unseen?' on':'')+'">'+av(p)+'</div><div class="body"><b>'+esc(p.name)+'</b><span class="when">'+arr.length+' حالة · '+esc(when(last.time))+' '+esc(hm(last.time))+'</span>'+(last.text?'<p>'+esc(last.text)+'</p>':'')+'</div></div>'});
}
if(tab==='friends'){
 h=mrow('friend','إرسال طلب صداقة','','<svg viewBox="0 0 24 24"><path d="M15 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm-9 8h18v-2c0-2.5-3-4.5-9-4.5S6 15.5 6 18v2z"/></svg>');
 if(S.requests.length){h+='<div class="sect">طلبات صداقة ('+S.requests.length+')</div>';
  S.requests.forEach(function(n){h+=row(S.people[n],'عايز يضيفك',"",'',btn('yes',n,'قبول')+btn('no',n,'رفض','danger'))})}
 h+='<div class="sect">أصدقاء ('+S.friends.length+')</div>';
 if(!S.friends.length)h+='<div class="empty">لسه مفيش أصدقاء. ابعت طلب صداقة باليوزر.</div>';
 S.friends.forEach(function(n){var b=S.blocked.indexOf(n)>-1;
  h+=row(S.people[n],b?'محظور':'\u200e@'+n,'','',btn(b?'unblock':'block',n,b?'فك الحظر':'حظر',b?'':'danger'))});
}
if(tab==='me'){var p=S.people[S.me];
 h='<div class="profcard">'+av(p,'big')+'<div><div class="pname">'+esc(p.name)+'</div><div class="phandle" dir="ltr">@'+esc(S.me)+'</div></div></div>';
 h+=mrow('name','تغيير الاسم','','<svg viewBox="0 0 24 24"><path d="M3 17.2V21h3.8L18 9.8 14.2 6 3 17.2z"/></svg>');
 h+=mrow('avatar','صورة البروفايل','','<svg viewBox="0 0 24 24"><path d="M9 3 7.5 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.5L15 3H9zm3 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/></svg>');
 h+=mrow('privacy','طلبات الصداقة',S.open?'مفتوحة':'مقفلة','<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z"/></svg>');
 h+='<div class="mrow"><span>لون التطبيق</span><input type="color" data-c="a2" value="'+(localStorage.a2||'#3390ec')+'"></div>';
 h+='<div class="mrow"><span>خلفية المحادثة</span><input type="color" data-c="w2" value="'+(localStorage.w2||'#dfe6ec')+'"></div>';
}
var le=$('list');if(le.dataset.h!==h){le.dataset.h=h;le.innerHTML=h}
document.querySelectorAll('#drawer nav button').forEach(function(b){b.className=b.dataset.t===tab?'on':''});
}
function last(c){var m=c.msgs[c.msgs.length-1];return m?m.time:0}
$('q').oninput=function(){if(S)list()};

function dayLabel(t){var d=new Date(t),n=new Date();if(d.toDateString()===n.toDateString())return'اليوم';var y=new Date(n.getTime()-864e5);if(d.toDateString()===y.toDateString())return'أمس';return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear()}
var voice=new Audio(),voiceId=null;
function fmt(s){s=Math.max(0,Math.round(Number(s)||0));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
function playVoice(id){var c=S.chats.filter(function(x){return x.id===cur})[0];if(!c)return;var m=c.msgs.filter(function(x){return x.id===id})[0];if(!m||!m.aud)return;
 if(voiceId===id&&!voice.paused){voice.pause();return}
 voiceId=id;voice.src=m.aud;var pr=voice.play();if(pr&&pr.catch)pr.catch(function(){toast('مش قادر يشغّل الصوت')})}
voice.addEventListener('timeupdate',function(){var el=document.querySelector('.vm[data-x="'+voiceId+'"] .fill');if(!el)return;
 var d=voice.duration||0;el.style.width=(d?Math.min(100,(voice.currentTime/d)*100):0)+'%'});
voice.addEventListener('ended',function(){var el=document.querySelector('.vm[data-x="'+voiceId+'"] .fill');if(el)el.style.width='0%'});
var rec=null,recChunks=[],recStart=0,recStream=null;
function startRec(){
 if(!navigator.mediaDevices||!window.MediaRecorder){toast('التسجيل مش مدعوم في المتصفح ده');return}
 if(rec)return;
 navigator.mediaDevices.getUserMedia({audio:true}).then(function(s){
  recStream=s;recChunks=[];rec=new MediaRecorder(s);recStart=Date.now();
  rec.ondataavailable=function(e){if(e.data&&e.data.size)recChunks.push(e.data)};
  rec.onstop=function(){
   if(recStream){recStream.getTracks().forEach(function(t){t.stop()});recStream=null}
   var dur=Math.round((Date.now()-recStart)/1000);
   var b=new Blob(recChunks,{type:(rec&&rec.mimeType)||'audio/webm'});
   rec=null;
   if(dur<1||b.size<600){toast('التسجيل قصير جداً');return}
   var fr=new FileReader();fr.onload=function(){if(String(fr.result).length>1200000){toast('التسجيل طويل جداً، جرّب أقصر');return}send({aud:fr.result,dur:dur})};fr.readAsDataURL(b)};
  rec.start();var mc=$('mic');if(mc)mc.className='ic rec';
 }).catch(function(){toast('محتاج إذن الميكروفون')})}
function stopRec(){var mc=$('mic');if(mc)mc.className='ic';if(rec&&rec.state!=='inactive')rec.stop()}
function rx(m){if(!m.r)return'';var o='';Object.keys(m.r).forEach(function(e){var l=m.r[e]||[];if(!l.length)return;
 o+='<span class="rx'+(l.indexOf(S.me)>-1?' on':'')+'" data-a="react" data-x="'+m.id+'|'+e+'">'+esc(e)+' '+l.length+'</span>'});
 return o?('<span class="rxs">'+o+'</span>'):''}
var story={who:null,list:[],i:0,timer:null};
function openStories(from){
 var list=S.statuses.filter(function(s){return s.from===from}).sort(function(a,b){return a.time-b.time});
 if(!list.length)return;
 story={who:from,list:list,i:0,timer:null};
 var w=document.createElement('div');w.className='stview';w.id='stview';document.body.appendChild(w);
 drawStory();
 act('statusSeen',{from:from});
}
function drawStory(){
 var w=document.getElementById('stview');if(!w)return;
 var s=story.list[story.i];if(!s){closeStories();return}
 var p=S.people[s.from]||{name:s.from},bars='';
 story.list.forEach(function(_,k){bars+='<i class="'+(k<story.i?'done':(k===story.i?'on':''))+'"></i>'});
 w.innerHTML='<div class="stbars">'+bars+'</div>'+
  '<div class="sthead">'+av(p,'sm')+'<b>'+esc(p.name)+'</b><span>'+esc(hm(s.time))+'</span><button class="stx" aria-label="إغلاق">✕</button></div>'+
  '<div class="stbody">'+(s.img?'<img src="'+s.img+'">':'<div class="sttext">'+esc(s.text||'')+'</div>')+'</div>'+
  (s.from===S.me?'<div class="stseen">'+((s.seenCount||0)+' شاهد')+'</div>':'')+
  '<button class="stnav prev" aria-label="السابق"></button><button class="stnav next" aria-label="التالي"></button>';
 w.querySelector('.stx').onclick=closeStories;
 w.querySelector('.next').onclick=function(){nextStory(1)};
 w.querySelector('.prev').onclick=function(){nextStory(-1)};
 clearTimeout(story.timer);
 story.timer=setTimeout(function(){nextStory(1)},5000);
}
function nextStory(d){story.i+=d;if(story.i<0||story.i>=story.list.length){closeStories();return}drawStory()}
function closeStories(){clearTimeout(story.timer);var w=document.getElementById('stview');if(w)w.remove()}
function reactSheet(id){var it=['👍','❤️','😂','😮','😢','🙏'].map(function(e){return{label:e,a:'react',x:id+'|'+e}});
 it.push({label:'رد على الرسالة',a:'replyTo',x:id});
 it.push({label:'تحويل',a:'forward',x:id});it.push({label:'تثبيت الرسالة',a:'pinMsg',x:id});
 sheet('تفاعل',it)}
function view(){
var c=S.chats.filter(function(x){return x.id===cur})[0];
$('bar').hidden=!c||!!(c&&c.chan&&c.owner!==S.me);$('app').className=c?'open':'';
if(!c){$('head').innerHTML='<b style="padding:0 12px">zyroapp</b>';$('msgs').innerHTML='<div class="placeholder">اختار محادثة من القائمة</div>';return}
var o=other(c),p=c.group?{name:c.name,group:1}:(S.people[o]||{name:'؟'});
var sub=c.chan?('قناة · '+c.members.length+' مشترك'):(c.group?(c.members.length+' أعضاء'):(S.blocked.indexOf(o)>-1?'محظور':presenceText(S.people[o]||{})));
var h='<button class="ic" id="back" data-a="back" aria-label="رجوع">'+I.back+'</button>'+
 '<div class="hinfo">'+av(p,'sm')+'<div class="htxt"><b>'+esc(title(c))+'</b><small class="'+(S.blocked.indexOf(o)>-1?'':'on')+'">'+esc(sub)+'</small></div></div>';
if(!c.group)h+='<button class="ic" data-a="voice" data-x="'+esc(o)+'" aria-label="مكالمة">'+I.phone+'</button>'+
 '<button class="ic" data-a="video" data-x="'+esc(o)+'" aria-label="فيديو">'+I.video+'</button>';
h+='<button class="ic" data-a="more" aria-label="المزيد">'+I.more+'</button>';
$('head').innerHTML=h;
var pb=$('pinbar');
if(pb){if(c.pin){pb.hidden=false;pb.innerHTML='<span class="pbt"><b>'+esc((S.people[c.pin.from]||{name:c.pin.from}).name)+'</b><span>'+esc(c.pin.text||'صورة')+'</span></span><button data-a="unpinMsg" aria-label="إلغاء التثبيت">✕</button>'}else pb.hidden=true}
var box=$('msgs'),end=box.scrollHeight-box.scrollTop-box.clientHeight<120;
if(!c.msgs.length){box.innerHTML='<div class="placeholder">مفيش رسايل. اكتب أول رسالة.</div>';return}
var parts=[],day='';
var byId={};c.msgs.forEach(function(x){byId[x.id]=x});
c.msgs.forEach(function(m){var me=m.from===S.me,d=new Date(m.time).toDateString();
 if(d!==day){day=d;parts.push('<div class="m sys">'+esc(dayLabel(m.time))+'</div>')}
 var rp=m.reply?byId[m.reply]:null,q='';
 if(rp)q='<span class="q"><b>'+esc((S.people[rp.from]||{name:rp.from}).name)+'</b>'+esc((rp.text||'').slice(0,120)||'صورة')+'</span>';
 parts.push('<div class="m'+(me?' me':'')+'" data-mid="'+m.id+'"'+(me?' data-a="del" data-x="'+m.id+'"':'')+'>'+
  (c.group&&!me?'<span class="who">'+esc((S.people[m.from]||{name:m.from}).name)+'</span>':'')+q+(m.fwd?'<span class="fw">محوّل من '+esc(m.fwd)+'</span>':'')+
  (m.img?'<img src="'+m.img+'">':'')+(m.aud?'<span class="vm" data-a="play" data-x="'+m.id+'"><span class="pl"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span><span class="track"><i class="fill"></i></span><span class="dur">'+fmt(m.dur||0)+'</span></span>':'')+(m.text?esc(m.text):'')+rx(m)+
  '<span class="t">'+hm(m.time)+(me?' '+I.tick:'')+'</span></div>')});
var html=parts.join('');
if(box.dataset.h!==html){box.dataset.h=html;box.innerHTML=html;if(end)box.scrollTop=box.scrollHeight;}
}
function sync(){if(!tok||busy)return;busy=true;api('sync',{v:v}).then(function(j){if(j.me){S=j;v=j.v;list();view();fillDrawer()}j.signals.forEach(signal)}).catch(function(){}).then(function(){busy=false})}

function fillDrawer(){if(!S)return;var p=S.people[S.me];$('dname').textContent=p.name;$('duser').innerHTML='<span dir="ltr">@'+esc(S.me)+'</span>';
 var el=$('dav');var html=p.avatar?'<img id="dav" class="av big" src="'+p.avatar+'">':'<span id="dav" class="av big" style="background:rgba(255,255,255,.22)">'+esc(p.name.charAt(0))+'</span>';
 if(el)el.outerHTML=html;}
function drawer(on){$('drawer').hidden=!on;$('scrim').hidden=!on;if(on)fillDrawer()}
function sheet(t,items){
 var w=document.createElement('div');w.className='sheetwrap';
 w.innerHTML='<div class="sheet"><div class="sh-t">'+esc(t)+'</div>'+items.map(function(i){return'<button class="sh-i'+(i.danger?' danger':'')+'" data-a="'+i.a+'" data-x="'+esc(i.x||'')+'">'+esc(i.label)+'</button>'}).join('')+'<button class="sh-c" data-sheet="close">إلغاء</button></div>';
 w.onclick=function(e){if(e.target===w||e.target.dataset.sheet)w.remove()};
 document.body.appendChild(w);
}
function closeSheets(){document.querySelectorAll('.sheetwrap').forEach(function(x){x.remove()})}
function sheetInput(t,ph,cb){
 var w=document.createElement('div');w.className='sheetwrap';
 w.innerHTML='<div class="sheet"><div class="sh-t">'+esc(t)+'</div><input class="sh-in" placeholder="'+esc(ph||'')+'"><button class="sh-i" data-ok="1">تم</button><button class="sh-c" data-sheet="close">إلغاء</button></div>';
 var i=w.querySelector('.sh-in');
 function done(){var v=i.value.trim();w.remove();if(v)cb(v)}
 w.onclick=function(e){if(e.target===w||e.target.dataset.sheet)w.remove();else if(e.target.dataset.ok)done()};
 i.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();done()}};
 document.body.appendChild(w);setTimeout(function(){i.focus()},60);
}

var A={open:function(x){cur=x;view();$('msgs').scrollTop=1e9},
openFriend:function(n){var c=S.chats.filter(function(x){return !x.group&&x.members.indexOf(n)>-1})[0];if(c){cur=c.id;view()}else toast('لسه مفيش محادثة مع '+((S.people[n]||{}).name||n))},back:function(){cur=null;view()},
more:function(){var c=S.chats.filter(function(x){return x.id===cur})[0];if(!c)return;var o=other(c),it=[];
 if(c.group){if(c.owner===S.me)it.push({label:c.chan?'إضافة مشترك':'إضافة عضو',a:'add',x:c.id});if(c.owner!==S.me)it.push({label:c.chan?'مغادرة القناة':'الخروج من الجروب',a:'leave',x:c.id,danger:true})}
 else{var b=S.blocked.indexOf(o)>-1;it.push({label:b?'فك الحظر':'حظر '+((S.people[o]||{}).name||''),a:b?'unblock':'block',x:o,danger:!b});it.push({label:'مسح الرسايل القديمة',a:'noop'})}
 sheet('خيارات المحادثة',it)},
noop:function(){},
newChat:function(){sheet('جديد',[{label:'جروب جديد',a:'group'},{label:'قناة جديدة',a:'chan'}])},
chan:function(){sheetInput('اسم القناة','مثال: أخبار التقنية',function(n){act('chan',{name:n}).then(function(j){if(j&&j.id){cur=j.id;view()}})})},
group:function(){sheetInput('اسم الجروب','مثال: الأصحاب',function(n){sheetInput('يوزرات أصدقائك','بينها فاصلة',function(m){act('group',{name:n,members:m.split(/[,،\s]+/)})})})},
add:function(x){sheetInput('إضافة عضو','يوزر الصديق',function(u){act('add',{chat:x,user:u.toLowerCase()})})},
leave:function(x){sheet('الخروج من الجروب',[{label:'متأكد؟ اخرج',a:'leaveYes',x:x,danger:true}])},
leaveYes:function(x){cur=null;act('leave',{chat:x})},
react:function(x){var p=String(x).split('|');act('react',{chat:cur,id:p[0],emoji:p[1]})},
stories:function(x){openStories(x)},
play:function(x){playVoice(x)},
forward:function(x){var it=S.chats.map(function(c){return{label:title(c),a:'fwdTo',x:x+'|'+c.id}});sheet('تحويل إلى',it)},
fwdTo:function(x){var p=String(x).split('|');act('fwd',{chat:cur,id:p[0],to:p[1]}).then(function(j){if(j)toast('اتحوّلت')})},
pinMsg:function(x){act('pin',{chat:cur,id:x}).then(function(j){if(j!==undefined)toast('اتثبّتت الرسالة')})},
unpinMsg:function(){act('unpin',{chat:cur})},
replyTo:function(x){startReply(x)},
del:function(x){sheet('مسح الرسالة',[{label:'متأكد؟ امسحها',a:'delYes',x:x,danger:true}])},
delYes:function(x){act('del',{chat:cur,id:x})},
friend:function(){sheetInput('إضافة صديق','يوزر صاحبك',function(u){act('friend',{user:u.toLowerCase()}).then(function(j){if(j)toast('انرسل الطلب')})})},
yes:function(x){act('answer',{user:x,ok:true})},no:function(x){act('answer',{user:x})},
block:function(x){act('block',{user:x,on:true})},unblock:function(x){act('block',{user:x})},
stext:function(){sheetInput('حالتك','اكتب حالتك',function(t){act('status',{text:t})})},simg:function(){pick(function(d){act('status',{img:d})})},
name:function(){sheetInput('اسمك','الاسم اللي هيظهر للناس',function(n){act('profile',{name:n})})},avatar:function(){pick(function(d){act('profile',{avatar:d})})},
privacy:function(){act('profile',{open:!S.open})},voice:function(x){call(x,false)},video:function(x){call(x,true)}};

document.addEventListener('click',function(e){
 var f=e.target.closest('[data-f]'),t=e.target.closest('[data-t]'),a=e.target.closest('[data-a]');
 if(f){filter=f.dataset.f;list()}
 else if(t){tab=t.dataset.t;drawer(false);list();if(tab==='chats'&&!cur)view()}
 else if(a){var fn=A[a.dataset.a];if(fn){closeSheets();fn(a.dataset.x)}}
});
document.addEventListener('change',function(e){var k=e.target.dataset.c;if(k){localStorage[k]=e.target.value;theme()}});
$('drawerBtn').onclick=function(){drawer(true)};
$('searchBtn').onclick=function(){$('q').focus()};
$('scrim').onclick=function(){drawer(false)};
$('darkBtn').onclick=function(){dark(!document.documentElement.hasAttribute('data-dark'))};

function send(d){if(cur)act('send',Object.assign({chat:cur},d))}
function startReply(id){if(!cur)return;var c=S.chats.filter(function(x){return x.id===cur})[0];if(!c)return;var m=c.msgs.filter(function(x){return x.id===id})[0];if(!m)return;
 replyTo=id;var b=$('replybar');$('rb-name').textContent=(S.people[m.from]||{name:m.from}).name;
 $('rb-text').textContent=(m.text||'').slice(0,90)||'صورة';if(b)b.hidden=false;if($('text'))$('text').focus()}
function cancelReply(){replyTo=null;if($('replybar'))$('replybar').hidden=true}
if($('rb-x'))$('rb-x').onclick=cancelReply;
(function(){var tmr=null;var box=$('msgs');if(!box)return;
 box.addEventListener('pointerdown',function(e){var m=e.target.closest('.m');if(!m||!m.dataset.mid)return;
  tmr=setTimeout(function(){reactSheet(m.dataset.mid)},480)});
 ['pointerup','pointerleave','pointercancel','pointermove','scroll'].forEach(function(ev){box.addEventListener(ev,function(){clearTimeout(tmr)},true)});})();
function syncComposer(){var has=!!$('text').value.trim();$('sendbtn').hidden=!has;$('mic').hidden=has}
$('text').oninput=syncComposer;
$('sendbtn').onclick=function(){var t=$('text').value;if(!t.trim())return;send(replyTo?{text:t,reply:replyTo}:{text:t});$('text').value='';cancelReply();syncComposer();$('text').focus()};
$('text').onkeydown=function(e){if(e.key==='Enter')$('sendbtn').onclick()};
$('pic').onclick=function(){pick(function(d){send({img:d})})};
(function(){var mc=$('mic');if(!mc)return;
 mc.addEventListener('pointerdown',function(e){e.preventDefault();startRec()});
 ['pointerup','pointercancel','pointerleave'].forEach(function(ev){mc.addEventListener(ev,function(){stopRec()})});
 mc.addEventListener('contextmenu',function(e){e.preventDefault()});})();

var pc=null,stream=null,peer=null,offer=null;
function sig(d){return api('signal',{to:peer,data:d}).catch(function(e){alert(e.message);end()})}
function screen(t,ring){$('call').hidden=false;$('who').textContent=t;$('yes').hidden=!ring}
function media(video){if(!navigator.mediaDevices)return Promise.reject(new Error('المكالمات تحتاج رابط https أو localhost'));return navigator.mediaDevices.getUserMedia({audio:true,video:video}).then(function(s){stream=s;$('lv').srcObject=s;pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});s.getTracks().forEach(function(t){pc.addTrack(t,s)});pc.ontrack=function(e){$('rv').srcObject=e.streams[0]}})}
function ready(){return new Promise(function(r){setTimeout(r,2500);pc.onicegatheringstatechange=function(){if(pc.iceGatheringState==='complete')r()}})}
function call(to,video){if(pc)return;peer=to;screen('جاري الاتصال بـ '+((S.people[to]||{}).name||to));media(video).then(function(){return pc.createOffer()}).then(function(o){return pc.setLocalDescription(o)}).then(ready).then(function(){sig({type:'offer',video:video,sdp:pc.localDescription})}).catch(function(e){alert(e.message);end()})}
function end(){if(stream)stream.getTracks().forEach(function(t){t.stop()});if(pc)pc.close();pc=stream=peer=offer=null;$('call').hidden=true}
function signal(s){var d=s.data;if(d.type==='offer'){if(peer)return;peer=s.from;offer=d;screen(((S.people[peer]||{name:peer}).name)+' يتصل عليك',true)}
else if(s.from!==peer)return;else if(d.type==='answer'){pc.setRemoteDescription(d.sdp);screen('متصل')}else end()}
$('yes').onclick=function(){$('yes').hidden=true;media(offer.video).then(function(){return pc.setRemoteDescription(offer.sdp)}).then(function(){return pc.createAnswer()}).then(function(a){return pc.setLocalDescription(a)}).then(ready).then(function(){$('who').textContent='متصل';sig({type:'answer',sdp:pc.localDescription})}).catch(function(e){alert(e.message);end()})};
$('no').onclick=function(){if(peer)sig({type:'end'});end()};

var timer;function start(){$('auth').hidden=true;$('app').hidden=false;v=0;sync();clearInterval(timer);timer=setInterval(sync,1500);syncComposer()}
theme();if(localStorage.d==='1')dark(true);
(function(){var m=location.hash.match(/gt=([a-f0-9]+)/),q=new URLSearchParams(location.search).get('gerr');
if(q){autherr(q);history.replaceState(null,'',location.pathname)}
if(m){localStorage.z=tok=m[1];history.replaceState(null,'',location.pathname)}
var g=$('gbtn');if(g)g.onclick=function(){location.href='api/google/start'}})();
if(tok)start();
