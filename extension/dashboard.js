'use strict';
const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q));
const paths={
grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
out:'M6 18 18 6M6 6h12v12',moon:'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5m0-9v.3',
calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18',
todo:'M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 3h6l1 4H8zM8 12h8M8 16h5',
check:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2.5',
done:'M21.5 10a9.5 9.5 0 1 1-5-6.5M8 11l4 4L21 5',
search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
filter:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
down:'M6 9l6 6 6-6',up:'M12 20V4M5 11l7-7 7 7',right:'M9 6l6 6-6 6',left:'M15 6l-6 6 6 6',
lab:'M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15q2-2 5-.5t5-.5',
test:'M15 5l4 4M4 20l4.5-1 12-12q1.6-1.6 0-3.2l-.6-.6q-1.5-1.5-3.2.1l-12 12Z',
project:'M4 6h6l2 2h8q2 0 2 2v8q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z M2 11h20',
practice:'M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2M8 7V4h8v3M2 12q10 5 20 0M12 13v3',
exam:'M1 9l11-5 11 5-11 5ZM5 11v6q7 5 14 0v-6M22 9v7',
x:'M6 6l12 12M6 18 18 6',lock:'M5 10h14q2 0 2 2v7q0 2-2 2H5q-2 0-2-2v-7q0-2 2-2M7 10V7a5 5 0 0 1 10 0v3M12 14v3',
sort:'M8 5v14M4 9l4-4 4 4m4-4v14m-4-4 4 4 4-4',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'
};
function icon(n,w=18){return '<svg class="ico" aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'}
all('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i,e.dataset.i=='lock'?28:e.dataset.i=='out'?16:18));
const states={todo:'К сдаче',check:'На проверке',done:'Зачтено'}, order=Object.keys(states);
const names={test:'Контрольная работа',lab:'Лабораторная работа',project:'Курсовой проект',practice:'Дневник и отчёт по практике',exam:'Экзамен',pass:'Зачёт',graded:'Зачёт с оценкой'};
const typeOf=k=>k.replace(/\d+$/,'');
function itemName(k){const t=typeOf(k);return names[t]+(k.length>t.length?' '+k.slice(t.length):'')}
function flatten(courses){return courses.flatMap(c=>c.items.map(a=>({...a,id:c.code+'-'+a.kind,code:c.code,sem:c.sem,subject:c.name+(c.part?' · '+c.part:''),type:typeOf(a.kind),name:itemName(a.kind),isFinal:['exam','graded','pass'].includes(a.kind)})))}
function counts(rows){let r={todo:0,check:0,done:0,n:rows.length};for(const a of rows)r[a.state]++;r.left=r.n-r.done;r.pct=r.n?Math.round(100*r.done/r.n):0;return r}
const statuses=(rows,edits)=>rows.map(a=>({...a,state:edits[a.id]?.status||a.status}));
const normal=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\d]/gu,'');
function shortName(a){return a.subject.split(/[^а-яёa-z0-9]+/i).filter(x=>x.length>1).map(x=>x[0]).join('')}
function matches(a,q){let alias=({lab:'лр',test:'кр',project:'кп',practice:'практика'})[a.type]||a.type;
return [a.name,a.subject,alias+a.kind.slice(a.type.length),shortName(a),termName(a.sem)].some(x=>normal(x).includes(q))}
const labels=['Работы','Экзамены и зачёты'];
const planURL=sem=>'https://lkstudy.tusur.ru/study/plan'+(sem?'?sem='+sem:'');
const validTerm=n=>Number.isInteger(n)&&(n===-1||n>=1&&n<=24);
const termName=n=>n===-1?'Перезачёты':n+' семестр';
let rows=[],courses=[],edits={},sem=0,view='list',finals=false,filter='',search='',course='',sort='',dir=1,toastTimer,selected,draft,localOK=true;
const storage='semester-desk-v1',embedded=$('seed').textContent.trim();
let snapshot='';
function get(k){try{return localStorage.getItem(k)}catch{return null}}
function put(k,v){try{localStorage.setItem(k,v);return true}catch{return false}}
function planData(plan,changes,date){
 return {schema:1,date,courses:plan.filter(c=>c.sem>0),transfers:plan.filter(c=>c.sem===-1),edits:changes};
}
function portable(){return JSON.stringify(planData(courses,edits,snapshot))}
async function save(){localOK=put(storage,portable())}
function setTheme(dark){document.documentElement.dataset.theme=dark?'dark':'light';$('theme').innerHTML=icon(dark?'sun':'moon',19);$('theme').title=dark?'Светлая тема':'Тёмная тема'}
setTheme(get('desk-theme')=='dark');
$('theme').onclick=()=>{let dark=document.documentElement.dataset.theme!=='dark';setTheme(dark);put('desk-theme',dark?'dark':'light')};
function gate(msg){$('desk').hidden=true;$('gate').hidden=false;if(msg)$('reason').textContent=msg}
function loadPlan(txt){
 const obj=JSON.parse(txt);
 if(obj?.schema!==1||!Array.isArray(obj.courses)||obj.courses.length<1||obj.courses.length>300||!/^\d{1,2} [а-яё]+ \d{4}$/.test(obj.date))throw Error();
 const transfers=obj.transfers??[];
 if(!Array.isArray(transfers)||transfers.length>300||transfers.some(c=>c.sem!==-1)||obj.courses.some(c=>c.sem<=0))throw Error();
 const plan=[...obj.courses,...transfers],ids=new Set(),codes=new Set();
 for(let c of plan){
   if(!validTerm(c.sem)||typeof c.name!=='string'||!c.name.trim()||c.name.length>220||/[<>&]/.test(c.name)||!Array.isArray(c.items)||!c.items.length||c.items.length>100||typeof c.code!=='string'||!/^[a-z][a-z0-9]{0,25}$/.test(c.code)||codes.has(c.code))throw Error();
   if(c.part!==undefined&&(!Number.isInteger(c.part)||c.part<1||c.part>300))throw Error();
   codes.add(c.code);
   for(let a of c.items){
     const id=c.code+'-'+a.kind;
     if(typeof a.kind!=='string'||!/^(lab\d{1,3}|test\d{1,3}|project|practice|exam|pass|graded)$/.test(a.kind)||!order.includes(a.status)||ids.has(id))throw Error();
     for(let k of ['date','variant','result','note'])if(a[k]!==undefined&&(typeof a[k]!=='string'||/[<>&]/.test(a[k])||a[k].length>360))throw Error();
     ids.add(id);
   }
 }
 const changes={};
 for(let [id,edit] of Object.entries(obj.edits||{}))if(ids.has(id)&&order.includes(edit?.status))changes[id]={status:edit.status};
 snapshot=obj.date;courses=plan;edits=changes;rows=flatten(courses);
 const sems=[...new Set(obj.courses.map(c=>c.sem))].sort((a,b)=>a-b);
 if(transfers.length)sems.push(-1);
 document.querySelector('.titlebar .segments').innerHTML='<button data-sem="0">Все семестры</button>'+sems.map(n=>'<button data-sem="'+n+'">'+termName(n)+'</button>').join('');
 view='list';course='';sem=0;finals=false;clearFilters();
 $('gate').hidden=true;$('desk').hidden=false;render()
}
function start(){
 const txt=get(storage)||embedded;
 if(!txt)return gate();
 try{loadPlan(txt)}catch{gate('Не удалось прочитать план. Откройте исходный HTML или резервную копию JSON.')}
}
$('openfile').onclick=()=>$('import').click();
$('import').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
  if(file.size>2000000)throw Error();
  let txt=await file.text();
  if(txt.trim().startsWith('<')){const match=txt.match(/<script type="application\/json" id="seed">([^<]+)<\/script>/);if(!match)throw Error();txt=match[1]}
  if(rows.length&&!confirm('Заменить текущую сводку выбранной копией? Ваши отметки в этом браузере будут заменены.'))return;
  loadPlan(txt);await save();render();toast(localOK?'План открыт и сохранён в браузере':'План открыт только до закрытия страницы')
 }catch{toast('Не удалось прочитать файл. Выберите HTML или JSON из «Зачётки».')}
};
function toast(s){let e=$('toast');e.textContent=s;e.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,3700)}
function badge(k){return '<span class="pill '+k+'">'+states[k]+'</span>'}
function bubbles(k,n=k){return '<i class="bubble '+k+'">'+icon(n,21)+'</i>'}
function art(){return '<svg class="art" viewBox="0 0 400 164" preserveAspectRatio="none" fill="none" aria-hidden="true">'+Array.from({length:19},(_,i)=>'<path d="M'+(-45+i*6)+' 175 Q '+(110+i*6)+' '+(189-3*i)+' '+(176+i*5)+' '+(75+i*4)+' T430 '+(-47+7*i)+'" stroke="#e4d9ff" stroke-width=".85" opacity=".18"/>').join('')+'</svg>'}
function metrics(arr){
 const c=counts(arr),cap=finals?'Аттестации':view=='courses'||course?'Все задания':'Прогресс по работам';
 $('metrics').innerHTML='<div class="progress">'+art()+'<div><small>'+cap+'</small><b>'+c.done+' <span style="font-size:.54em;font-weight:500;letter-spacing:-.6px;opacity:.82">из '+c.n+'</span></b><div class="caption">'+(!c.n?'Нет заданий':c.left?'Осталось закрыть · '+c.left:'Всё зачтено')+'</div></div><div class="ring"><svg viewBox="0 0 108 108" aria-hidden="true"><circle cx="54" cy="54" r="47" fill="none" stroke="#ffffff35" stroke-width="8"/><circle cx="54" cy="54" r="47" pathLength="100" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+(c.n?100*c.done/c.n:0)+' 100"/></svg><div><strong>'+c.pct+'%</strong><span>готово</span></div></div></div>'+order.map(k=>'<button class="metric '+k+'" data-status="'+k+'" aria-pressed="'+(filter==k)+'" title="Фильтр · '+states[k]+'"><span class="line">'+bubbles(k)+icon(filter===k?'x':'out',17)+'</span><span><b>'+c[k]+'</b><small>'+states[k]+'</small></span></button>').join('')
}
function render(){
 const dataRows=statuses(rows,edits).filter(r=>sem?r.sem===sem:r.sem>0);
 const grouped=view==='courses'&&!course;
 const focusData=course?dataRows.filter(a=>a.code===course):view==='courses'?dataRows:dataRows.filter(r=>r.isFinal===finals);
 metrics(focusData);
 $('title').textContent=sem===-1?'Перезачёты':view==='list'?'Учебный план':'Дисциплины';
 $('stamp').textContent='Данные на '+snapshot+(Object.keys(edits).length?' · есть свои отметки':'');
 $('bottom').textContent=localOK?'Изменения сохраняются в этом браузере':'Хранилище недоступно, изменения только до закрытия';
 $('cab').href=planURL(sem);
 all('[data-page]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.page===view));
 all('[data-sem]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.sem===sem));
 $('tabs').innerHTML=course?'<button class="back" id="back">'+icon('left')+'Все дисциплины</button>':grouped?'<h3>Дисциплины <span class="number">'+new Set(dataRows.map(a=>a.code)).size+'</span></h3>':labels.map((n,i)=>'<button data-tab="'+i+'" aria-pressed="'+(!!i===finals)+'">'+n+' <span class="number">'+dataRows.filter(a=>a.isFinal===!!i).length+'</span></button>').join('');
 $('query').placeholder=grouped?'Найти дисциплину':'Найти работу';$('filter').value=filter;$('filter').parentElement.classList.toggle('chosen',!!filter);
 let found=focusData.filter(a=>(!filter||a.state===filter)&&matches(a,normal(search)));
 let html='';
 if(!found.length){html='<div class="empty"><h3>'+(focusData.length?'Нет совпадений':'В этом разделе нет заданий')+'</h3><button id="clear">Показать все</button></div>'}
 else if(grouped){html='<div class="coursegrid">'+[...new Set(found.map(a=>a.code))].map(code=>{
 let batch=dataRows.filter(a=>a.code===code),a=batch[0],c=counts(batch);
 return '<button data-course="'+code+'" class="course"><span class="coursehint">'+termName(a.sem)+' · '+c.done+' из '+c.n+icon('right',16)+'</span><h3>'+a.subject+'</h3><span class="bar">'+order.slice().reverse().map(k=>c[k]?'<span class="'+k+'" style="flex:'+c[k]+'"></span>':'').join('')+'</span><span class="chips">'+order.map(k=>c[k]?'<span class="tagline '+k+'"><span class="dot"></span>'+states[k]+' '+c[k]+'</span>':'').join('')+'</span></button>'}).join('')+'</div>'}
 else{
 const field=(a,k)=>k==='state'?order.indexOf(a.state):a[k];
 found.sort((a,b)=>sort?String(field(a,sort)).localeCompare(String(field(b,sort)),'ru',{numeric:true})*dir:order.indexOf(a.state)-order.indexOf(b.state));
 html='<div class="cols">'+[['name','Задание'],['subject','Дисциплина'],sem===-1?['result','Оценка']:['sem','Семестр'],['state','Статус']].map(([k,v])=>'<button data-sort="'+k+'">'+v+(sort===k?icon(dir===1?'up':'down',14):k==='sem'?icon('sort',14):'')+'</button>').join('')+'</div>';
 html+=found.map(a=>'<button class="row" data-id="'+a.id+'"><span class="cell">'+bubbles(a.type,['pass','graded'].includes(a.type)?'exam':a.type)+'<span>'+a.name+'</span></span><span class="subj">'+a.subject+'</span><span class="sem">'+(a.sem===-1?a.result||'–':a.sem+' сем.')+'</span>'+badge(a.state)+icon('right',17)+'</button>').join('')
 }
 $('list').innerHTML=html;$('total').textContent='Показано заданий · '+found.length+' из '+focusData.length;
}
function clearFilters(){filter=sort=search=$('query').value='';dir=1}
$('query').oninput=e=>{search=e.target.value;render()};
$('filter').onchange=e=>{filter=e.target.value;render()};
function dialog(title,body){$('sheet').innerHTML='<div class="panelhead"><h2 id="heading">'+title+'</h2><button class="square" id="close" aria-label="Закрыть">'+icon('x',22)+'</button></div>'+body;if(!$('modal').open)$('modal').showModal()}
$('modal').onclick=e=>{if(e.target===$('modal')&&!e.target.matches(':hover'))e.target.close()};
function detail(id){
 selected=rows.find(a=>a.id===id);const a=selected;draft=edits[id]?.status||a.status;
 const previous=a.result==='Незачёт';
 const notes=[a.variant?'Вариант '+a.variant:'',a.note||'',previous?'Незачёт'+(a.date?' от '+a.date:'')+'. '+(a.status==='check'?'Повторная отправка на проверке.':'Нужно исправить работу и сдать повторно.'):a.date?'Результат на '+a.date+' · '+a.result:a.status==='check'?'Работа отправлена преподавателю.':'Отметки о сдаче или проверке в плане пока нет.'].filter(Boolean);
 dialog(a.name,'<p class="detail">'+a.subject+'</p><span class="tagline">'+termName(a.sem)+'</span><div class="note"><strong>В учебном плане · '+states[a.status]+'</strong>'+notes.join('<br>')+'</div><div class="edit"><strong>Моя отметка</strong><div class="segments">'+order.map(k=>'<button data-draft="'+k+'" aria-pressed="'+(draft===k)+'">'+states[k]+'</button>').join('')+'</div><p class="desc">Изменится только эта сводка. В личный кабинет ничего не отправляется.</p>'+(edits[id]?'<button class="reset" data-draft="'+a.status+'">Вернуть статус из плана</button>':'')+'</div><div class="line"><a class="secondary" href="'+planURL(a.sem)+'" target="_blank" rel="noopener noreferrer">В ТУСУР '+icon('out',15)+'</a><button class="primary" id="save">Сохранить</button></div>')
}
function guide(){
 dialog('Об учебном плане','<div class="guide"><p><strong>Локальный учебный план</strong><br>Сводка открывается внутри Chrome. Расширение читает строки аттестации через уже открытый сеанс ТУСУРа и сохраняет их в этом профиле браузера.</p><p><strong>К сдаче</strong> означает, что нет ни положительной оценки, ни отметки о проверке. Это не всегда означает, что работа не выполнена. При повторной сдаче текущее состояние «проверяется» важнее прежнего незачёта.</p><p>Дневник и отчёт по практике учтены как одна работа. Остальные зачёты и экзамены вынесены в отдельную вкладку. В разделе «Дисциплины» они считаются вместе с работами.</p><p><strong>Как обновить</strong><br>Кнопка «Обновить из ТУСУРа» проверяет список семестров в личном кабинете. Новые семестры добавляются автоматически. Раздел «Перезачёты» соответствует вкладке «П» и учитывается отдельно от общего прогресса. Цифра после точки в названии различает одноимённые карточки. Для ручной отметки откройте строку, выберите статус и нажмите «Сохранить». Когда изменится официальная оценка или статус, отметка будет снята. Изменения видны только в этом браузере. На другом устройстве откройте сохранённый файл плана. Для переноса своих отметок и перезачётов скачайте копию JSON и откройте её в расширении.</p>'+(rows.length?'<button id="export" class="secondary">'+icon('download')+'Скачать сводку CSV</button><button id="backup" class="secondary">Сохранить копию JSON</button><button id="change" class="secondary">Открыть другой план</button><button id="forget" class="secondary">Убрать данные из браузера</button>':'')+'</div>')
}
function download(){
 const cells=[['Семестр','Дисциплина','Задание','Группа','Статус','В плане','Дата оценки','Результат','Вариант'],...statuses(rows,edits).map(a=>[a.sem===-1?'Перезачёты':a.sem,a.subject,a.name,labels[+a.isFinal],states[a.state],states[a.status],a.date,a.result,a.variant])];
 const url=URL.createObjectURL(new Blob(['\ufeff'+cells.map(r=>r.map(x=>'"'+String(x??'').replace(/^\s*[=+@-]/,m=>String.fromCharCode(39)+m).replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='Учебный_план.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.id==='close')return $('modal').close();
 if(b.id==='guide'||b.id==='how')return guide();
 if(b.id==='export')return download();
 if(b.id==='change'){$('modal').close();return $('import').click()}
 if(b.id==='backup'){
 const url=URL.createObjectURL(new Blob([portable()],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='Учебный_план.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);return
 }
 if(b.id==='forget'){if(confirm('Очистить сводку и свои отметки в этом браузере? Исходный файл останется на компьютере.')){localStorage.removeItem(storage);put('auto-refresh','off');location.reload()}return}

 if(b.id==='up')return window.scrollTo(0,0);
 if(d.id)return detail(d.id);
 if(d.draft){draft=d.draft;all('.edit .segments button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.draft===draft));return}
 if(b.id==='save'){
   if(draft===selected.status)delete edits[selected.id];else edits[selected.id]={status:draft};
   b.disabled=true;try{await save()}catch{localOK=false} $('modal').close();render();toast(localOK?'Статус сохранён в этом браузере':'Не удалось сохранить после закрытия страницы');return
 }
 if(d.page){view=d.page;course='';finals=false;clearFilters()}
 else if(d.sem){sem=+d.sem;course='';clearFilters()}
 else if(d.tab){finals=!!+d.tab;clearFilters()}
 else if(d.status){filter=filter===d.status?'':d.status;search=$('query').value=''}
 else if(d.sort){dir=sort===d.sort?-dir:1;sort=d.sort}
 else if(d.course){course=d.course;clearFilters();window.scrollTo(0,0)}
 else if(b.id==='back'){course='';clearFilters()}
 else if(b.id==='clear'){clearFilters()}
 else return;
 render()
});
start();
