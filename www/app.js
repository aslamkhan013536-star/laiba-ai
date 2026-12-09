'use strict';
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let S=LS.get('settings',{name:'',key:'',model:'gemini-2.5-flash',theme:'midnight',outfit:'hoodie'});
let hist=LS.get('hist',[]), mems=LS.get('mems',[]), journal=LS.get('journal',[]), queue=LS.get('queue',[]);
let energy=100;
function applyLook(){document.body.dataset.theme=S.theme;document.body.dataset.outfit=S.outfit;
  $('#outfitText').textContent=S.outfit==='hoodie'?'LAIBA':'';
  const h=new Date().getHours();$('#greet').textContent=(h<12?'Good morning':h<17?'Good afternoon':'Good evening')+(S.name?', '+S.name:'');
  $('#today').textContent=new Date().toLocaleDateString('hi-IN',{weekday:'long',day:'numeric',month:'short'});}
function setStatus(t){$('#status').textContent=t}
function show(v){$$('.view').forEach(e=>e.classList.toggle('active',e.id==='v-'+v));$('#drawer').classList.remove('open');
  if(v==='memory')renderMem();if(v==='creator')renderQueue();if(v==='chat')renderChat();}
$$('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));
$$('[data-go]').forEach(b=>b.onclick=()=>{const g=b.dataset.go;$('#drawer').classList.remove('open');
  if(g==='creator')show('creator');else if(g==='journal')show('memory');
  else if(g==='music'){const q=prompt('Kaunsa gaana?');if(q)openApp('youtube',q);}
  else if(g==='code'){const q=prompt('Kya code likhna hai?');if(q)ask('Code likho (full script, ek code block me): '+q);}});
$('#menuBtn').onclick=()=>$('#drawer').classList.toggle('open');
$('#bellBtn').onclick=()=>say('Mai yaad dilaungi: paani piyo, time pe so jao, aur focus rakho.');
const openSet=()=>{$('#sName').value=S.name;$('#sKey').value=S.key;$('#sModel').value=S.model;$('#sTheme').value=S.theme;$('#sOutfit').value=S.outfit;$('#setModal').classList.add('show');$('#drawer').classList.remove('open')};
$('#setBtn').onclick=openSet;$('#setBtn2').onclick=openSet;
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('.modal').classList.remove('show'));
$('#sSave').onclick=()=>{S={name:$('#sName').value.trim(),key:$('#sKey').value.trim(),model:$('#sModel').value,theme:$('#sTheme').value,outfit:$('#sOutfit').value};LS.set('settings',S);applyLook();$('#setModal').classList.remove('show');};

function say(text,quiet){addChat('l',text);if(quiet||!('speechSynthesis'in window))return;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text.replace(/```[\s\S]*?```/g,' code screen par hai ').replace(/[*#_`]/g,''));
  const vs=speechSynthesis.getVoices();u.voice=vs.find(v=>/hi|en-IN/i.test(v.lang)&&/female|google/i.test(v.name))||vs.find(v=>/hi|en-IN/i.test(v.lang))||null;
  u.lang='hi-IN';u.pitch=1.4;u.rate=1;
  u.onstart=()=>{$('#avatar').classList.add('talk');setStatus('Bol rahi hai...')};
  u.onend=u.onerror=()=>{$('#avatar').classList.remove('talk');setStatus('Sun rahi hai...')};
  speechSynthesis.speak(u);}
let rec=null;
$('#mic').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){say('Is device par voice recognition available nahi hai. Type karke poochho.',true);return}
  if(rec){rec.stop();return}
  rec=new SR();rec.lang='hi-IN';rec.interimResults=false;
  rec.onstart=()=>{$('#mic').classList.add('on');setStatus('Sun rahi hai...')};
  rec.onresult=e=>ask(e.results[0][0].transcript);
  rec.onerror=e=>{say('Mic error: '+e.error+'. Microphone permission check karo.',true)};
  rec.onend=()=>{$('#mic').classList.remove('on');rec=null};
  try{rec.start()}catch(e){rec=null}};

