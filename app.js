// Lessico di esempio (puoi poi caricare da words.json con fetch)
const LEMMAS = [
  { nom:"puella", gen:"puellae", g:"f", d:1 },
  { nom:"nauta", gen:"nautae", g:"m", d:1 },
  { nom:"amicus", gen:"amici", g:"m", d:2 },
  { nom:"templum", gen:"templi", g:"n", d:2 },
  { nom:"vir", gen:"viri", g:"m", d:2 },
  { nom:"rex", gen:"regis", g:"m", d:3 },
  { nom:"civis", gen:"civis", g:"m", d:3 },
  { nom:"mare", gen:"maris", g:"n", d:3 },
  { nom:"manus", gen:"manus", g:"f", d:4 },
  { nom:"cornu", gen:"cornus", g:"n", d:4 },
  { nom:"dies", gen:"diei", g:"m", d:5 },
  { nom:"res", gen:"rei", g:"f", d:5 },
];

const CASES = ["Nominativo","Genitivo","Dativo","Accusativo","Ablativo","Vocativo"];
const formsDiv = document.getElementById('forms');
const wordDiv  = document.getElementById('word');
const scoreEl  = document.getElementById('score');
const modeSel  = document.getElementById('mode');
const declSel  = document.getElementById('decl');
const declWrap = document.getElementById('decl-wrap');

let current = null;
let checked = false;
let score = JSON.parse(localStorage.getItem('score') || '{"c":0,"t":0}');
updateScore();

modeSel.addEventListener('change', ()=>{
  declWrap.style.display = modeSel.value === 'byDecl' ? 'inline-block' : 'none';
});

document.getElementById('btn-new').addEventListener('click', newWord);
document.getElementById('btn-check').addEventListener('click', check);
document.getElementById('btn-solve').addEventListener('click', showSolution);
document.getElementById('btn-reset').addEventListener('click', ()=>{
  score={c:0,t:0}; persistScore(); updateScore();
});

function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function norm(s){ return s.trim().toLowerCase().replace(/\s+/g,' ')
  .replace(/[āēīōūȳ]/g, m => ({'ā':'a','ē':'e','ī':'i','ō':'o','ū':'u','ȳ':'y'})[m]||m); }

function stemFromGen(gen, d){
  if(d===1) return gen.replace(/ae$/,'');
  if(d===2) return gen.replace(/i$/,'');
  if(d===3) return gen.replace(/is$/,'');
  if(d===4) return gen.replace(/us$/,'');
  return gen.replace(/ei$/,'');
}

function buildForms(n){
  const s = stemFromGen(n.gen, n.d);
  const iStem = n.d===3 && /is$/.test(n.gen) && /(is|es)$/.test(n.nom);
  const sg={}, pl={};
  if(n.d===1){
    sg.Nominativo=n.nom; sg.Genitivo=n.gen; sg.Dativo=s+'ae'; sg.Accusativo=s+'am'; sg.Ablativo=s+'a'; sg.Vocativo=s+'a';
    pl.Nominativo=s+'ae'; pl.Genitivo=s+'arum'; pl.Dativo=s+'is'; pl.Accusativo=s+'as'; pl.Ablativo=s+'is'; pl.Vocativo=s+'ae';
  } else if(n.d===2){
    const neut = n.g==='n';
    const voc = /ius$/.test(n.nom) ? n.nom.replace(/ius$/,'i') : /us$/.test(n.nom) ? n.nom.replace(/us$/,'e') : n.nom;
    sg.Nominativo=n.nom; sg.Genitivo=n.gen; sg.Dativo=s+'o'; sg.Accusativo=neut? s+'um': s+'um'; sg.Ablativo=s+'o'; sg.Vocativo=voc;
    pl.Nominativo=neut? s+'a': s+'i'; pl.Genitivo=s+'orum'; pl.Dativo=s+'is';
    pl.Accusativo=neut? s+'a': s+'os'; pl.Ablativo=s+'is'; pl.Vocativo=neut? s+'a': s+'i';
  } else if(n.d===3){
    const neut = n.g==='n';
    sg.Nominativo=n.nom; sg.Genitivo=n.gen; sg.Dativo=s+'i';
    sg.Accusativo=neut? n.nom: s+'em';
    sg.Ablativo=iStem? s+'i': s+'e'; sg.Vocativo=n.nom;
    pl.Nominativo=neut? s+'a': s+'es';
    pl.Genitivo=iStem? s+'ium': s+'um';
    pl.Dativo=s+'ibus'; pl.Accusativo=neut? s+'a': s+'es'; pl.Ablativo=s+'ibus'; pl.Vocativo=pl.Nominativo;
  } else if(n.d===4){
    const neut = n.g==='n';
    sg.Nominativo=n.nom; sg.Genitivo=n.gen; sg.Dativo=s+'ui';
    sg.Accusativo=neut? n.nom: s+'um'; sg.Ablativo=s+'u'; sg.Vocativo=n.nom;
    pl.Nominativo=neut? s+'ua': s+'us'; pl.Genitivo=s+'uum';
    pl.Dativo=s+'ibus'; pl.Accusativo=neut? s+'ua': s+'us'; pl.Ablativo=s+'ibus'; pl.Vocativo=pl.Nominativo;
  } else {
    sg.Nominativo=n.nom; sg.Genitivo=n.gen; sg.Dativo=s+'ei'; sg.Accusativo=s+'em'; sg.Ablativo=s+'e'; sg.Vocativo=n.nom;
    pl.Nominativo=s+'es'; pl.Genitivo=s+'erum'; pl.Dativo=s+'ebus'; pl.Accusativo=s+'es'; pl.Ablativo=s+'ebus'; pl.Vocativo=s+'es';
  }
  return {sg,pl};
}

