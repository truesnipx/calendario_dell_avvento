import { randomInt, randomUUID } from 'node:crypto';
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

const norm = v => typeof v === 'string' ? v.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,'') : '';
export function createChallenge(day) {
  const {type,level,data}=challengeFor(day); const id=randomUUID();
  if(type==='memory') {
    const symbols=['♡','✦','☾','♢','❀','♧'].slice(0,level+2); const cards=[...symbols,...symbols];
    for(let i=cards.length-1;i>0;i--){const j=randomInt(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}
    return {id,type,level,cards};
  }
  if(type==='visual') return {id,type,level,sequence:Array.from({length:level+2},()=>randomInt(9))};
  return {id,type,level,data};
}
export function publicChallenge(c) {
  if(c.type==='memory'||c.type==='visual') return c;
  const {answer,code,word,...safe}=c.data;
  return {id:c.id,type:c.type,level:c.level,data:safe};
}
export function verifyAnswer(c,answer) {
  if(c.type==='memory') {
    if(!Array.isArray(answer)||answer.length!==c.cards.length/2)return false;
    const used=new Set();
    for(const pair of answer){if(!Array.isArray(pair)||pair.length!==2)return false;const [a,b]=pair;
      if(![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<c.cards.length)||a===b||used.has(a)||used.has(b)||c.cards[a]!==c.cards[b])return false;
      used.add(a);used.add(b);}
    return used.size===c.cards.length;
  }
  if(c.type==='visual')return Array.isArray(answer)&&answer.length===c.sequence.length&&answer.every((n,i)=>n===c.sequence[i]);
  if(c.type==='word')return norm(answer)===norm(c.data.word);
  return typeof answer==='string'&&answer.trim()===(c.type==='code'?c.data.code:c.data.answer);
}
