import { useEffect, useMemo, useState } from 'react';
import { Chess } from './chess';
import { FinalPositionBoard } from './FinalPositionBoard';
import type { PieceStyle } from './PieceArtwork';
import { OPENING_COURSE } from './openingCourse';
import { PagedItems } from './PagedItems';
import './learnOpenings.css';
export default function LearnOpenings({accountId,theme,light,dark,onClose}:{accountId:string;theme:PieceStyle;light:string;dark:string;onClose:()=>void}) {
 const storageKey=`arcade-opening-badges-v1:${accountId}`;
 const [badges,setBadges]=useState<string[]>(()=>{try {const value:unknown=JSON.parse(localStorage.getItem(storageKey)||'[]');const saved=Array.isArray(value)?value.filter((id):id is string=>typeof id==='string'):[];
 if(!saved.includes('course-expanded-v2')){for(const item of OPENING_COURSE){if(item.legacy&&saved.includes(item.legacy))saved.push('opening:'+item.id);}saved.push('course-expanded-v2');try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{/* Keep earned badges in memory if storage is unavailable. */}}
 return saved;}catch{return [];}});
 const [selected,setSelected]=useState(OPENING_COURSE[0].id);
 const [example,setExample]=useState(0),[step,setStep]=useState(0),[started,setStarted]=useState(false),[saveError,setSaveError]=useState(false);
 const [libraryOpen,setLibraryOpen]=useState(false);
 const [playing,setPlaying]=useState(false),[moveSeconds,setMoveSeconds]=useState(2);
 const [level,setLevel]=useState('All'),[query,setQuery]=useState(''),[topic,setTopic]=useState('Idea');
 const lesson=OPENING_COURSE.find(item=>item.id===selected)!;
 const game=lesson.games[example];
 const filtered=OPENING_COURSE.filter(item=>(level==='All'||item.level===level)&&`${item.name} ${item.games.map(game=>`${game.white} ${game.black}`).join(' ')}`.toLowerCase().includes(query.toLowerCase().trim()));
 const positions=useMemo(()=>{const full=new Chess();full.loadPgn(game.moves);const position=new Chess();return [''].concat(full.history().map(move=>{position.move(move);return position.pgn();}));},[game]);
 const moves=useMemo(()=>{const position=new Chess();position.loadPgn(game.moves);return position.history();},[game]);
 const autoplayActive=playing&&started&&!libraryOpen&&step<moves.length;
 useEffect(()=>{
  if(!autoplayActive)return;
  const timer=window.setTimeout(()=>setStep(value=>Math.min(value+1,moves.length)),moveSeconds*1000);
  return ()=>window.clearTimeout(timer);
 },[autoplayActive,step,moveSeconds,moves.length,game.id]);
 useEffect(()=>{
  const onVisibility=()=>{if(document.hidden)setPlaying(false);};
  document.addEventListener('visibilitychange',onVisibility);
  return ()=>document.removeEventListener('visibilitychange',onVisibility);
 },[]);
 const completed=(id:string)=>badges.includes(id);
 const openingEarned=(item:typeof OPENING_COURSE[number])=>completed('opening:'+item.id)||item.games.every(game=>completed(game.id));
 const earned=OPENING_COURSE.filter(openingEarned).length;
 function chooseOpening(id:string){setPlaying(false);setLibraryOpen(false);setSelected(id);setExample(0);setStep(0);setStarted(false);setTopic('Idea');}
 function chooseGame(index:number){setPlaying(false);setExample(index);setStep(0);setStarted(false);}
 function complete(){const next=Array.from(new Set([...badges,game.id]));setBadges(next);try{localStorage.setItem(storageKey,JSON.stringify(next));setSaveError(false);}catch{setSaveError(true);}}
 const topicText=topic==='Idea'?lesson.idea:topic==='Plans'?null:topic==='Structure'?lesson.structure:lesson.pitfall;
 return <section className="opening-course" data-library-open={libraryOpen}>
  <header><div><h1>Learn openings</h1><p>{OPENING_COURSE.length} openings · {OPENING_COURSE.reduce((total,item)=>total+item.games.length,0)} historic games · Learn the plans behind the moves.</p></div><div className="opening-header-actions"><button className="opening-browse" aria-expanded={libraryOpen} onClick={()=>{setPlaying(false);setLibraryOpen(!libraryOpen);}}>{libraryOpen?'Back to lesson':'Browse openings'}</button><button onClick={onClose}>Back to arcade</button></div></header>
  <div className="opening-layout">
   <aside className="opening-panel opening-library"><h2>Your lessons</h2>
    <label>Difficulty<select value={level} onChange={event=>setLevel(event.target.value)}>{['All','Easy','Medium','Hard'].map(value=><option key={value}>{value}</option>)}</select></label>
    <label>Find opening or player<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Try French or Tal"/></label>
    <p className="opening-found">{filtered.length} openings found</p>
    <PagedItems key={`${level}/${query}`} pageSize={4} mobilePageSize={3} label="Openings">{filtered.map(item=><button className="opening-choice" key={item.id} aria-pressed={selected===item.id} onClick={()=>chooseOpening(item.id)}><small>{item.level}</small><strong>{item.name}</strong><span>{item.games.filter(game=>completed(game.id)).length} / {item.games.length} games completed{openingEarned(item)?' · 🏅':''}</span></button>)}</PagedItems>
    {filtered.length===0&&<p>No matches. Try another opening or player.</p>}
    <p>{earned} / {OPENING_COURSE.length} opening badges earned</p><small>Complete all three games in an opening to earn its badge. Progress is saved for this player in this browser.</small>
   </aside>
   <div className="opening-main">
    {!started?<article className="opening-intro"><small>{lesson.level} · Opening ideas</small><h2>{lesson.name}</h2><p className="opening-sequence">{lesson.prefix.split(' ').map((san,i)=>`${i%2===0?`${Math.floor(i/2)+1}. `:''}${san}`).join(' ')}</p>
     <nav className="opening-topics" aria-label="Opening explanation">{['Idea','Plans','Structure','Mistakes'].map(value=><button key={value} aria-pressed={topic===value} onClick={()=>setTopic(value)}>{value}</button>)}</nav>
     <div className="opening-topic-content">{topicText?<p>{topicText}</p>:<><h3>White’s plan</h3><p>{lesson.white}</p><h3>Black’s plan</h3><p>{lesson.black}</p></>}</div>
     <button onClick={()=>{setStep(0);setPlaying(true);setStarted(true);}}>Start example game</button><p className="opening-reading-note">Try each example to see how the same opening can lead to different middlegames and results.</p>
    </article>:<><div className="opening-replay-heading"><strong>{lesson.name}</strong><button onClick={()=>{setPlaying(false);setStarted(false);}}>Opening ideas</button></div><FinalPositionBoard pgn={positions[step]} color="w" theme={theme} light={light} dark={dark}/><nav className="opening-controls" aria-label="Game steps"><button disabled={step===0} onClick={()=>{setPlaying(false);setStep(step-1);}}>Previous</button><output aria-label="Game progress">{step} / {moves.length}</output><button disabled={step===moves.length} onClick={()=>{setPlaying(false);setStep(step+1);}}>Next move</button></nav><div className="opening-autoplay"><button disabled={step===moves.length} aria-pressed={autoplayActive} onClick={()=>setPlaying(!autoplayActive)}>{autoplayActive?'Pause autoplay':'Play automatically'}</button><label>Speed<select aria-label="Autoplay speed" value={moveSeconds} onChange={event=>setMoveSeconds(Number(event.target.value))}>{[.5,1,2,3,5,10].map(seconds=><option key={seconds} value={seconds}>{seconds}s per move</option>)}</select></label></div></>}
   </div>
   <aside className="opening-panel opening-example"><h2>Historic examples</h2><label>Example game<select value={example} onChange={event=>chooseGame(Number(event.target.value))}>{lesson.games.map((item,index)=><option key={item.id} value={index}>{index+1}. {item.year} · {item.white} vs. {item.black}{completed(item.id)?' · Completed':''}</option>)}</select></label>
    <h3>{game.white} vs. {game.black}</h3><p>{game.title} · {game.year} · {game.result}</p><a href={game.source} target="_blank" rel="noreferrer">Original game source</a>
    {!started&&<><p>{game.context}</p><p><strong>Focus:</strong> {lesson.structure}</p></>}{game.note&&<p><small>{game.note}</small></p>}
    {started&&<div className="opening-move-note" aria-live="polite"><h3>{step?`${Math.ceil(step/2)}${step%2?'.':'...'} ${moves[step-1]}`:'Starting position'}</h3><p>{step?game.comments[step-1]:'Both armies are ready. Step forward to see the opening plan unfold.'}</p>
     {step===moves.length&&<><h3>Example complete</h3><button onClick={complete}>{completed(game.id)?'🏅 Example completed':'Complete example & save progress'}</button>{completed(game.id)&&<p role="status">{openingEarned(lesson)?`🏅 ${lesson.badge} — opening complete!`:`${lesson.games.filter(item=>completed(item.id)).length} / 3 examples complete. Keep going for the opening badge.`}</p>}{example<lesson.games.length-1&&<button onClick={()=>chooseGame(example+1)}>Next historic example</button>}{saveError&&<p role="alert">Browser storage is unavailable. Progress may not survive a reload.</p>}</>}
    </div>}
   </aside>
  </div>
 </section>;
}
