'use strict';
const pause=t=>new Promise(ok=>setTimeout(ok,t));
let syncing=false;
const displayTime=t=>new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(t));
const fromToday=()=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).format(new Date()).replace(/\s*г\.$/,'');
function setSync(message,tone=''){
  $('syncText').textContent=message;
  $('syncBar').dataset.tone=tone;
  $('syncNow').disabled=syncing;
  $('syncNow').textContent=syncing?'Обновление…':'Обновить из ТУСУРа';
  $('syncLogin').hidden=tone!=='error';
}
function carryOver(oldPlan,next,changes){
  const sameName=(x,y)=>x.sem===y.sem&&normal(x.name)===normal(y.name);
  const manual={};
  for(const prev of oldPlan){
    const match=next.find(c=>c.code===prev.code&&sameName(prev,c)) ||
      (!prev.part&&next.find(c=>!c.part&&sameName(prev,c)));
    if(!match)throw Error('incomplete');
    for(const was of prev.items){
      const now=match.items.find(a=>a.kind===was.kind);
      if(!now)throw Error('incomplete');
      const mark=changes[prev.code+'-'+was.kind];
      if(mark&&was.status===now.status&&was.result===now.result&&was.date===now.date)manual[match.code+'-'+now.kind]=mark;
    }
  }
  return manual;
}
async function readTab(sem){
  const tab=await chrome.tabs.create({url:planURL(sem),active:false});
  const send=op=>chrome.tabs.sendMessage(tab.id,{op,sem},{frameId:0});
  let ready=false;
  try{
    const limit=Date.now()+45000;
    while(Date.now()<limit){
      try{if((await send('ready'))?.ok){ready=true;break}}catch{}
      try{await chrome.tabs.get(tab.id)}catch{throw Error('closed')}
      await pause(450);
    }
    if(!ready)throw Error('login');
    const reply=await send('read');
    if(!reply?.ok)throw Error(reply?.reason||'incomplete');
    if(!sem && (!Array.isArray(reply.terms)||!reply.terms.length||
       reply.terms.some(n=>!validTerm(n))||reply.current&&!reply.terms.includes(reply.current)))throw Error('navigation');
    const expected=sem||reply.current;
    if(!Array.isArray(reply.courses)||(expected&&!reply.courses.length)||reply.courses.some(c=>c.sem!==expected))throw Error('incomplete');
    return reply;
  }finally{
    // A redirect to a login screen or a tab the user took over must be left alone.
    if(ready)try{
      if((await send('ready'))?.ok&&!(await chrome.tabs.get(tab.id)).active)await chrome.tabs.remove(tab.id);
    }catch{}
  }
}
async function refreshPlan(){
  if(syncing)return;
  syncing=true;
  let term=0;
  try{
    setSync('Читаю список семестров…','loading');
    const first=await readTab(0);
    const next=[],missed=[];
    for(const n of new Set([...first.terms,...courses.map(c=>c.sem)])){
      term=n;
      const old=courses.filter(c=>c.sem===n);
      setSync('Читаю учебный план · '+termName(n),'loading');
      try{
        if(!first.terms.includes(n))throw Error('missing');
        const batch=(n===first.current?first:await readTab(n)).courses;
        carryOver(old,batch,edits);
        next.push(...batch);
      }catch(e){
        if(e.message==='login'||e.message==='closed')throw e;
        next.push(...old);
        missed.push(n);
      }
    }
    if(!next.length)throw Error('incomplete');
    const manual=carryOver(courses,next,edits);
    const updated=planData(next,manual,fromToday());
    const previous={view,course:courses.find(c=>c.code===course),sem,finals,filter,search,sort,dir};
    if($('modal').open)$('modal').close();
    loadPlan(JSON.stringify(updated));
    view=previous.view;sem=previous.sem;finals=previous.finals;filter=previous.filter;
    sort=previous.sort;dir=previous.dir;search=$('query').value=previous.search;
    course=previous.course?courses.find(c=>c.code===previous.course.code)?.code||'':'';
    await save();render();
    if(missed.length){
      syncing=false;
      setSync('Не обновлены разделы «'+missed.map(n=>termName(n)).join('», «')+'». Для них оставлены прежние данные, если они были.','error');
      $('syncLogin').href=planURL(missed[0]);
      return;
    }
    const now=Date.now();
    if(localOK)put('desk-last-refresh',String(now));
    syncing=false;setSync('Обновлено из ТУСУРа · '+displayTime(now),'good');
  }catch(e){
    syncing=false;
    let problem=e.message==='login'?'Войдите в ТУСУР в этом профиле Chrome и повторите обновление.':e.message==='closed'?'Вкладку плана закрыли до окончания чтения.':'Не удалось прочитать план полностью. Проверьте доступ к кабинету и вкладку «Аттестация».';
    setSync((term?termName(term)+'. ':'')+problem+(rows.length?' Сохранены данные на '+snapshot+'.':''),'error');
    $('syncLogin').href=planURL(term);
  }
}
$('syncNow').onclick=refreshPlan;
chrome.runtime.onMessage.addListener((msg,from,reply)=>{
 if(msg.operation==='update-dashboard'&&from.id===chrome.runtime.id){reply({ok:true});refreshPlan()}
});
if(get('auto-refresh')==='off')$('autoCheck').checked=false;
$('autoCheck').onchange=e=>put('auto-refresh',e.target.checked?'on':'off');
if($('autoCheck').checked)refreshPlan();
else setSync('Автообновление выключено'+(rows.length?' · данные на '+snapshot:''));
