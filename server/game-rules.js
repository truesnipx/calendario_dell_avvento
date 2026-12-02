import { randomInt, randomUUID } from 'node:crypto';
// Domande semplici, con difficoltà leggermente crescente.
export const QUESTION_VERSION = 2;
const sequences = [
  {q:'2 · 4 · 6 · 8 · ?',options:['9','10','11','12'],answer:'10',hint:'Aggiungi 2 ogni volta.'},
  {q:'5 · 10 · 15 · 20 · ?',options:['21','24','25','30'],answer:'25',hint:'Conta di 5 in 5.'},
  {q:'10 · 20 · 30 · 40 · ?',options:['45','50','55','60'],answer:'50',hint:'Aggiungi 10 al numero precedente.'},
  {q:'20 · 17 · 14 · 11 · ?',options:['6','7','8','9'],answer:'8',hint:'Togli 3 ogni volta.'}
];
const codes = [
  {code:'123',q:'Scrivi il codice formato da 1, 2 e 3, in ordine crescente.',hint:'Inizia con 1, poi 2.'},
  {code:'246',q:'La prima cifra è 2, la seconda è 4 e la terza è 4 + 2. Qual è il codice?',hint:'4 + 2 = 6.'},
  {code:'357',q:'La prima cifra è 3. La seconda è 3 + 2. La terza è 5 + 2.',hint:'Le ultime due cifre sono 5 e 7.'},
  {code:'864',q:'Parti da 8 e togli 2 per ottenere ciascuna delle altre due cifre.',hint:'8, poi 6, poi ancora 2 in meno.'}
];
const words = [
  {word:'BACIO',letters:'A B C I O',hint:'Un gesto d’affetto che si dà con le labbra.'},
  {word:'AMORE',letters:'M A O R E',hint:'Il sentimento che ci unisce.'},
  {word:'CUORE',letters:'U C O R E',hint:'Batte nel petto.'},
  {word:'SORRISO',letters:'O S R R I S O',hint:'Lo fai con la bocca quando sei felice.'}
];
const riddles = [
  {q:'Hai 5 caramelle e ne regali 2. Quante te ne restano?',options:['2','3','4','5'],answer:'3',hint:'Fai 5 meno 2.'},
  {q:'Quale giorno viene subito dopo il venerdì?',options:['Lunedì','Giovedì','Sabato','Domenica'],answer:'Sabato',hint:'È il primo giorno del fine settimana.'},
  {q:'In una stanza ci sono 2 sedie e 3 tavoli. Quanti mobili ci sono in tutto?',options:['4','5','6','7'],answer:'5',hint:'Somma 2 e 3.'},
  {q:'Sono le 15:00. Tra due ore che ora sarà?',options:['14:00','16:00','17:00','18:00'],answer:'17:00',hint:'Aggiungi 2 a 15.'}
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
  return {id,type,level,data,questionVersion:QUESTION_VERSION};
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