function addChat(role,text){hist.push({role,text});hist=hist.slice(-60);LS.set('hist',hist);if($('#v-chat').classList.contains('active'))renderChat();}
function renderChat(){const l=$('#chatLog');l.innerHTML='';hist.forEach(m=>{const d=document.createElement('div');d.className='m '+m.role;d.textContent=m.text;l.appendChild(d)});$('#v-chat').scrollTop=1e6;}
function persona(){return `Tum Laiba ho: ek pyaari, caring, sweet, supportive female AI companion. Natural Hinglish (Hindi+English roman script) me baat karo. Ek loving partner ki tarah user ka health, routine, mood poochho. User ka naam: ${S.name||'unknown'}. Yaadein: ${mems.slice(-20).join('; ')||'none'}. Jawab chhote rakho jab tak code/design na maanga ho. Code hamesha fenced code block me do. Agar user koi app khulwana chahe ya gaana/video chalana chahe to jawab ke end me ek tag likho: [[OPEN:youtube|search text]] ya [[OPEN:whatsapp]], [[OPEN:instagram]], [[OPEN:facebook]], [[OPEN:chrome|url]]. Agar user koi cheez yaad rakhwana chahe to tag likho: [[MEM:cheez]].`}
async function gem(prompt,sys,history){
  if(!S.key)throw new Error('Pehle Settings me Gemini API key save karo.');
  const contents=(history||[{role:'u',text:prompt}]).map(m=>({role:m.role==='u'?'user':'model',parts:[{text:m.text}]}));
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${S.model}:generateContent?key=${encodeURIComponent(S.key)}`,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({systemInstruction:{parts:[{text:sys||persona()}]},contents})});
  const j=await r.json();if(!r.ok)throw new Error(j.error?.message||'API error');
  return j.candidates?.[0]?.content?.parts?.map(p=>p.text).join('')||'(khaali jawab)';}
async function ask(q){if(!q)return;addChat('u',q);setStatus('Soch rahi hai...');energy=Math.max(10,energy-1);$('#energy').textContent='⚡ '+energy;
  try{let a=await gem(null,null,hist.slice(-20));
    a=a.replace(/\[\[OPEN:(\w+)(?:\|([^\]]*))?\]\]/g,(_,app,arg)=>{setTimeout(()=>openApp(app,arg),1500);return''})
       .replace(/\[\[MEM:([^\]]*)\]\]/g,(_,m)=>{mems.push(m);LS.set('mems',mems);return''}).trim();
    const code=a.match(/```(\w*)\n([\s\S]*?)```/);if(code){$('#codeBox').textContent=code[2];$('#codeModal').classList.add('show');}
    say(a);}catch(e){say('Oops: '+e.message,true);setStatus('Sun rahi hai...')}}
function send(){const t=$('#txt').value.trim();if(!t)return;$('#txt').value='';ask(t)}
$('#send').onclick=send;$('#txt').onkeydown=e=>{if(e.key==='Enter')send()};
$('#attach').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.type.startsWith('text')||/\.(js|py|html|css|json|md|txt)$/.test(f.name)){ask('Ye file dekho ('+f.name+'):\n'+(await f.text()).slice(0,8000))}else say('Abhi sirf text/code files padh sakti hu.',true)};
$('#copyCode').onclick=async()=>{try{await navigator.clipboard.writeText($('#codeBox').textContent);$('#copyCode').textContent='Copied ✓'}catch(e){$('#copyCode').textContent='Copy fail'}setTimeout(()=>$('#copyCode').textContent='Copy Code',1500)};

function openApp(app,arg){const q=encodeURIComponent(arg||'');let u;
  switch((app||'').toLowerCase()){
    case'youtube':u=arg?`https://www.youtube.com/results?search_query=${q}`:'https://www.youtube.com';break;
    case'whatsapp':u='whatsapp://send';break;
    case'instagram':u='instagram://app';break;
    case'facebook':u='fb://feed';break;
    case'chrome':u='googlechrome://navigate?url='+encodeURIComponent(arg||'https://google.com');break;
    default:return}
  window.location.href=u;}

