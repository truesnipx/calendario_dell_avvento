// Quattro livelli per ciascuna delle sei meccaniche. Giorno 1: riserva, non obbligatorio.
const sequences = [
  {q:'2 · 6 · 12 · 20 · ?',options:['26','28','30','32'],answer:'30',hint:'Le differenze sono 4, 6, 8…'},
  {q:'3 · 5 · 9 · 17 · ?',options:['25','31','33','35'],answer:'33',hint:'Ogni differenza raddoppia.'},
  {q:'1 · 4 · 10 · 22 · ?',options:['34','42','44','46'],answer:'46',hint:'Moltiplica per 2, poi aggiungi 2.'},
  {q:'2 · 3 · 5 · 9 · 17 · ?',options:['25','32','33','34'],answer:'33',hint:'Le differenze sono potenze di 2.'}
];
const codes = [
  {code:'246',q:'Tre cifre diverse. La prima è 2; la seconda è il doppio della prima; la terza è la somma delle prime due.',hint:'La seconda cifra è 4.'},
  {code:'735',q:'La cifra centrale è 3. La prima supera l’ultima di 2. La somma delle tre cifre è 15.',hint:'Prima e ultima sommano 12.'},
  {code:'482',q:'La seconda cifra è il doppio della prima. L’ultima è metà della prima. La somma è 14.',hint:'Prova una prima cifra pari.'},
  {code:'618',q:'La somma delle cifre è 15. La prima è 6 volte la seconda. La terza supera la prima di 2.',hint:'Se la seconda è x, la somma è 13x + 2.'}
];
const words = [
  {word:'BACIO',letters:'O I B A C',hint:'Un piccolo gesto che dice molto.'},
  {word:'SEGRETO',letters:'E T O S R G E',hint:'Qualcosa che resta tra noi.'},
  {word:'COMPLICITÀ',letters:'I C À O T L M I C P',hint:'Quando basta uno sguardo per capirsi.'},
  {word:'MERAVIGLIA',letters:'G A M I L E V A R I',hint:'Lo stupore davanti a qualcosa di bellissimo.'}
];
const riddles = [
  {q:'Hai due monete che insieme valgono 30 centesimi. Una non è da 10 centesimi. Quali sono?',options:['15 e 15','20 e 10','25 e 5','30 e 0'],answer:'20 e 10',hint:'Solo una delle due monete non è da 10.'},
  {q:'Tre amiche, Ada, Bea e Cleo, sono in fila. Ada non è prima, Cleo non è ultima, Bea è dietro Ada. Chi è al centro?',options:['Ada','Bea','Cleo','Non si può sapere'],answer:'Ada',hint:'Ada può essere solo seconda.'},
  {q:'Una scatola contiene solo calze nere e bianche. Al buio, quante ne devi prendere come minimo per essere certa di avere una coppia dello stesso colore?',options:['2','3','4','5'],answer:'3',hint:'Nel caso peggiore le prime due sono diverse.'},
  {q:'Una ninfea raddoppia la superficie coperta ogni giorno. Se copre tutto il lago il giorno 30, quando ne copre esattamente un quarto?',options:['Giorno 15','Giorno 28','Giorno 29','Giorno 27'],answer:'Giorno 28',hint:'Torna indietro di due raddoppi.'}
];
export const GAME_TYPES = ['memory','sequence','code','word','visual','riddle'];
export function challengeFor(day) {
  if (!Number.isInteger(day) || day < 1 || day > 24) throw new RangeError('Giorno non valido');
  const type = GAME_TYPES[(day-1)%6], level = Math.floor((day-1)/6)+1;
  const data = ({sequence:sequences,code:codes,word:words,riddle:riddles}[type] || [null,null,null,null])[level-1];
  return {type,level,data};
}
const names = {memory:'Intesa perfetta',sequence:'Il filo invisibile',code:'Il codice segreto',word:'Parole nascoste',visual:'Un attimo da ricordare',riddle:'Questione di logica'};
const norm = v => v.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,'');
const shuffled = values => { const a=[...values]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a; };
export function mountGame(root, day, onWin) {
  const {type,level,data}=challengeFor(day);
  let alive=true, won=false, errors=0, timers=new Set();
  root.replaceChildren();
  const el=(tag,cls,text,parent=root)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;parent.append(n);return n;};
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(alive&&!won)fn();},ms);timers.add(t);return t;};
  const button=(label,fn,parent,cls='game-option')=>{const b=el('button',cls,label,parent);b.type='button';b.addEventListener('click',()=>{if(alive&&!won)fn(b);});return b;};
  el('div','game-level',`SFIDA DEL GIORNO · LIVELLO ${level}/4`);
  el('h3','game-name',names[type]);
  const question=el('p','game-question','');
  const area=el('div','game-area');
  const feedback=el('p','game-feedback','');feedback.setAttribute('role','status');
  const hint=el('p','game-hint','');hint.hidden=true;
  let hintText=data?.hint||'';
  function fail(message='Non ancora. Riprova!'){
    errors++;feedback.textContent=message;feedback.className='game-feedback game-error';
    area.classList.remove('game-shake');void area.offsetWidth;area.classList.add('game-shake');
    if(errors>=3){hint.hidden=false;hint.textContent='Suggerimento: '+hintText;}
  }
  function win(){if(!alive||won)return;won=true;timers.forEach(clearTimeout);timers.clear();if(navigator.vibrate)try{navigator.vibrate(45);}catch{}onWin();}
  if(type==='sequence'||type==='riddle'){
    question.textContent=type==='sequence'?'Quale numero completa la sequenza?':'Risolvi l’enigma.';
    el('div','game-prompt',data.q,area);
    const opts=el('div','game-options',undefined,area);
    for(const option of data.options)button(option,()=>option===data.answer?win():fail(),opts);
  } else if(type==='code'||type==='word'){
    question.textContent=type==='code'?'Trova la combinazione di tre cifre.':'Riordina le lettere e trova la parola.';
    el('div','game-prompt',type==='code'?data.q:data.letters,area);
    const form=el('form','game-form',undefined,area);
    const input=el('input','game-input',undefined,form);input.required=true;input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-label',type==='code'?'Codice di tre cifre':'Parola ricostruita');
    input.placeholder=type==='code'?'000':'Scrivi la parola';input.maxLength=type==='code'?3:20;
    if(type==='code'){input.inputMode='numeric';input.pattern='[0-9]{3}';}
    const submit=el('button','btn-gold','Verifica',form);submit.type='submit';
    form.addEventListener('submit',e=>{e.preventDefault();if(!alive||won)return;
      if(type==='word'){if(norm(input.value)===norm(data.word))win();else fail();return;}
      const attempt=input.value.trim();if(!/^\d{3}$/.test(attempt))return;
      if(attempt===data.code){win();return;}
      const correct=[...attempt].filter((v,i)=>v===data.code[i]).length;
      const present=[...new Set(attempt)].reduce((sum,v)=>sum+Math.min([...attempt].filter(x=>x===v).length,[...data.code].filter(x=>x===v).length),0);
      fail(`${correct} in posizione esatta · ${present-correct} giuste ma fuori posto.`);
    });
  } else if(type==='memory'){
    const symbols=['♡','✦','☾','♢','❀','♧'].slice(0,level+2);
    const cards=shuffled([...symbols,...symbols]);let first=null, busy=false, pairs=0;
    question.textContent='Scopri tutte le coppie. Ricorda dove si nascondono.';
    hintText='Gira una carta già vista quando riconosci il suo simbolo.';
    const board=el('div','memory-board',undefined,area);
    const count=el('p','game-count',`0 / ${symbols.length} coppie`,area);
    cards.forEach((value,i)=>button('✧',b=>{
      if(busy||b===first||b.disabled)return;
      b.textContent=value;b.classList.add('flipped');b.setAttribute('aria-label',`Carta ${i+1}: ${value}`);
      if(!first){first=b;return;}
      const a=first;first=null;
      if(a.textContent===value){a.disabled=b.disabled=true;a.classList.add('matched');b.classList.add('matched');pairs++;count.textContent=`${pairs} / ${symbols.length} coppie`;if(pairs===symbols.length)win();}
      else{busy=true;fail('Coppia diversa. Memorizza le posizioni.');later(()=>{[a,b].forEach(c=>{c.textContent='✧';c.classList.remove('flipped');c.setAttribute('aria-label',`Carta ${Array.from(board.children).indexOf(c)+1}, coperta`);});busy=false;},650);}
    },board,'memory-card').setAttribute('aria-label',`Carta ${i+1}, coperta`));
  } else if(type==='visual'){
    const length=level+2;const sequence=Array.from({length},()=>Math.floor(Math.random()*9));let index=0,showing=false;
    question.textContent='Guarda la sequenza di luci, poi ripetila nello stesso ordine.';
    hintText='Riguarda la sequenza e memorizza le posizioni una alla volta.';
    const board=el('div','visual-board',undefined,area);const cells=[];
    for(let i=0;i<9;i++)cells.push(button(String(i+1),b=>{
      if(showing||!started)return;
      b.classList.add('lit');later(()=>{if(!showing)b.classList.remove('lit');},180);
      if(i!==sequence[index]){index=0;fail('Sequenza errata. Riparti dalla prima luce.');return;}
      index++;feedback.textContent=`${index} / ${length} corrette`;if(index===length)win();
    },board,'visual-cell'));
    let started=false;
    const replay=button('Mostra sequenza',()=>{
      if(showing)return;timers.forEach(clearTimeout);timers.clear();cells.forEach(b=>b.classList.remove('lit'));index=0;showing=true;replay.disabled=true;cells.forEach(b=>b.disabled=true);feedback.textContent='Osserva…';feedback.className='game-feedback';
      sequence.forEach((n,j)=>{later(()=>cells[n].classList.add('lit'),j*800+200);later(()=>cells[n].classList.remove('lit'),j*800+650);});
      later(()=>{showing=false;started=true;replay.disabled=false;replay.textContent='Rivedi sequenza';cells.forEach(b=>b.disabled=false);feedback.textContent='Ora tocca le caselle nell’ordine corretto.';},length*800+200);
    },area,'game-option game-replay');
    cells.forEach(b=>b.disabled=true);
  }
  return ()=>{alive=false;timers.forEach(clearTimeout);timers.clear();root.replaceChildren();};
}
