'use strict';
(() => {
  // Parse only rendered rows. No network calls, session storage, form fields or page scripts.
  const compact = s => String(s || '').replace(/[\s\u00a0]+/g,' ').trim();
  const lower = s => compact(s).toLowerCase().replaceAll('ё','е');
  const visibleText = el => compact(el?.innerText ?? el?.textContent);
  const get = (root,sel) => Array.from(root.querySelectorAll(sel));
  const sleep = n => new Promise(r=>setTimeout(r,n));
  const validTerm = n => Number.isInteger(n) && (n===-1 || n>=1 && n<=24);
  const isPlan = url => url.origin==='https://lkstudy.tusur.ru' && url.pathname==='/study/plan';
  function navigation(){
    const terms=new Set();
    let current=0;
    for(const link of get(document,'.semesters-pagination a[href]')){
      const url=new URL(link.getAttribute('href'),location.href);
      const n=Number(url.searchParams.get('sem'));
      if(!isPlan(url)||!validTerm(n))continue;
      terms.add(n);
      if(link.classList.contains('active'))current=n;
    }
    return {terms:[...terms].sort((a,b)=>b-a),current};
  }
  function guard(sem){
    const url=new URL(location.href);
    if(!isPlan(url))return false;
    const param=url.searchParams.get('sem');
    if(sem===0)return param===null || validTerm(Number(param));
    return validTerm(sem) && (param===null ? navigation().current===sem : param===String(sem));
  }
  function id(sem,name) {
    let value=0x811c9dc5;
    for (const char of lower(name)) value=Math.imul(value^char.charCodeAt(0),0x01000193);
    return (sem===-1?'p':'s'+sem)+'x'+(value>>>0).toString(36);
  }
  function parseRow(cells,subject) {
    const [label,grade,date]=cells.map(compact), title=lower(label);
    let kind='',variant='';
    const w=title.match(/^(лабораторная|контрольная)\s+работа\s*№?\s*(\d{1,3})/);
    if(w)kind=(w[1]==='лабораторная'?'lab':'test')+w[2];
    else if(/^курсов(ой проект|ая работа)/.test(title))kind='project';
    else if(/^экзамен/.test(title))kind='exam';
    else if(/^зачет с оценкой/.test(title))kind=/практик|первичных навыков научно|^научно-исследовательская работа$/.test(lower(subject))?'practice':'graded';
    else if(/^зачет/.test(title))kind='pass';
    else throw Error('unrecognized-row');
    const rest=w?title.slice(w[0].length):kind==='project'?title.replace(/^курсов(ой проект|ая работа)/,''):'';
    variant=rest.trim().match(/^(?:вариант\s*№?\s*)?(\d{1,3})(?!\d)/)?.[1]||'';
    const g=lower(grade).replace(/^[^а-я0-9]+/u,'');
    const reviewing=/проверяется|на проверке|на рассмотрении|отправлено для оценивания/.test(lower(label+' '+grade));
    const fail=/не\s*зач[её]т|неудовлетворительно|^2(?:\D|$)/.test(g);
    const accepted=!fail&&/^(?:зачет|зачтено|отлично|хорошо|удовлетворительно|[345])(?:$|\s|[.(])/.test(g);
    if(!reviewing&&!fail&&!accepted&&g&&g!=='нет оценки')throw Error('unrecognized-result');
    const status=reviewing?'check':accepted?'done':'todo';
    const result=fail?'Незачёт':accepted?(g.match(/^[345]/)?.[0]||(/^зач/.test(g)?'Зачёт':compact(grade))):'';
    const item={kind,status,result,variant,date:(date||'').match(/\d{2}\.\d{2}\.\d{2,4}/)?.[0]||''};
    if(kind==='practice')item.note='Дневник и отчёт по практике учтены по общей строке «Зачёт с оценкой».';
    if(/[<>&]/.test(result))throw Error('unrecognized-result');
    return item;
  }
  function tableItems(root,name) {
    for (const table of get(root,'table')) {
      const lines=get(table,'tr').map(r=>get(r,'th,td'));
      const index=lines.findIndex(c=>lower(visibleText(c[0])).includes('аттестация')&&lower(visibleText(c[1])).includes('оценка'));
      if(index<0)continue;
      const items=[];
      for(const cells of lines.slice(index+1)){
        if(!cells.length || !cells.some(c=>visibleText(c)))continue;
        if(cells.length<3)throw Error('incomplete');
        const chunks=cells.slice(0,3).map(visibleText);
        const text=get(cells[0],'a,span,small,.badge').map(visibleText);
        const workLabel=text.find(t=>/^(лабораторная|контрольная) работа\s*№?\s*\d+$/i.test(t));
        if(workLabel&&chunks[0].startsWith(workLabel))chunks[0]=workLabel+' '+chunks[0].slice(workLabel.length);
        const notes=cells.slice(0,2).flatMap(c=>get(c,'[title],[aria-label]')).map(n=>n.title||n.getAttribute('aria-label')).join(' ');
        if(/проверяется|на проверке/i.test(notes))chunks[0]+=' проверяется';
        const item=parseRow(chunks,name);
        if(items.some(x=>x.kind===item.kind))throw Error('duplicate');
        items.push(item);
      }
      if(items.length)return items;
    }
    return null;
  }
  function subjects(){
    return get(document,'h3,[role=heading][aria-level="3"]').map(h=>{
      const button=h.querySelector('button,[role=button]');
      if(!button)return null;
      const name=visibleText(button)||visibleText(h);
      if(!name||/лабораторно[\s-]*экзаменационная сессия/i.test(name))return null;
      const container=h.closest('.accordion-item,.card')||h.parentElement;
      const control=button.getAttribute('aria-controls');
      const panel=control&&document.getElementById(control)||container;
      if(!panel||panel===document.body)return null;
      if(!button.hasAttribute('aria-expanded')&&!panel.querySelector('table,.accordion-collapse,.collapse,[role=tabpanel]')&&!button.classList.contains('accordion-button'))return null;
      return {button,name,panel,control};
    }).filter(Boolean)
  }
  async function scan(sem) {
    if(!guard(sem))throw Error('page');
    const until=Date.now()+15000;
    let found=[],prev='',same=0;
    while(Date.now()<until){
      if(!guard(sem))throw Error('page');
      if(document.querySelector('input[type=password]'))throw Error('login');
      found=subjects();
      const sig=found.map(x=>x.name).join('|');
      same=sig&&sig===prev?same+1:0;
      prev=sig;
      if(same>=2)break;
      await sleep(240);
    }
    if(!found.length)throw Error('empty');
    const list=[];
    for(const sub of found){
      if(!guard(sem)||!sub.button.isConnected)throw Error('changed');
      if(sub.name.length>220||/[<>&]/.test(sub.name))throw Error('subject');
      if(sub.button.getAttribute('aria-expanded')==='false'||sub.button.classList.contains('collapsed')){
        if(sub.button.closest('form'))throw Error('form');
        sub.button.click();
        await sleep(380);
      }
      let items;
      for(let i=0;i<15;i++){
        if(!guard(sem))throw Error('changed');
        items=tableItems(sub.panel,sub.name);
        if(items)break;
        await sleep(180);
      }
      if(!items)throw Error('incomplete');
      // Several parts can have identical titles and even identical assessment types.
      const parts=found.filter(other=>lower(other.name)===lower(sub.name));
      const part=parts.length>1?parts.indexOf(sub)+1:0;
      const code=id(sem,part?sub.name+'|'+(sub.control||part):sub.name);
      if(list.some(c=>c.code===code))throw Error('duplicate');
      list.push({name:sub.name,sem,code,items,...(part?{part}:{})});
    }
    if(subjects().length!==found.length)throw Error('changed');
    return list;
  }
  async function read(sem){
    if(!guard(sem))throw Error('page');
    if(sem)return {courses:await scan(sem)};
    for(let i=0;i<60;i++){
      if(!guard(0))throw Error('page');
      if(document.querySelector('input[type=password]'))throw Error('login');
      const {terms,current}=navigation();
      if(terms.some(n=>n>0)){
        return {terms,current,courses:current?await scan(current):[]};
      }
      await sleep(250);
    }
    throw Error('navigation');
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={parseRow,scan,tableItems,navigation,read};return}
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(sender.id!==chrome.runtime.id||sender.url!==chrome.runtime.getURL('index.html')||!guard(msg.sem))return;
    if(msg.op==='ready'){reply({ok:true});return}
    if(msg.op!=='read')return;
    read(msg.sem).then(data=>reply({ok:true,...data})).catch(e=>reply({ok:false,reason:e.message}));
    return true;
  });
})();
