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
function toggle(hdr){hdr.closest('.category').classList.toggle('open');}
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
document.addEventListener('DOMContentLoaded',()=>{restore();updateUI();});
