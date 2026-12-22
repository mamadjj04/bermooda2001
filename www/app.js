const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
let cfg;
try { cfg=JSON.parse(localStorage.getItem('cfg')||'{}'); } catch { cfg={}; }
cfg.localOllamaUrl=cfg.localOllamaUrl||'http://127.0.0.1:11434';
cfg.localComfyUrl=cfg.localComfyUrl||'http://127.0.0.1:8188';
let chats=[],cur,busy=false,db,recognition=null,speakAnswers=false,lastStatus=null;
const fresh=()=>({title:'گفتگوی تازه',messages:[]});
const idb=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=m=>db.transaction('s',m).objectStore('s');
const save=()=>db&&idb(store('readwrite').put(chats,'chats')).catch(()=>alert('ذخیره نشد؛ فضای دستگاه را بررسی کنید.'));
function rich(box,s){
  for(const b of blocks(s)){
    if(b.code){const c=el('button','کپی کد');c.onclick=()=>navigator.clipboard.writeText(b.text).then(()=>c.textContent='کپی شد').catch(()=>{});box.append(c,el('pre',b.text));continue}
    const p=el('div');p.dir='auto';
    for(const x of b.text.trim().split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/))p.append(/^\*\*.+\*\*$/.test(x)?el('b',x.slice(2,-2)):/^`.+`$/.test(x)?el('code',x.slice(1,-1)):x);
    box.append(p);
  }
}
function draw(){
  $('list').replaceChildren(...chats.map(c=>{const b=el('button',c.title,c===cur?'on':'');b.onclick=()=>{cur=c;document.body.className='';draw()};return b}));
  $('log').replaceChildren(...cur.messages.map(m=>{
    const d=el('div','',`msg ${m.role==='user'?'user':''} ${m.error?'error':''}`);
    if(m.by)d.append(el('small',m.by));if(m.text)rich(d,m.text);
    if(m.image){const i=el('img');i.src=m.image;i.alt='تصویر ساخته‌شده با موتور محلی برمودا';i.loading='lazy';const a=el('a','باز کردن / ذخیره تصویر');a.href=m.image;a.download='bermooda.png';d.append(i,a)}
    if(m.role==='assistant'&&m.text){const b=el('button','🔊 پخش پاسخ');b.onclick=()=>speak(m.text);d.append(b)}
    return d;
  }));
  if(!cur.messages.length)$('log').append(el('div','به برمودا خوش آمدی؛ موتورهای محلی را از وضعیت بالا بررسی کن.','empty'));
  if(busy===cur)$('log').append(el('div','در حال پردازش روی موتور محلی…','msg'));
  $('send').disabled=!!busy;$('log').scrollTop=$('log').scrollHeight;updateModelLabel();
}
function updateModelLabel(){
  const m=$('mode').value;
  const labels={'bermooda-hi':'برمودا های','bermooda-code':'برمودا کد','bermooda-picture':'برمودا پیکچر','bermooda-ask':'برمودا اَسک'};
  $('activeModel').textContent=labels[m]||'برمودا های';
  $('askPanel').hidden=m!=='bermooda-ask';
  $('input').placeholder=m==='bermooda-ask'?'متن درس یا جزوه را بچسبانید، یا موضوع طراحی سؤال را بنویسید…':m==='bermooda-picture'?'توضیح تصویر را بنویسید…':'پیام خود را بنویسید…';
}
function getAskOptions(){return {subject:$('askSubject').value,grade:$('askGrade').value,type:$('askType').value,difficulty:$('askDifficulty').value,count:$('askCount').value,topic:$('askTopic').value.trim(),includeAnswers:$('askAnswers').checked};}
function speak(text){
  if(!('speechSynthesis'in window)){$('voiceStatus').textContent='پخش صوت در این دستگاه پشتیبانی نمی‌شود.';return;}
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=/[\u0600-\u06FF]/.test(text)?'fa-IR':'en-US';u.rate=1;u.pitch=1;speechSynthesis.speak(u);
}
function normaliseBase(value,fallback){
  const raw=String(value||'').trim();if(!raw)return fallback;
  let u;try{u=new URL(raw)}catch{throw new Error('نشانی سرویس محلی معتبر نیست.')}
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw new Error('نشانی باید با http یا https شروع شود و نباید نام کاربری/رمز داشته باشد.');
  return u.toString().replace(/\/$/,'');
}
async function directJson(url,options={},timeout=8000){
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeout);
  try{const response=await fetch(url,{...options,signal:controller.signal});const text=await response.text();let data={};try{data=text?JSON.parse(text):{}}catch{throw new Error('پاسخ سرویس محلی قابل خواندن نیست؛ CORS و نشانی سرور را بررسی کن.')};if(!response.ok)throw new Error(data.error||`HTTP ${response.status}`);return data}
  finally{clearTimeout(timer)}
}
async function checkLocalStatus(showMessage=false){
  const ollamaBase=normaliseBase(cfg.localOllamaUrl,'http://127.0.0.1:11434');
  const comfyBase=normaliseBase(cfg.localComfyUrl,'http://127.0.0.1:8188');
  let status;
  if(window.bermoodaLocal?.status){status=await window.bermoodaLocal.status();}
  else{
    status={ollama:{connected:false,models:[]},comfy:{connected:false}};
    try{const d=await directJson(`${ollamaBase}/api/tags`);const models=(d.models||[]).map(m=>m.name||m.model);const has=n=>models.some(m=>m===n||m.startsWith(n+':'));status.ollama={connected:true,models,required:{hi:has('bermooda-hi'),code:has('bermooda-code'),ask:has('bermooda-ask')}}}catch(e){status.ollama.error=e.message}
    try{await directJson(`${comfyBase}/system_stats`);status.comfy={connected:true}}catch(e){status.comfy.error=e.message}
  }
  lastStatus=status;renderStatus(status);
  if(showMessage)$('settingsStatus').textContent=`Ollama: ${status.ollama.connected?'متصل':'قطع'} | ComfyUI: ${status.comfy.connected?'متصل':'قطع'}`;
  return status;
}
function renderStatus(status){
  const o=status?.ollama||{},c=status?.comfy||{};
  const required=o.required||{};
  const installed=['hi','code','ask'].filter(k=>required[k]).length;
  const modelsReady=installed===3;
  $('ollamaState').textContent=o.connected?`Ollama: متصل · ${installed}/۳ مدل برمودا`:'Ollama: قطع';
  $('ollamaState').className=o.connected&&modelsReady?'statusOk':'statusBad';
  $('comfyState').textContent=`ComfyUI: ${c.connected?'متصل':'قطع'}`;$('comfyState').className=c.connected?'statusOk':'statusBad';
  $('engineStatus').textContent=!o.connected?'موتور متن: قطع':modelsReady?'موتورهای متن آماده':'مدل‌های متن ناقص';
  $('engineStatus').className=o.connected&&modelsReady?'statusOk':'statusBad';
}
async function localChat(engine,history,askOptions){
  if(window.bermoodaLocal?.chat)return window.bermoodaLocal.chat({engine,history,askOptions});
  const base=normaliseBase(cfg.localOllamaUrl,'http://127.0.0.1:11434');
  const name={hi:'bermooda-hi',code:'bermooda-code',ask:'bermooda-ask'}[engine];
  const tags=await directJson(`${base}/api/tags`);const found=(tags.models||[]).some(m=>(m.name||m.model)===name);
  if(!found)throw new Error(`مدل ${name} نصب نشده است. اسکریپت setup-macos.sh یا setup-windows.ps1 را روی رایانه میزبان اجرا کن.`);
  const messages=buildLocalMessages(engine,history,askOptions);
  const data=await directJson(`${base}/api/chat`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:name,messages,stream:false,think:false,keep_alive:'30s',options:{temperature:engine==='ask'?0.3:engine==='code'?0.1:0.45,top_p:0.8,repeat_penalty:1.12,repeat_last_n:128,num_ctx:4096,num_predict:engine==='code'?1400:900}})},240000);
  if(!data.message?.content)throw new Error('مدل محلی پاسخ متنی برنگرداند.');return {text:data.message.content,model:name};
}
async function blobToDataUrl(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('خواندن تصویر تولیدشده ناموفق بود.'));reader.readAsDataURL(blob);
  });
}
async function directComfyImage(prompt){
  const base=normaliseBase(cfg.localComfyUrl,'http://127.0.0.1:8188');
  const wfResponse=await fetch('./workflow-api.json');
  if(!wfResponse.ok)throw new Error('فایل workflow تصویر در برنامه پیدا نشد.');
  const workflow=await wfResponse.json();
  // SD 1.5 CLIP is strongest with English prompts; translate locally when Bermooda Hi is installed.
  let visualPrompt=prompt;
  try{
    const baseOllama=normaliseBase(cfg.localOllamaUrl,'http://127.0.0.1:11434');
    const translated=await directJson(`${baseOllama}/api/chat`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'bermooda-hi',stream:false,think:false,keep_alive:'30s',messages:[{role:'system',content:'Translate the visual idea into one concise, detailed English text-to-image prompt. Return only the prompt, with no commentary.'},{role:'user',content:prompt}],options:{temperature:0.2,num_ctx:2048}})},45000);
    if(translated.message?.content&&/[A-Za-z]/.test(translated.message.content))visualPrompt=translated.message.content.trim();
  }catch{}
  workflow['2'].inputs.text=visualPrompt;
  workflow['5'].inputs.seed=Math.floor(Math.random()*2147483646)+1;
  const started=await directJson(`${base}/prompt`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:workflow,client_id:'bermooda-android'})},15000);
  if(!started.prompt_id)throw new Error('ComfyUI درخواست تصویر را نپذیرفت. checkpoint و workflow را بررسی کن.');
  let images=[];
  for(let i=0;i<360;i++){
    await new Promise(resolve=>setTimeout(resolve,1000));
    const history=await directJson(`${base}/history/${encodeURIComponent(started.prompt_id)}`,{},10000).catch(()=>null);
    const entry=history?.[started.prompt_id];
    if(entry?.status?.status_str==='error')throw new Error('ComfyUI هنگام ساخت تصویر خطا داد.');
    if(entry?.outputs){images=Object.values(entry.outputs).flatMap(item=>item.images||[]);if(images.length)break;}
  }
  if(!images.length)throw new Error('ساخت تصویر بیش از ۶ دقیقه طول کشید یا خروجی تصویری دریافت نشد.');
  const image=images[0];const query=new URLSearchParams({filename:image.filename,subfolder:image.subfolder||'',type:image.type||'output'});
  const response=await fetch(`${base}/view?${query}`);if(!response.ok)throw new Error(`دریافت تصویر از ComfyUI ناموفق بود (HTTP ${response.status}).`);
  const blob=await response.blob();if(blob.size>12*1024*1024)throw new Error('حجم تصویر بیش از ۱۲ مگابایت است.');
  return {image:await blobToDataUrl(blob),text:'تصویر با موتور محلی برمودا ساخته شد.',model:'ComfyUI / Stable Diffusion 1.5'};
}
async function localImage(prompt){
  if(window.bermoodaLocal?.generateImage)return window.bermoodaLocal.generateImage({prompt});
  return directComfyImage(prompt);
}
async function send(){
  if(busy)return;
  const engine=route($('input').value.trim(),$('mode').value);
  const askOptions=engine==='ask'?getAskOptions():{};
  let text=$('input').value.trim();
  if(!text&&engine==='ask'){
    const subject={biology:'زیست‌شناسی',literature:'ادبیات فارسی',mixed:'زیست‌شناسی و ادبیات فارسی'}[askOptions.subject];
    text=`بر اساس تنظیمات انتخاب‌شده، ${askOptions.count} سؤال از ${subject} طراحی کن${askOptions.topic?'؛ موضوع: '+askOptions.topic:''}.`;
  }
  if(!text)return;
  const chat=cur;if(!chat.messages.length)chat.title=(engine==='ask'?'طراحی سؤال: ':engine==='picture'?'تصویر: ':'')+text.slice(0,30);
  chat.messages.push({role:'user',text,model:engine});$('input').value='';busy=chat;draw();
  try{
    if(engine==='picture'){
      const result=await localImage(text);
      chat.messages.push({role:'assistant',by:'برمودا پیکچر · ComfyUI محلی',model:engine,text:result.text,image:result.image});
    }else{
      const result=await localChat(engine,chat.messages,askOptions);
      chat.messages.push({role:'assistant',by:NAMES[engine],model:engine,text:result.text});
      if(speakAnswers&&result.text)speak(result.text);
    }
  }catch(e){chat.messages.push({role:'assistant',error:true,text:'اتصال یا پردازش محلی ناموفق بود: '+e.message})}
  busy=false;save();draw();
}
function openSettings(){
  $('ollamaUrl').value=cfg.localOllamaUrl;$('comfyUrl').value=cfg.localComfyUrl;
  $('dlg').showModal();checkLocalStatus(true).catch(e=>$('settingsStatus').textContent=e.message);
}
function saveSettings(){
  try{cfg.localOllamaUrl=normaliseBase($('ollamaUrl').value,'http://127.0.0.1:11434');cfg.localComfyUrl=normaliseBase($('comfyUrl').value,'http://127.0.0.1:8188');localStorage.setItem('cfg',JSON.stringify(cfg));$('settingsStatus').textContent='نشانی‌ها ذخیره شدند.';checkLocalStatus(true).catch(e=>$('settingsStatus').textContent=e.message)}
  catch(e){$('settingsStatus').textContent=e.message}
}
$('set').onclick=openSettings;
$('closeSettings').onclick=()=>$('dlg').close();
$('saveSettings').onclick=saveSettings;
$('refreshSettingsStatus').onclick=()=>checkLocalStatus(true).catch(e=>$('settingsStatus').textContent=e.message);
$('refreshStatus').onclick=()=>checkLocalStatus(false).catch(e=>{$('engineStatus').textContent='خطا در بررسی';$('settingsStatus').textContent=e.message});
$('menu').onclick=()=>document.body.classList.toggle('open');
$('new').onclick=()=>{if(cur.messages.length)chats.unshift(cur=fresh());document.body.className='';draw()};
$('del').onclick=()=>{if(!confirm('این گفتگو حذف شود؟'))return;chats=chats.filter(c=>c!==cur);if(!chats.length)chats=[fresh()];cur=chats[0];save();draw()};
$('send').onclick=send;
$('mode').onchange=updateModelLabel;
$('speakToggle').onclick=()=>{speakAnswers=!speakAnswers;$('speakToggle').textContent=speakAnswers?'🔊 صدا: روشن':'🔊 صدا: خاموش';$('speakToggle').setAttribute('aria-pressed',String(speakAnswers));if(!speakAnswers&&'speechSynthesis'in window)speechSynthesis.cancel()};
$('mic').onclick=()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){$('voiceStatus').textContent='گفتار به متن در این مرورگر پشتیبانی نمی‌شود. از Chrome یا Edge به‌روز استفاده کنید.';return;}
  if(recognition){recognition.stop();recognition=null;$('mic').textContent='🎙';return;}
  recognition=new SR();recognition.lang='fa-IR';recognition.interimResults=true;recognition.continuous=false;$('mic').textContent='⏹';$('voiceStatus').textContent='در حال گوش دادن…';
  recognition.onresult=e=>{let s='';for(let i=e.resultIndex;i<e.results.length;i++)s+=e.results[i][0].transcript;$('input').value=s};
  recognition.onerror=e=>$('voiceStatus').textContent='خطای تشخیص صدا: '+e.error;
  recognition.onend=()=>{recognition=null;$('mic').textContent='🎙';if(!$('voiceStatus').textContent.startsWith('خطا'))$('voiceStatus').textContent='گفتار ثبت شد؛ برای ارسال روی دکمه ارسال بزنید.'};
  recognition.start();
};
$('input').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();send()}};
(async()=>{try{const o=indexedDB.open('bermooda');o.onupgradeneeded=()=>o.result.createObjectStore('s');db=await idb(o);chats=await idb(store('readonly').get('chats'))||[]}catch{}
  if(!chats.length)chats=[fresh()];cur=chats[0];draw();checkLocalStatus().catch(()=>{});
})();