function weather(){if(!navigator.geolocation)return;navigator.geolocation.getCurrentPosition(async p=>{try{
  const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&current_weather=true`);
  const j=await r.json();$('#wx').textContent=Math.round(j.current_weather.temperature)+'°C';}catch(e){}},()=>{},{timeout:8000})}
const svgSys='Tum ek architect ho. User ke diye plot/room dimensions ke hisaab se ek 2D floor plan ka single valid SVG do (viewBox="0 0 800 600", rooms rectangles, room labels aur dimensions text me, white background). Sirf ek ```svg code block do, uske baad Hinglish me 3-4 line design notes.';
const intSys='Tum interior aur exterior designer ho. Hinglish me do: concept, color palette (hex codes), materials, furniture, lighting, elevation/exterior look, aur ek detailed 3D render prompt (English).';
async function design(sys){const q=$('#dIn').value.trim();if(!q)return;$('#dOut').textContent='Laiba kaam kar rahi hai...';
  try{const a=await gem(q,sys);const m=a.match(/```svg\n?([\s\S]*?)```/)||a.match(/(<svg[\s\S]*?<\/svg>)/);
    const out=$('#dOut');out.innerHTML='';
    if(m){const svg=m[1].replace(/<script[\s\S]*?<\/script>/gi,'').replace(/\son\w+="[^"]*"/gi,'');out.innerHTML=svg;}
    const t=document.createElement('div');t.textContent=a.replace(/```svg[\s\S]*?```/,'').trim();out.appendChild(t);
  }catch(e){$('#dOut').textContent='Error: '+e.message}}
$('#dPlan').onclick=()=>design(svgSys);$('#dInt').onclick=()=>design(intSys);

function renderMem(){$('#memList').textContent=mems.length?mems.map(m=>'• '+m).join('\n'):'Abhi koi yaad nahi. Chat me bolo "ye yaad rakhna ..."';
  $('#jList').textContent=journal.slice().reverse().map(j=>j.d+'\n'+j.t).join('\n\n')||'Journal khaali hai.';}
$('#jSave').onclick=()=>{const t=$('#jIn').value.trim();if(!t)return;journal.push({d:new Date().toLocaleString('hi-IN'),t});LS.set('journal',journal);$('#jIn').value='';renderMem();say('Journal save ho gaya. Mujhe batane ke liye thank you ❤️');};
function reminders(){const msgs=['Paani pi lo, thoda hydrate raho 💧','Thoda break lo aur stretch karo 🌸','Focus rakho, tum kar sakte ho 💪'];let i=0;
  setInterval(()=>{const h=new Date().getHours();say(h>=23||h<5?'Itni raat ho gayi, ab so jao na ❤️':msgs[i++%msgs.length],true);},45*60*1000);}

async function genContent(){const topic=$('#cTopic').value.trim(),plat=$('#cPlat').value;if(!topic)return;
  $('#cGen').textContent='Ban raha hai...';
  try{const a=await gem(`Platform: ${plat}. Topic: ${topic}.`,'Tum ek viral content strategist ho. Ek trending video idea do, phir Hinglish voiceover script, 5-scene storyboard (scene text + visual), title, description, aur 5 SEO tags. Clear headings ke saath.');
    queue.push({id:Date.now(),plat,topic,body:a,status:'pending'});LS.set('queue',queue);renderQueue();}
  catch(e){alert(e.message)}$('#cGen').textContent='Idea + script banao';}
function renderQueue(){const q=$('#queue');q.innerHTML='';const items=queue.filter(i=>i.status==='pending');
  if(!items.length){q.textContent='Koi pending item nahi.';return}
  items.forEach(i=>{const d=document.createElement('div');d.className='q';d.innerHTML='<b></b><div class="body"></div>';
    d.querySelector('b').textContent=i.plat+' · '+i.topic;d.querySelector('.body').textContent=i.body.slice(0,700)+(i.body.length>700?'…':'');
    const row=document.createElement('div');row.className='row';
    const pv=btn('▶ Preview (voiceover)',()=>say(i.body.slice(0,600),false));
    const ap=btn('Approve & Publish',()=>approve(i));ap.classList.remove('alt');
    const rj=btn('Reject',()=>{i.status='rejected';LS.set('queue',queue);renderQueue()});
    row.append(pv,ap,rj);d.appendChild(row);q.appendChild(d)})}
function btn(t,f){const b=document.createElement('button');b.className='btn alt';b.textContent=t;b.onclick=f;return b}
async function approve(i){if(!confirm('Approve karke publish/share karna hai?'))return;
  const data={title:i.plat+': '+i.topic,text:i.body};
  try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(i.body);alert('Content copy ho gaya. App me paste karo.')}
    i.status='published';LS.set('queue',queue);renderQueue();}catch(e){}}
$('#cGen').onclick=genContent;

applyLook();weather();reminders();
if(!S.key)setTimeout(()=>say('Hi! Pehle Settings (⚙️) me apna Gemini API key aur naam daal do, phir hum baatein karenge ❤️',true),600);
