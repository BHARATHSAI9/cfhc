// what's left of the old site script: the wod generator and the excuse buster.
// everything else moved into the astro components. these two move next.

// WOD GENERATOR
// workouts come from the config in wods.js (WODS.gym / WODS.home). the scaled and rx
// buttons just swap wod[level] on the same workout, so the two are always in sync.
let wodMode='gym', wodLevel='rx', wod=null;
const wodDisplay=document.getElementById('wodDisplay');
const wodMeta=document.getElementById('wodMeta');
const wodLevelBox=document.getElementById('wodLevel');
const genBtn=document.getElementById('genBtn');

function renderWOD(){
  wodDisplay.style.opacity=0;
  setTimeout(()=>{
    wodDisplay.innerHTML=`<span class="wod-name">${wod.emoji} ${wod.name}</span><span class="wod-format">${wod.format}</span><span class="wod-moves">${wod[wodLevel]}</span>`;
    wodDisplay.style.opacity=1;
  },180);
  wodMeta.innerHTML=`<span>${wodLevel==='rx'?'RX':'Scaled'}</span>${wod.type}`;
}

function generateWOD(){
  const list=WODS[wodMode];
  let next;
  do{next=list[Math.floor(Math.random()*list.length)];}while(list.length>1&&next===wod);
  wod=next;
  wodLevel='rx';
  setActive('.level-btn','level',wodLevel);
  renderWOD();
  wodLevelBox.style.display='inline-flex';
  genBtn.textContent='🎲 Another One';
}

// flip the 'hot' highlight to whichever button in the group is now selected
function setActive(selector,attr,value){
  document.querySelectorAll(selector).forEach(b=>b.classList.toggle('hot',b.dataset[attr]===value));
}

document.querySelectorAll('.mode-btn').forEach(b=>b.addEventListener('click',()=>{
  wodMode=b.dataset.mode;
  setActive('.mode-btn','mode',wodMode);
  generateWOD();
}));
document.querySelectorAll('.level-btn').forEach(b=>b.addEventListener('click',()=>{
  if(!wod)return;
  wodLevel=b.dataset.level;
  setActive('.level-btn','level',wodLevel);
  renderWOD();
}));
genBtn.addEventListener('click',generateWOD);

// EXCUSE BUSTER
// excuses live in the config in excuses.js (EXCUSES). data only, easy to add more.
function bustExcuse(){
  const [ex,reply]=EXCUSES[Math.floor(Math.random()*EXCUSES.length)];
  const et=document.getElementById('excuseText'),rt=document.getElementById('replyText');
  et.style.transition='opacity .18s';rt.style.transition='opacity .18s';
  et.style.opacity=0;rt.style.opacity=0;
  setTimeout(()=>{et.textContent=`"${ex}"`;rt.textContent=`→ ${reply}`;et.style.opacity=1;rt.style.opacity=1},200);
}
