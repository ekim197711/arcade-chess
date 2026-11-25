import { OPENING_CATALOG } from './openingCatalog';
import examples from './openingExamples.json';
import { OPENING_LESSONS } from './openingLessons';
export type OpeningExample = {id:string;white:string;black:string;title:string;year:number;result:string;moves:string;source:string;comments:string[];note?:string;context:string};
export const OPENING_COURSE = OPENING_CATALOG.map(opening=>{
 const classic=OPENING_LESSONS.find(item=>item.gameId===opening.legacy);
 const games:OpeningExample[]=(examples[opening.id as keyof typeof examples]).map(game=>({id:game.id,white:game.white,black:game.black,title:game.eventName,year:Number(game.date.slice(0,4)),result:game.result,moves:game.pgn,source:game.source,comments:game.comments,context:`${game.eventName}, round ${game.round}. Compare how these players handle the central structure and the plans described in this lesson.`}));
 if(classic)games.unshift({...classic.game,result:'1-0',comments:classic.comments,context:'An attacking classic: follow how early development becomes an initiative. The historical moves illustrate possibilities, rather than a forced line to copy.'});
 return {...opening,games};
});
