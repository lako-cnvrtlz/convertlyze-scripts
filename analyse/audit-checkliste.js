/* Checkliste: Abhaken, Zähler und Aufklappen
 * Einbindung: /content-hub/landingpage-audit-checkliste, nach dem HTML der Checkliste (defer).
 * toggle() und resetChecklist() müssen global bleiben, das HTML ruft sie per onclick auf.
 */
const KEY='cvz_checkliste_v2';
function all(){return Array.from(document.querySelectorAll('.item-cb'));}
function crit(){return Array.from(document.querySelectorAll('.tag-crit')).map(t=>t.closest('.item').querySelector('.item-cb'));}
function high(){return Array.from(document.querySelectorAll('.tag-high')).map(t=>t.closest('.item').querySelector('.item-cb'));}
function updateUI(){
const boxes=all();
const done=boxes.filter(c=>c.checked).length;
const critOpen=crit().filter(c=>!c.checked).length;
const highOpen=high().filter(c=>!c.checked).length;
document.getElementById('cnt-done').textContent=done;
document.getElementById('cnt-total').textContent=boxes.length;
document.getElementById('cnt-crit').textContent=critOpen;
document.getElementById('cnt-high').textContent=highOpen;
const bar=document.querySelector('.cvck .progress');
if(bar){
bar.querySelector('strong').textContent=done+' von '+boxes.length;
bar.querySelector('.progress-crit').textContent=critOpen+' Critical offen';
bar.querySelector('.progress-fill').style.width=(boxes.length?done/boxes.length*100:0)+'%';
}
}
function save(){
const s={};
all().forEach((c,i)=>s[i]=c.checked);
try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}
}
function restore(){
try{
const raw=localStorage.getItem(KEY);if(!raw)return;
const s=JSON.parse(raw);
all().forEach((c,i)=>{if(s[i]){c.checked=true;c.closest('.item').classList.add('is-done');}});
}catch(e){}
}
function toggle(hdr){hdr.setAttribute('aria-expanded',hdr.closest('.category').classList.toggle('open'));}
function resetChecklist(){
if(!confirm('Fortschritt zurücksetzen?'))return;
try{localStorage.removeItem(KEY);}catch(e){}
all().forEach(c=>{c.checked=false;c.closest('.item').classList.remove('is-done');});
updateUI();
}
document.addEventListener('change',e=>{
if(!e.target.classList.contains('item-cb'))return;
e.target.closest('.item').classList.toggle('is-done',e.target.checked);
save();updateUI();
});
function addProgress(){
const root=document.querySelector('.cvck');
if(!root||root.querySelector('.progress'))return;
root.insertAdjacentHTML('afterbegin','<div class="progress"><div class="progress-inner"><div class="progress-text"><span><strong></strong> erledigt</span><span class="progress-crit"></span></div><div class="progress-track" aria-hidden="true"><div class="progress-fill"></div></div></div></div>');
}
/* Steht die Navigation fest am oberen Rand, läuft der Stand darunter mit. */
function placeProgress(){
const nav=document.querySelector('.w-nav, header');
const pos=nav?getComputedStyle(nav).position:'';
const root=document.querySelector('.cvck');
if(root)root.style.setProperty('--cvck-top',(pos==='fixed'||pos==='sticky'?nav.offsetHeight:0)+'px');
}
function makeAccessible(){
document.querySelectorAll('.cvck .cat-header').forEach(h=>{
h.setAttribute('role','button');
h.setAttribute('tabindex','0');
h.setAttribute('aria-expanded',h.closest('.category').classList.contains('open'));
h.addEventListener('keydown',e=>{
if(e.key!=='Enter'&&e.key!==' ')return;
e.preventDefault();toggle(h);
});
});
document.querySelectorAll('.cvck .item').forEach((item,i)=>{
const box=item.querySelector('.item-cb');
const label=item.querySelector('.item-label');
label.id='cvck-label-'+i;
box.setAttribute('aria-labelledby',label.id);
});
}
document.addEventListener('click',e=>{
const item=e.target.closest('.cvck .item');
if(!item||e.target.closest('input,a,button'))return;
if(String(window.getSelection()))return;
item.querySelector('.item-cb').click();
});
function init(){addProgress();placeProgress();makeAccessible();restore();updateUI();}
window.addEventListener('resize',placeProgress);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
