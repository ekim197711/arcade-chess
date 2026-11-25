import fs from 'node:fs';import {Chess} from 'chess.js';import {OPENING_CATALOG} from '../src/openingCatalog.ts';
const data=JSON.parse(fs.readFileSync('src/openingExamples.json','utf8'));
const piece={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const openingIdeas={
 'e4':'The pawn occupies e4 and controls d5 and f5, leaving room for the king’s bishop to develop.',
 'e5':'The pawn occupies e5 and controls d4 and f4, establishing a central foothold.',
 'd4':'The pawn claims d4 and controls c5 and e5. Watch how the opponent responds to this central claim.',
 'd5':'The pawn claims d5 and contests c4 and e4. The central tension will shape the next phase.',
 'Nf3':'The knight develops toward the centre and controls d4 and e5. Development prepares king safety and central play.',
 'Nc6':'The knight develops and controls d4 and e5. In open e-pawn games it also supports the pawn on e5.',
 'Nc3':'The knight develops toward d5 and e4. It supports central play and increases the pressure on those squares.',
 'Nf6':'The knight develops toward e4 and d5, adding central pressure before the bishops are committed.',
 'Bc4':'The bishop takes an active diagonal toward f7. This is pressure to build on through development, not an immediate forced attack.',
 'Bc5':'The bishop develops toward f2 and clears the way for kingside castling once the knight has developed.',
 'Bb5':'In the Ruy Lopez, this pressures the knight on c6, which helps defend e5. White builds central pressure rather than winning a pawn immediately.',
 'Bb4':'The bishop pins the c3 knight to the king, reducing White’s freedom to use that knight. This is the defining Nimzo–Indian idea.',
 'd6':'The pawn supports e5 and creates a compact centre. Black will need room for the f8 bishop and a timely central break.',
 'c6':'The pawn prepares or supports ...d5. It is a structural investment, so Black must still find time to develop the pieces.',
 'e6':'The pawn supports ...d5 and opens the f8 bishop’s diagonal, but restricts the c8 bishop.',
 'c4':'The c-pawn controls d5 from the flank. In queen’s-pawn positions it challenges Black’s central d-pawn.',
 'c5':'The c-pawn controls d4 from the flank, creating an asymmetric central struggle rather than mirroring White’s e-pawn.',
 'g6':'Black prepares to develop the bishop to g7, where it will influence the long diagonal and White’s centre.',
 'Bg7':'The fianchetto is complete. The bishop looks along the long diagonal; pawn breaks may be needed to open its scope.',
 'f4':'White offers the f-pawn to challenge e5 and open lines, accepting a weaker king’s diagonal in exchange for central and attacking chances.',
 'f5':'Black claims e4 with a flank pawn and creates an unbalanced position. The weakened king’s diagonal makes development especially important.',
 'b4':'White offers a pawn to divert the bishop on c5. After ...Bxb4, c3 can gain a tempo and support d4.'
};
for(const opening of OPENING_CATALOG){for(const entry of data[opening.id]){const replay=new Chess();replay.loadPgn(entry.pgn);const moves=replay.history();const board=new Chess();entry.comments=moves.map((san,index)=>{const move=board.move(san),side=move.color==='w'?'White':'Black';let note=`${side} moves the ${piece[move.piece]} from ${move.from} to ${move.to}.`;
 if(move.isKingsideCastle()||move.isQueensideCastle())note=`${side} castles ${move.isKingsideCastle()?'kingside':'queenside'}, moving the king and bringing a rook toward the central files.`;
 if(move.captured)note+=` This captures a ${piece[move.captured]}${move.isEnPassant()?' en passant':''}.`;
 if(move.promotion)note+=` The pawn promotes to a ${piece[move.promotion]}.`;
 if(index<opening.prefix.split(' ').length)note+=' '+openingIdeas[san];
 else {
  const attacked=board.board().flat().filter(p=>p&&p.color!==move.color&&p.type!=='k'&&board.attackers(p.square,move.color).includes(move.to));
  if(attacked.length)note+=` From ${move.to}, the ${piece[move.promotion??move.piece]} attacks ${attacked.slice(0,3).map(p=>`the ${piece[p.type]} on ${p.square}`).join(' and ')}. An attack is a threat to assess, not a guarantee of winning material.`;
  else if(move.piece==='p'&&['c','d','e','f'].includes(move.to[0]))note+=' This changes the pawn structure; compare the newly available files and diagonals before choosing a plan.';
  else if(['b','n'].includes(move.piece)&&index<20)note+=' Notice how this piece’s new squares affect the central struggle and the remaining development.';
  else if(move.piece==='r')note+=' Look along the rook’s rank and file: open lines and entry squares determine whether it can become active.';
  else if(move.piece==='p')note+=' A flank pawn move gains space on that wing but cannot be taken back. Compare the squares it controls with the squares it leaves behind.';
  else if(move.piece==='k')note+=board.board().flat().filter(Boolean).length<12?' With few pieces left, king activity and access to the pawns become central to the endgame.':' Moving the king changes its shelter. Check the opponent’s available checks and the protection provided by nearby pawns.';
  else {const controlled=['d4','e4','d5','e5','c4','f4','c5','f5','d3','e3','d6','e6'].filter(square=>board.attackers(square,move.color).includes(move.to));note+=controlled.length?' From this square it influences '+controlled.slice(0,4).join(', ')+'. Compare this central reach with the piece’s previous square.':' This is a piece manoeuvre rather than a direct capture. Compare the new lines and retreat squares with the previous position.';}
  const threats=board.attackers(move.to,board.turn());if(threats.length)note+=' The moved piece’s square is attacked from '+threats.join(', ')+': consider the tactical response before assuming it is safe.';
 }
 if(board.isCheckmate())note+=' Checkmate: the king is attacked and has no legal escape.';
 else if(board.isCheck())note+=' This gives check, so the opponent must first answer the attack on the king.';
 if(index===moves.length-1&&!board.isCheckmate())note+=entry.result==='1/2-1/2'?' The recorded game ends in a draw; the final board need not be a forced draw.':` The recorded result is ${entry.result==='1-0'?'a White win':'a Black win'}. The score stops here without checkmate; no further moves are recorded.`;
 return note;});}}
fs.writeFileSync('src/openingExamples.json',JSON.stringify(data,null,2)+'\n');
