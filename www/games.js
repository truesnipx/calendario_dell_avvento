// Quattro livelli per ciascuna delle sei meccaniche. Giorno 1: riserva, non obbligatorio.
const names = {memory:'Intesa perfetta',sequence:'Il filo invisibile',code:'Il codice segreto',word:'Parole nascoste',visual:'Un attimo da ricordare',riddle:'Questione di logica'};
export function mountGame(root, challenge, verify, onWin) {
  const {type,level,data}=challenge;
  let alive=true, won=false, submitting=false, errors=0, timers=new Set();
  root.replaceChildren();
  const el=(tag,cls,text,parent=root)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;parent.append(n);return n;};
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(alive&&!won)fn();},ms);timers.add(t);return t;};
  const button=(label,fn,parent,cls='game-option')=>{const b=el('button',cls,label,parent);b.type='button';b.addEventListener('click',()=>{if(alive&&!won&&!submitting)fn(b);});return b;};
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
    if(hintText && errors>=(type==='word'?1:data?.hint?2:3)){hint.hidden=false;hint.textContent='Suggerimento: '+hintText;}
  }
  async function submitAnswer(answer){
    if(!alive||won||submitting)return;submitting=true;feedback.textContent='Verifica in corso…';
    try {
      const result=await verify(answer);if(!alive)return;
      if(!result.ok){fail(result.message||'Non ancora. Riprova!');return;}
      won=true;timers.forEach(clearTimeout);timers.clear();if(navigator.vibrate)try{navigator.vibrate(45);}catch{}onWin(result);
    } catch(error) {if(alive){feedback.textContent=error.message==='Failed to fetch'?'Connessione non disponibile. Riprova la verifica.':(error.message||'Verifica non disponibile. Riprova.');area.querySelector('.game-retry')?.remove();const retry=button('Riprova verifica',()=>{retry.remove();submitAnswer(answer);},area,'game-option game-retry');}}
    finally{submitting=false;}
  }
  if(type==='sequence'||type==='riddle'){
    question.textContent=type==='sequence'?'Quale numero completa la sequenza?':'Risolvi l’enigma.';
    el('div','game-prompt',data.q,area);
    const options=[...data.options];
    // Evita che la posizione delle risposte fornisca un indizio involontario.
    for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]];}
    const numericSequence=type==='sequence'&&options.length>0&&options.every(v=>/^-?\d+(?:[.,]\d+)?$/.test(String(v).trim()));
    let opts;
    if(numericSequence){
      // Prima tenta la soluzione senza alternative; dopo un errore puoi consultarle.
      const form=el('form','game-form',undefined,area);
      const input=el('input','game-input',undefined,form);
      input.required=true;input.autocomplete='off';input.inputMode='decimal';input.maxLength=30;
      input.placeholder='Scrivi il numero';input.setAttribute('aria-label','Numero mancante');
      const check=el('button','btn-gold','Verifica',form);check.type='submit';
      const normalize=v=>{const t=String(v).trim().replace(',','.');return /^-?\d+(?:\.\d+)?$/.test(t)?Number(t):NaN;};
      form.addEventListener('submit',async e=>{
        e.preventDefault();if(!alive||won||submitting)return;
        const value=normalize(input.value);if(!Number.isFinite(value)){feedback.textContent='Inserisci un numero valido.';return;}
        const option=options.find(v=>normalize(v)===value);
        if(option===undefined)fail();else await submitAnswer(option);
        if(alive&&!won&&errors>0)opts.hidden=false;
      });
    }
    opts=el('div','game-options',undefined,area);
    opts.hidden=numericSequence;
    for(const option of options)button(option,()=>submitAnswer(option),opts);
  } else if(type==='code'||type==='word'){
    question.textContent=type==='code'?'Trova la combinazione di tre cifre.':'Riordina le lettere e trova la parola.';
    el('div','game-prompt',type==='code'?data.q:data.letters,area);
    const form=el('form','game-form',undefined,area);
    const input=el('input','game-input',undefined,form);input.required=true;input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-label',type==='code'?'Codice di tre cifre':'Parola ricostruita');
    input.placeholder=type==='code'?'000':'Scrivi la parola';input.maxLength=type==='code'?3:20;
    if(type==='code'){input.inputMode='numeric';input.pattern='[0-9]{3}';}
    const submit=el('button','btn-gold','Verifica',form);submit.type='submit';
    form.addEventListener('submit',e=>{e.preventDefault();if(!alive||won||submitting)return;
      if(type==='word'){submitAnswer(input.value);return;}
      const attempt=input.value.trim();if(/^\d{3}$/.test(attempt))submitAnswer(attempt);
    });
  } else if(type==='memory'){
    const cards=challenge.cards;const symbols=[...new Set(cards)];let first=null, busy=false, pairs=0;const matched=[];
    question.textContent='Scopri tutte le coppie. Ricorda dove si nascondono.';
    hintText='Gira una carta già vista quando riconosci il suo simbolo.';
    const board=el('div','memory-board',undefined,area);
    const count=el('p','game-count',`0 / ${symbols.length} coppie`,area);
    cards.forEach((value,i)=>button('✧',b=>{
      if(busy||b===first||b.disabled)return;
      b.textContent=value;b.classList.add('flipped');b.setAttribute('aria-label',`Carta ${i+1}: ${value}`);
      if(!first){first=b;return;}
      const a=first;first=null;
      if(a.textContent===value){a.disabled=b.disabled=true;a.classList.add('matched');b.classList.add('matched');pairs++;matched.push([Array.from(board.children).indexOf(a),i]);count.textContent=`${pairs} / ${symbols.length} coppie`;if(pairs===symbols.length)submitAnswer(matched);}
      else{busy=true;fail('Coppia diversa. Memorizza le posizioni.');later(()=>{[a,b].forEach(c=>{c.textContent='✧';c.classList.remove('flipped');c.setAttribute('aria-label',`Carta ${Array.from(board.children).indexOf(c)+1}, coperta`);});busy=false;},550);}
    },board,'memory-card').setAttribute('aria-label',`Carta ${i+1}, coperta`));
  } else if(type==='visual'){
    const sequence=challenge.sequence;const length=sequence.length;let index=0,showing=false;let taps=[];
    question.textContent='Guarda la sequenza di luci, poi ripetila nello stesso ordine.';
    hintText='Riguarda la sequenza e memorizza le posizioni una alla volta.';
    const board=el('div','visual-board',undefined,area);const cells=[];
    for(let i=0;i<9;i++)cells.push(button(String(i+1),b=>{
      if(showing||!started)return;
      b.classList.add('lit');later(()=>{if(!showing)b.classList.remove('lit');},180);
      if(i!==sequence[index]){index=0;taps=[];fail('Sequenza errata. Riparti dalla prima luce.');return;}
      taps.push(i);index++;feedback.textContent=`${index} / ${length} corrette`;if(index===length)submitAnswer(taps.slice());
    },board,'visual-cell'));
    let started=false;
    const replay=button('Mostra sequenza',()=>{
      if(showing)return;timers.forEach(clearTimeout);timers.clear();cells.forEach(b=>b.classList.remove('lit'));index=0;taps=[];showing=true;replay.disabled=true;cells.forEach(b=>b.disabled=true);feedback.textContent='Osserva…';feedback.className='game-feedback';
      const step=730,flash=390;
      sequence.forEach((n,j)=>{later(()=>cells[n].classList.add('lit'),j*step+200);later(()=>cells[n].classList.remove('lit'),j*step+200+flash);});
      later(()=>{showing=false;started=true;replay.disabled=false;replay.textContent='Rivedi sequenza';cells.forEach(b=>b.disabled=false);feedback.textContent='Ora tocca le caselle nell’ordine corretto.';},length*step+200);
    },area,'game-option game-replay');
    cells.forEach(b=>b.disabled=true);
  }
  return ()=>{alive=false;timers.forEach(clearTimeout);timers.clear();root.replaceChildren();};
}
