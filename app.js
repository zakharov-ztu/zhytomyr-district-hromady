const D=window.DATA,H=D.hromady,I=D.indicators,byId=Object.fromEntries(H.map(h=>[h.id,h]));
const $=(s,e=document)=>e.querySelector(s),main=$('#main'),tip=$('#tip');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const find=(name)=>I.findIndex(i=>i.name===name);
const PARTIAL='2026';
// Дані YouControl: подяка й посилання з'являються самі, щойно такі показники є в наборі.
const YC=I.filter(i=>/youcontrol|yc\.?\s?market/i.test(i.source+' '+i.urls.join(' ')));
const links=i=>i.urls.filter(u=>/^https?:\/\//.test(u)).map((u,n)=>` <a href="${esc(u)}" target="_blank" rel="noopener">посилання${i.urls.length>1?' '+(n+1):''}</a>`).join(',');
const ycThanks=()=>YC.length?`Дякуємо <a href="https://youcontrol.com.ua" target="_blank" rel="noopener">YouControl</a> та <a href="https://youcontrol.market" target="_blank" rel="noopener">YC.Market</a> за дані про бізнес.`:'';
const isBudget=i=>i.sector.startsWith('Бюджет');
const approx=i=>/особу|на мешканця|на 10 тис|відносно населення|Щільність населення|Населення/i.test(i.name+' '+i.unit);
const yearsOf=i=>Object.keys(i.values).sort();
const defYear=i=>{const y=yearsOf(i);return isBudget(i)&&y.includes('2025')?'2025':y[y.length-1]};
const yLabel=(i,y)=>isBudget(i)&&y===PARTIAL?y+' (січ–жовт)':y;
const nf=(v,d=0)=>v.toLocaleString('uk-UA',{maximumFractionDigits:d});
function fmt(v,u){ if(v==null)return 'немає даних'; const a=Math.abs(v);
  if(u==='грн'){return a>=1e9?nf(v/1e9,2)+' млрд грн':a>=1e6?nf(v/1e6,1)+' млн грн':nf(v)+' грн'}
  return nf(v,a<1?3:a<100?1:0)+' '+u.replace('од.','').trim(); }
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const val=(i,y,id)=>i.values[y]?.[id]??null;
const rank=(i,y,id)=>{const m=i.values[y]||{};if(m[id]==null)return null;const a=Object.values(m);return [a.filter(x=>x>m[id]).length+1,a.length]};
const srcLine=(i,y)=>`<div class="src">Джерело: ${esc(i.source)}${links(i)}. Рік: ${yLabel(i,y)}.${approx(i)?' Орієнтовно: оцінка населення без дати, ВПО та виїзд не враховані.':''}</div>`;

const S={tab:'map',ind:Math.max(0,find('Власні доходи на мешканця')),year:null,h:H.find(h=>h.name==='Житомирська').id,
  cmp:['Житомирська','Коростишівська','Радомишльська'].map(n=>H.find(h=>h.name===n)?.id).filter(Boolean),bud:'all'};

const opt=(v,t,sel)=>`<option value="${v}"${v==sel?' selected':''}>${esc(t)}</option>`;
const indSelect=(sel)=>{const secs=[...new Set(I.map(i=>i.sector))];return secs.map(s=>`<optgroup label="${esc(s)}">${I.map((i,k)=>i.sector===s?opt(k,i.name,sel):'').join('')}</optgroup>`).join('')};
const hSelect=sel=>[...H].sort((a,b)=>a.name.localeCompare(b.name,'uk')).map(h=>opt(h.id,h.name+' '+h.type,sel)).join('');

function mapSvg(i,y){
  const polys=f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  const pts=D.geo.features.flatMap(f=>polys(f).flat(2));
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const k=Math.cos((y0+y1)/2*Math.PI/180),sc=600/((x1-x0)*k),Hh=(y1-y0)*sc;
  const vals=Object.values(i.values[y]||{}).sort((a,b)=>a-b);
  const br=[...new Set([.2,.4,.6,.8].map(q=>vals[Math.floor(q*vals.length)]))].filter(b=>b>vals[0]);
  const cls=v=>v==null?null:br.filter(b=>v>=b).length;
  const steps=br.length===4?[1,2,3,4,5]:br.length===3?[1,2,4,5]:br.length===2?[1,3,5]:br.length===1?[2,4]:[3];
  const fill=v=>v==null?'var(--na)':`var(--q${steps[cls(v)]})`;
  const paths=D.geo.features.map(f=>{const id=f.properties.katottg;
    const d=polys(f).map(p=>p.map(r=>'M'+r.map(([x,y])=>`${((x-x0)*k*sc).toFixed(1)},${((y1-y)*sc).toFixed(1)}`).join('L')+'Z').join('')).join('');
    return `<path d="${d}" fill-rule="evenodd" fill="${fill(val(i,y,id))}" data-id="${id}" class="${id===S.h?'sel':''}" data-tip="${esc(byId[id].name)}: ${esc(fmt(val(i,y,id),i.unit))}"/>`}).join('');
  const edges=[vals[0],...br,vals[vals.length-1]];
  const legend=steps.map((s,n)=>`<span><i style="background:var(--q${s})"></i>${fmt(edges[n],i.unit)} – ${fmt(edges[n+1],i.unit)}</span>`).join('')+(vals.length<H.length?'<span><i style="background:var(--na)"></i>немає даних</span>':'');
  return `<svg class="map" viewBox="0 0 600 ${Hh.toFixed(0)}" role="img" aria-label="Карта громад: ${esc(i.name)}">${paths}</svg><div class="legend">${legend}</div>`;
}
const bar=(v,max)=>`<span><i class="bar" style="width:${max&&v!=null?Math.max(0,v)/max*100:0}%"></i></span>`;

function viewMap(){
  const i=I[S.ind],y=i.values[S.year]?S.year:defYear(i);
  const list=H.map(h=>({h,v:val(i,y,h.id)})).sort((a,b)=>(b.v??-Infinity)-(a.v??-Infinity));
  const max=Math.max(...list.map(r=>r.v||0));
  main.innerHTML=`<div class="filters"><label>Показник<select id="ind">${indSelect(S.ind)}</select></label>
   <label>Рік<select id="year">${yearsOf(i).map(v=>opt(v,yLabel(i,v),y)).join('')}</select></label></div>
   <div class="grid"><div class="card"><h2>${esc(i.name)}, ${esc(i.unit)}</h2>${srcLine(i,y)}${mapSvg(i,y)}<div class="src">Клік по громаді відкриває її профіль. Колір: п’ять груп за рівною кількістю громад.</div></div>
   <div class="card"><h2>Рейтинг</h2><div class="src">Від більшого до меншого; вище місце не означає «краще». Медіана: ${fmt(median(list.filter(r=>r.v!=null).map(r=>r.v)),i.unit)}</div>
   <div class="rows">${list.map((r,n)=>`<div class="row${r.h.id===S.h?' sel':''}" data-id="${r.h.id}"><em>${r.v==null?'–':n+1}</em><span>${esc(r.h.name)}</span>${bar(r.v,max)}<span>${fmt(r.v,i.unit)}</span></div>`).join('')}</div></div></div>`;
  $('#ind').onchange=e=>{S.ind=+e.target.value;S.year=null;render()};
  $('#year').onchange=e=>{S.year=e.target.value;render()};
}

// Лінійний графік по роках. Неповний 2026 не з’єднується лінією і позначений порожнім маркером.
function lineChart(i,series){
  const ys=yearsOf(i),full=ys.filter(y=>!(isBudget(i)&&y===PARTIAL));
  const all=series.flatMap(s=>ys.map(y=>s.get(y))).filter(v=>v!=null);
  if(!all.length)return '<p>немає даних</p>';
  const max=Math.max(...all,0)||1,min=Math.min(...all,0),W=520,Hh=230,L=84,R=14,T=10,B=26;
  const x=n=>L+(ys.length>1?n/(ys.length-1):.5)*(W-L-R),y=v=>T+(1-(v-min)/(max-min))*(Hh-T-B);
  let g=[0,.5,1].map(t=>{const v=min+t*(max-min);return `<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${fmt(v,i.unit).replace(/ (грн.*|%)$/,m=>m==='%'?'%':'')}</text>`}).join('');
  g+=ys.map((yr,n)=>`<text x="${x(n)}" y="${Hh-6}" text-anchor="middle">${yr}${full.includes(yr)?'':'*'}</text>`).join('');
  for(const s of series){
    const d=full.map(yr=>[ys.indexOf(yr),s.get(yr)]).filter(p=>p[1]!=null).map(([n,v],k)=>(k?'L':'M')+x(n)+','+y(v)).join('');
    g+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2"/>`;
    g+=ys.map((yr,n)=>{const v=s.get(yr);if(v==null)return '';const t=`data-tip="${esc(s.name)}, ${yLabel(i,yr)}: ${esc(fmt(v,i.unit))}"`;
      return `<circle cx="${x(n)}" cy="${y(v)}" r="4" fill="${full.includes(yr)?s.color:'var(--card)'}" stroke="${s.color}" stroke-width="2"/><circle cx="${x(n)}" cy="${y(v)}" r="11" fill="transparent" ${t}/>`}).join('');
  }
  const legend=series.length>1?`<div class="legend">${series.map(s=>`<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`:'';
  const table=`<details><summary>Таблиця</summary><div class="scroll"><table><tr><th></th>${ys.map(v=>`<th>${v}</th>`).join('')}</tr>${series.map(s=>`<tr><td>${esc(s.name)}</td>${ys.map(v=>`<td>${fmt(s.get(v),i.unit)}</td>`).join('')}</tr>`).join('')}</table></div></details>`;
  return `<svg viewBox="0 0 ${W} ${Hh}">${g}</svg>${legend}${isBudget(i)?'<div class="src">* 2026: лише січень–жовтень, не порівнюйте з повними роками.</div>':''}${table}`;
}
const hSeries=(i,id,color)=>({name:byId[id].name,color,get:y=>val(i,y,id)});
const medSeries=i=>({name:'Медіана району',color:'var(--muted)',get:y=>median(Object.values(i.values[y]||{}))});
const chartCard=(i,series,title)=>`<div class="card"><h2>${esc(title||i.name)}, ${esc(i.unit)}</h2>${srcLine(i,yearsOf(i).join(', '))}${lineChart(i,series)}</div>`;

// Сильні та слабкі сторони. Оцінюються лише показники, де напрям «краще» зрозумілий.
const get=n=>I[find(n)];
const pop=id=>val(get('Населення'),defYear(get('Населення')),id);
const area=id=>val(get('Площа'),defYear(get('Площа')),id);
function peers(id){
  const f=h=>[Math.log(pop(h.id)),Math.log(area(h.id))];
  const sd=[0,1].map(k=>{const a=H.map(h=>f(h)[k]),m=a.reduce((x,y)=>x+y)/a.length;return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length)});
  const me=f(byId[id]);
  return H.filter(h=>h.id!==id).map(h=>({h,d:Math.hypot(...f(h).map((v,k)=>(v-me[k])/sd[k]))+(h.type===byId[id].type?0:.5)})).sort((a,b)=>a.d-b.d).slice(0,5).map(x=>x.h);
}
const at=(name,y)=>id=>get(name)?val(get(name),y,id):null;
const METRICS=[
 {n:'Власні доходи на мешканця',a:'Фінанси',d:1,u:'грн',y:'2025',f:at('Власні доходи на мешканця','2025'),approx:1},
 {n:'ПДФО на мешканця',a:'Фінанси',d:1,u:'грн',y:'2025',f:at('ПДФО на мешканця','2025'),approx:1},
 {n:'Приріст власних доходів 2021–2025 (номінальний)',a:'Фінанси',d:1,u:'%',y:'2021–2025',f:id=>{const g=get('Власні доходи (без трансфертів)'),a=val(g,'2021',id),b=val(g,'2025',id);return a>0&&b!=null?(b/a-1)*100:null}},
 {n:'Частка трансфертів у доходах',a:'Фінанси',d:-1,u:'%',y:'2025',f:at('Частка трансфертів у доходах','2025')},
 {n:'Рівень дотаційності',a:'Фінанси',d:-1,u:'%',y:'2025',f:at('Рівень дотаційності (базова дотація / доходи заг. фонду)','2025')},
 {n:'Частка капітальних видатків',a:'Видатки',d:1,u:'%',y:'2025',f:at('Частка капітальних видатків','2025')},
 {n:'Частка оплати праці у видатках',a:'Видатки',d:-1,u:'%',y:'2025',f:at('Частка оплати праці у видатках','2025')},
 {n:'Витрати на апарат / власні доходи загального фонду',a:'Видатки',d:-1,u:'%',y:'2025',f:at('Витрати на апарат управління / власні доходи заг. фонду','2025')},
 {n:'Компаній на 1000 мешканців',a:'Бізнес',d:1,u:'од.',y:'2025',f:at('Компаній на 1000 мешканців','2025'),approx:1},
 {n:'Працівників компаній на 1000 мешканців',a:'Бізнес',d:1,u:'осіб',y:'2025',f:id=>{const e=at('Працівники компаній','2025')(id);return e==null?null:e/pop(id)*1000},approx:1},
 {n:'Частка прибуткових компаній',a:'Бізнес',d:1,u:'%',y:'2025',f:at('Частка прибуткових компаній','2025')},
];
function assess(id){
  const ps=peers(id);
  const rows=METRICS.map(m=>{const v=m.f(id),pv=ps.map(p=>m.f(p.id)).filter(x=>x!=null);if(v==null||pv.length<3)return null;
    const med=median(pv),dist=median(H.map(h=>m.f(h.id)).filter(x=>x!=null)),pct=m.u==='%';
    // поріг: 5 в.п. для відсотків (для приросту 15 в.п.), 15% відхилення для решти
    const gap=pct?v-med:med?(v-med)/Math.abs(med)*100:0,thr=pct?(m.y.includes('–')?15:5):15;
    const score=gap*m.d/thr;
    return {...m,v,med,dist,score,verdict:score>=1?1:score<=-1?-1:0,diff:`${gap>0?'+':'−'}${nf(Math.abs(gap),pct?1:0)}${pct?' в.п.':'%'}`}}).filter(Boolean);
  return {ps,rows};
}
function report(h){
  const {ps,rows}=assess(h.id);
  const good=rows.filter(r=>r.verdict>0).sort((a,b)=>b.score-a.score),bad=rows.filter(r=>r.verdict<0).sort((a,b)=>a.score-b.score);
  const item=r=>`<li><b>${r.approx?'≈ ':''}${esc(r.n)}:</b> ${fmt(r.v,r.u)} проти ${fmt(r.med,r.u)} у подібних (${r.diff})</li>`;
  const list=(a,empty)=>a.length?`<ul>${a.map(item).join('')}</ul>`:`<p>${empty}</p>`;
  const names=a=>a.slice(0,2).map(r=>r.n.charAt(0).toLowerCase()+r.n.slice(1)).join('; ');
  const summary=`Із ${rows.length} оцінених показників кращі за подібні громади ${good.length}, гірші ${bad.length}, на їхньому рівні ${rows.length-good.length-bad.length}.`
    +(good.length?` Найпомітніші переваги: ${names(good)}.`:'')+(bad.length?` Найбільше відставання: ${names(bad)}.`:'');
  return `<div class="card report"><div class="head"><h2>Сильні та слабкі сторони</h2><button id="print">Друк / зберегти PDF</button></div>
   <p>${esc(summary)}</p>
   <div class="src">Подібні громади (за населенням, площею й типом): ${ps.map(p=>`<a href="#profile" data-id="${p.id}">${esc(p.name)}</a> (≈ ${nf(pop(p.id))} осіб)`).join(', ')}.${pop(h.id)>100000?' Увага: громада значно більша за всі інші в районі, тому порівняння умовне.':''}</div>
   <div class="grid"><div><h3>▲ Сильні сторони</h3>${list(good,'Помітних переваг не виявлено.')}</div><div><h3>▼ Слабкі сторони</h3>${list(bad,'Помітних відставань не виявлено.')}</div></div>
   <div class="scroll"><table><tr><th>Показник</th><th>Рік</th><th>Громада</th><th>Подібні</th><th>Район</th><th>Оцінка</th></tr>${rows.map(r=>`<tr><td>${r.approx?'≈ ':''}${esc(r.n)} <small>(${r.a}; краще ${r.d>0?'більше':'менше'})</small></td><td>${r.y}</td><td>${fmt(r.v,r.u)}</td><td>${fmt(r.med,r.u)}</td><td>${fmt(r.dist,r.u)}</td><td>${['▼ слабше','на рівні','▲ сильніше'][r.verdict+1]}</td></tr>`).join('')}</table></div>
   <div class="src">Як рахується: порівняння з медіаною 5 подібних громад. «Сильніше / слабше» означає відхилення від 5 в.п. для часток (15 в.п. для приросту) або від 15% для інших показників. Це орієнтир для обговорення, а не офіційна оцінка; причини відхилень потребують перевірки. ≈ означає, що оцінка населення без дати. Джерела: OpenBudget API; YC.Market (YouControl), лише юрособи зі звітністю за 2025 р. за юридичною адресою; населення з порталу «Децентралізація».</div></div>`;
}
function viewProfile(){
  const h=byId[S.h];
  const key=['Населення','Площа','Власні доходи на мешканця','Видатки на мешканця','Частка трансфертів у доходах','Частка капітальних видатків','Декларації відносно населення','Діючі заклади загальної середньої освіти'];
  const tiles=key.map(n=>I[find(n)]).filter(Boolean).map(i=>{const y=defYear(i),r=rank(i,y,h.id);
    return `<div class="tile"><span>${esc(i.name)}, ${y}</span><b>${approx(i)&&val(i,y,h.id)!=null?'≈ ':''}${fmt(val(i,y,h.id),i.unit)}</b><small>${r?`${r[0]} з ${r[1]} за величиною`:''}</small></div>`}).join('');
  const dyn=['Власні доходи на мешканця','Видатки на мешканця'].map(n=>I[find(n)]).filter(Boolean).map(i=>chartCard(i,[hSeries(i,h.id,'var(--s1)'),medSeries(i)])).join('');
  const secs=[...new Set(I.map(i=>i.sector))].map(s=>`<div class="card"><details${s.startsWith('Бюджет')?'':' open'}><summary><b>${esc(s)}</b></summary><div class="scroll"><table><tr><th>Показник</th><th>Громада</th><th>Медіана району</th><th>Місце</th><th>Рік</th></tr>${
    I.filter(i=>i.sector===s).map(i=>{const y=defYear(i),r=rank(i,y,h.id);return `<tr><td title="${esc(i.source)}">${approx(i)?'≈ ':''}${esc(i.name)}</td><td>${fmt(val(i,y,h.id),i.unit)}</td><td>${fmt(median(Object.values(i.values[y])),i.unit)}</td><td>${r?r.join(' / '):'–'}</td><td>${y}</td></tr>`}).join('')
  }</table></div><div class="src">Джерело: ${[...new Set(I.filter(i=>i.sector===s).map(i=>esc(i.source)+links(i)))].join('; ')}</div></details></div>`).join('');
  main.innerHTML=`<div class="filters"><label>Громада<select id="h">${hSelect(S.h)}</select></label></div>
   <p>${esc(h.name)} ${esc(h.type)} громада, центр: ${esc(h.center)}. <a href="${esc(h.url)}" target="_blank" rel="noopener">Паспорт на «Децентралізації»</a></p>
   <div class="tiles">${tiles}</div>${report(h)}<div class="grid">${dyn}</div><div class="noprint"><div class="grid">${secs}</div></div>
   <div class="card noprint"><details><summary><b>Діючі школи (${h.schools.length})</b></summary><div class="scroll"><table><tr><th>Заклад</th><th>Тип</th><th>Населений пункт</th></tr>${h.schools.map(s=>`<tr>${s.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div><div class="src">Джерело: ЄДЕБО, 2026</div></details></div>`;
  $('#print').onclick=()=>print();
  $('#h').onchange=e=>{S.h=e.target.value;render()};
}

function viewCompare(){
  const colors=['var(--s1)','var(--s2)','var(--s3)'],i=I[S.ind],ids=S.cmp;
  const rows=I.map(m=>{const y=defYear(m);return `<tr><td>${approx(m)?'≈ ':''}${esc(m.name)} <small style="color:var(--muted)">${y}</small></td>${ids.map(id=>`<td>${fmt(val(m,y,id),m.unit)}</td>`).join('')}</tr>`}).join('');
  main.innerHTML=`<div class="filters">${[0,1,2].map(n=>`<label>Громада ${n+1}<select data-c="${n}">${hSelect(ids[n])}</select></label>`).join('')}<label>Показник для графіка<select id="ind">${indSelect(S.ind)}</select></label></div>
   ${chartCard(i,[...ids.map((id,n)=>hSeries(i,id,colors[n])),medSeries(i)])}
   <div class="card"><h2>Усі показники</h2><div class="src">Останній повний рік. Джерела вказані на вкладці «Про дані».</div><div class="scroll"><table><tr><th>Показник</th>${ids.map(id=>`<th>${esc(byId[id].name)}</th>`).join('')}</tr>${rows}</table></div></div>`;
  main.querySelectorAll('[data-c]').forEach(s=>s.onchange=()=>{S.cmp[+s.dataset.c]=s.value;render()});
  $('#ind').onchange=e=>{S.ind=+e.target.value;render()};
}

function viewBudget(){
  const one=S.bud!=='all';
  const agg=i=>({name:one?byId[S.bud].name:'Усі 31 громада разом',color:'var(--s1)',get:y=>one?val(i,y,S.bud):i.values[y]?Object.values(i.values[y]).reduce((a,b)=>a+b,0):null});
  const y=S.year&&I[find('Видатки всього')].values[S.year]?S.year:'2025';
  const sec=I.filter(i=>i.sector==='Бюджет: видатки за секторами').map(i=>({i,v:agg(i).get(y)})).sort((a,b)=>b.v-a.v);
  const max=Math.max(...sec.map(s=>s.v)),total=sec.reduce((a,s)=>a+s.v,0);
  const charts=['Доходи всього','Власні доходи (без трансфертів)','Міжбюджетні та інші трансферти','ПДФО','Єдиний податок','Плата за землю','Видатки всього','Капітальні видатки'].map(n=>I[find(n)]).filter(Boolean).map(i=>chartCard(i,[agg(i)])).join('');
  main.innerHTML=`<div class="filters"><label>Бюджет<select id="b">${opt('all','Район (сума громад)',S.bud)}${hSelect(S.bud)}</select></label><label>Рік для секторів<select id="year">${yearsOf(I[find('Видатки всього')]).map(v=>opt(v,v===PARTIAL?v+' (січ–жовт)':v,y)).join('')}</select></label></div>
   <div class="card"><h2>Видатки за секторами, ${y===PARTIAL?y+' (січ–жовт)':y}</h2><div class="src">Джерело: ${esc(sec[0].i.source)}. Суми номінальні, без урахування інфляції.</div>${sec.map(s=>`<div class="row sec" data-tip="${esc(s.i.name)}: ${nf(s.v/total*100,1)}% видатків"><span>${esc(s.i.name)}</span>${bar(s.v,max)}<span>${fmt(s.v,'грн')}</span></div>`).join('')}</div>
   <div class="grid">${charts}</div>`;
  $('#b').onchange=e=>{S.bud=e.target.value;render()};
  $('#year').onchange=e=>{S.year=e.target.value;render()};
}

function viewAbout(){
  main.innerHTML=`<div class="card"><h2>Як читати</h2><ul>
  <li>Показники на мешканця (≈) орієнтовні: населення взяте з порталу «Децентралізація» без дати обліку, однакове для всіх років; ВПО, виїзд і мобілізація не враховані.</li>
  <li>2026 рік у бюджеті неповний (січень–жовтень).</li>
  <li>Рівень дотаційності = базова дотація / доходи загального фонду з трансфертами. Це не офіційний показник міністерств.</li>
  <li>НСЗУ рахує за місцем надавача, а не проживання. Для Старосілецької громади декларацій у наборі немає; для Андрушківської вони становлять лише 0,5% населення.</li>
  <li>OpenStreetMap наповнюють волонтери, кількість об’єктів може бути заниженою.</li>
  <li>Підприємництво (Держстат): ФОП і юрособи з Реєстру респондентів станом на 01.01.2026, за місцем реєстрації суб'єкта, довідково, у бали індексу не входить. Частина суб'єктів обліковується на рівні району, тож сума по громадах менша за районну.</li>
  <li>Бізнес (YC.Market): лише юрособи зі звітністю за 2025 р., без ФОП, за юридичною адресою, а не місцем роботи. Минулі роки показують ті самі компанії, тобто без закритих. Суми по менш ніж трьох компаніях приховані.</li>
  <li>Поки немає даних про землю, соцсферу, злочинність і ДТП.</li></ul></div>
  <div class="card"><h2>Каталог показників</h2><div class="scroll"><table><tr><th>Показник</th><th>Сфера</th><th>Одиниця</th><th>Роки</th><th>Джерело</th></tr>${I.map(i=>`<tr><td>${esc(i.name)}</td><td>${esc(i.sector)}</td><td>${esc(i.unit)}</td><td>${yearsOf(i).join(', ')}</td><td>${esc(i.source)}${links(i)}</td></tr>`).join('')}</table></div></div>${YC.length?`<div class="card"><h2>Подяки</h2><p>${ycThanks()}</p><ul>${YC.map(i=>`<li>${esc(i.name)}: ${esc(i.source)}${links(i)}</li>`).join('')}</ul></div>`:''}`;
}

const IX=D.index;
const XU=['грн','грн','грн','грн','%','%','%','%','грн','%'];
const xName=n=>IX.names[n].replace(/^X\d+ /,'').replace(/, %$/,'');
function viewIndex(){
  const h=byId[S.h],d=IX.h[S.h],all=[...H].sort((a,b)=>a.name.localeCompare(b.name,'uk'));
  const meter=(t,v)=>`<div class="row sec"><span>${t}</span>${bar(v,100)}<span>${v} зі 100</span></div>`;
  main.innerHTML=`<div class="card"><h2>Пробний індекс спроможності</h2><p>Це профіль із трьох складових, а не рейтинг. Загального місця тут немає: за різних припущень місце типової громади змінюється приблизно на 10 позицій із 31. Індекс є пробним і неофіційним.</p></div>
  <div class="filters"><label>Громада<select id="h">${hSelect(S.h)}</select></label></div>
  <div class="grid"><div class="card"><h2>${esc(h.name)}: профіль</h2><div class="src">0–100 показує позицію серед 31 громади району, а не абсолютну спроможність.</div>
   ${meter('Людський потенціал',d.hp)}${meter('Гуманітарно-економічний',d.he)}${meter('Фінансова спроможність',d.fin)}<div class="src">Інституційна спроможність не оцінена: бракує даних.</div>
   <p>Фінансовий рівень за балами: <b>${d.level}</b> (${d.score} з можливих від −10 до 20).<br>Тип бюджету: <b>${d.kind}</b> (ПДФО ${nf(d.pit,1)}%, земля та єдиний податок ${nf(d.rent,1)}% власних доходів загального фонду). Не оцінюється як плюс чи мінус.<br>Податкоспроможність за дотаціями 2025 р.: <b>${d.tax}</b>.</p></div>
  <div class="card"><h2>З чого складається фінансовий бал</h2><div class="src">Бюджет 2025, OpenBudget. ≈ на жителя: оцінка населення без дати.</div><div class="scroll"><table><tr><th>Показник</th><th>Значення</th><th>Краще</th><th>Квартилі району</th><th>Бали</th></tr>${d.x.slice(0,10).map((v,n)=>`<tr><td>X${n+1} ${XU[n]==='грн'?'≈ ':''}${esc(xName(n))}</td><td>${fmt(v,XU[n])}</td><td>${IX.dir[n]>0?'більше':'менше'}</td><td>${[...IX.cut[n]].sort((a,b)=>a-b).map(c=>nf(c,XU[n]==='%'?1:0)).join(' / ')}</td><td>${d.points[n]>0?'+':''}${d.points[n]}</td></tr>`).join('')}</table></div></div></div>
  <div class="card"><h2>Усі громади (за абеткою)</h2><div class="scroll"><table><tr><th>Громада</th><th>Людський</th><th>Гуманітарно-економічний</th><th>Фінансовий</th><th>Фінансовий рівень (бали)</th><th>Тип бюджету</th></tr>${all.map(a=>{const x=IX.h[a.id];return `<tr><td><a href="#index" data-ix="${a.id}">${esc(a.name)}</a></td><td>${x.hp}</td><td>${x.he}</td><td>${x.fin}</td><td>${x.level} (${x.score})</td><td>${x.kind}</td></tr>`}).join('')}</table></div></div>
  <div class="card"><h2>Методика</h2>
  <h3>Основа</h3><ul><li>Каркас груп відповідає <a href="https://mininfra.gov.ua/news/minrozvytku-proponuie-onovyty-pidkhody-do-otsinky-spromozhnosti-terytorialnykh-hromad" target="_blank" rel="noopener">підходу Мінрозвитку</a> (4 групи, 24 критерії; ваги не опубліковані). Це не офіційна оцінка Мінрозвитку.</li>
  <li>Фінансові показники та бали: <a href="https://decentralization.gov.ua/uploads/attachment/document/1332/%D0%90%D0%BD%D0%B0%D0%BB%D1%96%D1%82%D0%B8%D1%87%D0%BD%D0%B5_%D0%B4%D0%BE%D1%81%D0%BB%D1%96%D0%B4%D0%B6%D0%B5%D0%BD%D0%BD%D1%8F_%D1%89%D0%BE%D0%B4%D0%BE_%D0%BE%D0%BD%D0%BE%D0%B2%D0%BB%D0%B5%D0%BD%D0%BE%D1%97_%D0%9C%D0%B5%D1%82%D0%BE%D0%B4%D0%B8%D0%BA%D0%B8_%D0%B7_%D0%B4%D0%BE%D0%B4%D0%B0%D1%82%D0%BA%D0%B0%D0%BC%D0%B8.pdf" target="_blank" rel="noopener">аналітичне дослідження ЦППР за підтримки U-LEAD, 2023</a> (за методом тесту К. Брауна).</li>
  <li>Побудова складених показників: <a href="https://www.oecd.org/en/publications/handbook-on-constructing-composite-indicators-methodology-and-user-guide_9789264043466-en.html" target="_blank" rel="noopener">OECD/JRC Handbook</a>.</li></ul>
  <h3>Фінансові бали</h3><ul><li>Кожен із X1–X10 ділиться на чверті серед 31 громади: найкраща +2, далі +1, 0, найгірша −1.</li>
  <li>Сума: 10 і більше високий, 5–9 оптимальний, 1–4 задовільний, від −4 до 0 низький, −5 і менше критичний. Рівні є відносними всередині району.</li>
  <li>Дослідження має 11 показників. X11 (частка місцевих податків) тут не оцінюється: висока частка може означати як фіскальну автономію, так і нестачу ПДФО. Тому показано тип бюджету.</li>
  <li>Напрями «краще більше / менше» відновлені з опублікованих результатів дослідження (збіг рівнів 83%).</li>
  <li>X2 і X7 наближені: немає поділу видатків за фондами, тому взято видатки без капітальних (для X7 також без реверсної дотації). Звірка з даними дослідження за 2021 р.: медіанна розбіжність за кожним показником до 4,1%.</li>
  <li>X5: базова дотація / (доходи загального фонду + дотація); для реверсної дотації значення від’ємне.</li></ul>
  <h3>Субіндекси 0–100</h3><ul><li>Кожен показник переводиться в шкалу від найгіршої (0) до найкращої (100) громади району; субіндекс є простим середнім.</li>
  <li>Людський потенціал: населення та щільність (логарифм), частка пацієнтів 0–17 років (більше краще) і 60+ (менше краще), НСЗУ 2026.</li>
  <li>Гуманітарно-економічний: компанії та працівники на 1000 жителів, дохід компаній на жителя (логарифм), єдиний податок на жителя, плата за землю на км² (2025; YC.Market, OpenBudget).</li>
  <li>Фінансовий: X1–X10.</li></ul>
  <h3>Тип бюджету</h3><p>«Трудова»: ПДФО переважає над платою за землю разом з єдиним податком. «Аграрно-рентна»: навпаки. «Змішана»: різниця менша за 10 в.п. ПДФО включає податок із зарплат бюджетників, а єдиний податок платять не лише аграрії.</p>
  <h3>Обмеження</h3><ul><li>Немає даних про ФОП, безробіття, ВПО, динаміку населення, адмінпослуги, прозорість і проєкти.</li>
  <li>Компанії враховані за юридичною адресою, лише зі звітністю за 2025 р.</li>
  <li>Населення без дати впливає на всі показники на жителя. Для Андрушківської дані НСЗУ не враховані.</li>
  <li>Між 2024 і 2025 роками фінансовий рівень змінився б у 14 громад, тож один рік не є сталою характеристикою.</li>
  <li>Саме значення індексу податкоспроможності (ст. 99 БКУ) не обчислюється; показано лише діапазон за фактом базової чи реверсної дотації.</li></ul></div>`;
  $('#h').onchange=e=>{S.h=e.target.value;render()};
  main.querySelectorAll('[data-ix]').forEach(a=>a.onclick=e=>{e.preventDefault();S.h=a.dataset.ix;render();scrollTo(0,0)});
}

const TABS={map:['Карта і рейтинг',viewMap],profile:['Профіль громади',viewProfile],compare:['Порівняння',viewCompare],index:['Індекс спроможності',viewIndex],budget:['Динаміка бюджетів',viewBudget],about:['Про дані',viewAbout]};
function render(){
  tip.hidden=true;
  $('#nav').innerHTML=Object.entries(TABS).map(([k,[t]])=>`<a href="#${k}" class="${k===S.tab?'on':''}">${t}</a>`).join('');
  TABS[S.tab][1]();
}
main.addEventListener('click',e=>{const el=e.target.closest('[data-id]');if(el){S.h=el.dataset.id;location.hash='profile';scrollTo(0,0)}});
document.addEventListener('mousemove',e=>{const el=e.target.closest?.('[data-tip]');tip.hidden=!el;if(el){tip.textContent=el.dataset.tip;tip.style.left=Math.min(e.clientX+12,innerWidth-270)+'px';tip.style.top=e.clientY+14+'px'}});
const route=()=>{const t=location.hash.slice(1);S.tab=TABS[t]?t:'map';render()};
addEventListener('hashchange',route);route();
if(YC.length)$('footer').insertAdjacentHTML('beforeend',' '+ycThanks());
