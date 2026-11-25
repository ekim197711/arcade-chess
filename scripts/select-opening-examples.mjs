import fs from 'node:fs';
import {Chess} from 'chess.js';
import {OPENING_CATALOG} from '../src/openingCatalog.ts';
const catalog=JSON.parse(fs.readFileSync('public/legendary/catalog.json','utf8'));
const pools=new Map(OPENING_CATALOG.map(o=>[o.id,[]]));
for(const event of catalog.events.filter(e=>e.year<=1985)){
 const games=JSON.parse(fs.readFileSync(`public/legendary/${event.id}.json`,'utf8'));
 for(const g of games){if(g.plies<25||g.plies>130||!['1-0','0-1','1/2-1/2'].includes(g.result))continue;
 const tokens=g.pgn.split(/\n\s*\n/).slice(1).join(' ').replace(/\d+\.(?:\.\.)?/g,'').trim().split(/\s+/);
 for(const o of OPENING_CATALOG){const prefix=o.prefix.split(' ');if(!prefix.every((san,i)=>tokens[i]===san))continue;if(o.id==='italian'&&tokens[6]==='b4')continue;
 const names=g.white+' '+g.black;const famous=/Morphy|Anderssen|Steinitz|Lasker|Capablanca|Alekhine|Botvinnik|Smyslov|Tal,|Petrosian|Spassky|Fischer|Karpov|Kasparov|Rubinstein|Nimzowitsch|Tarrasch|Bronstein|Keres|Polgar|Vera Menchik/i;
 if(!famous.test(names))continue;
 const rating=(event.id.includes('worldchamp')?40:0)+(famous.test(g.white)&&famous.test(g.black)?20:0)+(g.result==='1/2-1/2'?0:10)-Math.abs(g.plies-65)/10;
 pools.get(o.id).push({...g,source:event.source,eventName:event.title,rating});
 }
 }
}
const output={};
for(const o of OPENING_CATALOG){const pool=pools.get(o.id).sort((a,b)=>b.rating-a.rating);const selected=[];const need=o.legacy?2:3;
 for(let i=0;i<need;i++){const candidate=pool.find(g=>!selected.some(s=>s.id===g.id||s.white===g.white&&s.black===g.black)&& (i!==1||g.result!==selected[0]?.result))??pool.find(g=>!selected.some(s=>s.id===g.id));if(!candidate)throw Error('Missing examples '+o.id);const chess=new Chess();chess.loadPgn(candidate.pgn);selected.push(candidate);}
 output[o.id]=selected.map(({rating,...g})=>g);console.log(o.name,selected.map(g=>`${g.white}–${g.black} (${g.date}, ${g.result})`).join('; '));
}
fs.writeFileSync('src/openingExamples.json',JSON.stringify(output,null,2)+'\n');
await import('./annotate-opening-examples.mjs');