function emptyInputs(){
  const o={}; ['sg','pl'].forEach(num=>{
    CASES.forEach(c=>{ (o[num]||(o[num]={}))[c]=''; });
  }); return o;
}

let inputs = emptyInputs();
renderInputs();

function renderInputs(){
  formsDiv.innerHTML = '';
  ['sg','pl'].forEach(num=>{
    const h = document.createElement('h3'); h.textContent = num==='sg'?'Singolare':'Plurale';
    formsDiv.appendChild(h);
    CASES.forEach(c=>{
      const row = document.createElement('div'); row.className='row';
      const lab = document.createElement('label'); lab.textContent=c;
      const inp = document.createElement('input'); inp.value = (inputs[num]||{})[c]||'';
      inp.oninput = (e)=>{ inputs[num][c]=e.target.value; if(checked) inp.className=''; };
      row.appendChild(lab); row.appendChild(inp); formsDiv.appendChild(row);
    });
  });
}

function newWord(){
  const pool = modeSel.value==='byDecl' ? LEMMAS.filter(l=> l.d===Number(declSel.value)) : LEMMAS;
  current = pick(pool);
  wordDiv.textContent = `Parola: ${current.nom} (gen. ${current.gen}, decl. ${current.d}, ${current.g}.)`;
  inputs = emptyInputs();
  checked=false;
  renderInputs();
}

function updateScore(){ scoreEl.textContent = `${score.c}/${score.t}`; }
function persistScore(){ localStorage.setItem('score', JSON.stringify(score)); }

function check(){
  if(!current){ return; }
  const sol = buildForms(current);
  let c=0, t=0;
  ['sg','pl'].forEach(num=>{
    CASES.forEach(k=>{
      t++;
      const user = norm(inputs[num][k]||'');
      const corr = norm(sol[num][k]);
      const idx = Array.from(formsDiv.querySelectorAll('input')).findIndex((_el, i)=>i===0);
      // colora il relativo input
    });
  });
  // Colora input e mostra soluzioni puntuali
  const allInputs = formsDiv.querySelectorAll('input');
  let i=0;
  ['sg','pl'].forEach(num=>{
    CASES.forEach(k=>{
      const inp = allInputs[i++];
      const user = norm(inputs[num][k]||'');
      const corr = norm(buildForms(current)[num][k]);
      if(user===corr){ c++; inp.classList.remove('ko'); inp.classList.add('ok'); }
      else { inp.classList.remove('ok'); inp.classList.add('ko'); inp.placeholder = buildForms(current)[num][k]; }
    });
  });
  checked=true;
  score.c += c; score.t += (12); persistScore(); updateScore();
}

function showSolution(){
  if(!current) return;
  const sol = buildForms(current);
  const allInputs = formsDiv.querySelectorAll('input');
  let i=0;
  ['sg','pl'].forEach(num=>{ CASES.forEach(k=>{
    const inp = allInputs[i++]; inp.value = sol[num][k]; inp.classList.add('ok');
  });});
  checked=true;
}
