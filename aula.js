const q=document.querySelector('#q'),nav=document.querySelector('#groups'),list=document.querySelector('#list'),statusBox=document.querySelector('#status'),full=document.querySelector('#full'),retry=document.querySelector('#retry');
const palette=[['#ffe48c','#f5b542'],['#bce2ff','#6bbafa'],['#ffd4db','#fb8da0'],['#c8efc4','#71cc89'],['#e5d7ff','#ae91f2'],['#bcece4','#5ccab4'],['#ffddbd','#f99567']];
const sequence=['SG3 葡語','SG1 / M1 葡語','SC1 葡語','SC2R 寫作','小學與遊戲','其他課堂','教師培訓'];
const shapes={
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15',
 sign:'M12 21V3 M5 5h12l3 3-3 3H5z M17 13H6l-3 3 3 3h11z',
 book:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1z M12 5v15',
 sound:'M3 10h4l5-5v14l-5-5H3z M16 9q3 3 0 6 M19 6q6 6 0 12',
 game:'M7 7h10q3 0 4 8t-5 2l-2-2h-4l-2 2q-6 6-5-2t4-8z M7 10v4 M5 12h4 M15 11h.2 M18 13h.2',
 pen:'M4 16 16 4l4 4L8 20l-5 1z M14 6l4 4',
 flag:'M5 21V3 M5 4q4-3 8 0t7 0v9q-4 3-8 0t-7 0'
};
function el(tag,cls,txt){const s=document.createElement(tag);if(cls)s.className=cls;if(txt)s.textContent=txt;return s}
function tone(node,idx){const [bg,spot]=palette[(idx+palette.length)%palette.length];node.style.setProperty('--tint',bg);node.style.setProperty('--spot',spot)}
function normalize(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
const seed=AULA_SEED.filter(x=>!x.local||location.protocol==='file:');
let extra=AulaDiscovery.cached(),partial=false,loading=false;
function params(){return new URLSearchParams(location.hash.slice(1))}
function state(group,search,replace){const u=new URL(location.href),p=new URLSearchParams();if(group!=='全部')p.set('g',group);if(search)p.set('q',search);u.hash=p.toString();history[replace?'replaceState':'pushState'](null,'',u);render()}
function iconFor(item){
 const s=item.title+' '+item.desc;
 if(/地圖|指路|cidade/i.test(s))return 'map';if(/廣告|publicidade/i.test(s))return 'sign';
 if(/拔河|遊戲|bingo|bomb|tug|jog/i.test(s))return 'game';if(/聆聽|audi|音節/i.test(s))return 'sound';
 if(/寫作|ficha|練習/i.test(s))return 'pen';if(/升學|攻略/i.test(s))return 'flag';return 'book';
}
function card(x,idx){
 const a=el('a','card');a.href=x.url;tone(a,idx);
 const icon=el('span','icon');icon.setAttribute('aria-hidden','true');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-width','1.8');
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',shapes[iconFor(x)]);svg.append(path);icon.append(svg);
 const copy=el('span','copy');copy.append(el('b','',x.title));if(x.desc&&x.desc!==x.title)copy.append(el('small','',x.desc));
 const arrow=el('span','arrow','→');arrow.setAttribute('aria-hidden','true');a.append(icon,copy,arrow);return a;
}
function render(){
 const focus=document.activeElement,restore=focus?.closest('a.card')?.href,focusGroup=nav.contains(focus)?focus.textContent:null;
 const all=[...new Map([...seed,...extra].map(x=>[x.url,x])).values()];
 const groups=[...new Set([...sequence,...all.map(x=>x.group)])].filter(g=>all.some(x=>x.group===g));
 const s=params(),active=groups.includes(s.get('g'))?s.get('g'):'全部';q.value=s.get('q')||'';
 const words=normalize(q.value.trim()).split(/\s+/).filter(Boolean);
 const hits=all.filter(x=>(active==='全部'||active===x.group)&&words.every(w=>normalize([x.group,x.title,x.desc].join(' ')).includes(w)));
 nav.replaceChildren();
 for(const [i,g] of ['全部',...groups].entries()){const b=el('button','',g);b.type='button';tone(b,g==='全部'?6:sequence.indexOf(g));b.setAttribute('aria-pressed',String(g===active));b.onclick=()=>state(g,q.value,false);nav.append(b)}
 list.replaceChildren();statusBox.textContent=hits.length+' 項教材'+(partial?' · 部分目錄稍後更新':'');retry.hidden=!partial||loading;
 for(const g of groups){
  const entries=hits.filter(x=>x.group===g);if(!entries.length)continue;
  const section=el('section','group');const n=Math.max(sequence.indexOf(g),0);tone(section,n);section.append(el('h2','',g));
  const grid=el('div','grid');entries.filter(x=>!x.local).forEach((x,i)=>grid.append(card(x,n+i)));section.append(grid);
  const local=entries.filter(x=>x.local);if(local.length){const det=el('details','local');det.open=!!q.value||active===g||!grid.childElementCount;det.append(el('summary','','本機 HTML 教材（'+local.length+'）'));const lg=el('div','grid');local.forEach((x,i)=>lg.append(card(x,n+i)));det.append(lg);section.append(det)}
  list.append(section);
 }
 if(!hits.length)list.append(el('p','empty','找不到相符教材。請試試其他關鍵字。'));
 if(restore)[...list.querySelectorAll('a')].find(a=>a.href===restore)?.focus({preventScroll:true});
 if(focusGroup)[...nav.children].find(b=>b.textContent===focusGroup)?.focus({preventScroll:true});
}
async function refresh(force=false){if(loading)return;loading=true;retry.hidden=true;try{const result=await AulaDiscovery.sync(force);extra=result.items;partial=result.partial}catch{partial=true}finally{loading=false;render()}}
q.addEventListener('input',()=>state(params().get('g')||'全部',q.value,true));
addEventListener('hashchange',render);addEventListener('popstate',render);
full.hidden=!document.fullscreenEnabled;full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{statusBox.textContent='瀏覽器未能切換全螢幕。'}};
document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement?'退出全螢幕':'全螢幕';full.setAttribute('aria-label',full.textContent)});
retry.onclick=()=>refresh(true);
render();refresh();document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
