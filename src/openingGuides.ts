import type { Color } from "./chess.ts";

export type Guide = {
  side: Color;
  gameId: string;
  piece: "p" | "n" | "b" | "q" | "k";
  goal: string;
  idea: string;
  steps: [string, string, string, string, string];
};

const e4 = "Take space in the centre and open a diagonal for your bishop on f1.";
const nf3 = "Attack the pawn on e5 and bring your knight closer to the centre.";
const bc4 = "Aim at f7. For now, only the black king protects that pawn.";
const d5 = "Match White’s central pawn and keep the e4 square under control.";
const nf6 = "Control e4 with your knight so White can’t easily build a two-pawn centre.";
const castle = "Move your king to safety. Your rook will move next to it automatically.";

export { e4, nf3, bc4, d5, nf6, castle };

// Each explanation follows one move by the learner in the referenced game.
export const OPENING_GUIDES: Record<string, Guide> = {
  italian: {
    side: "w", gameId: "624d1a6a29218008", piece: "b",
    goal: "Aim at f7 and build a strong centre.",
    idea: "Point your bishop at Black’s weakest pawn, then use two pawns to take the centre.",
    steps: [e4, nf3, bc4,
      "Support a future push to d4 with your c-pawn.",
      "Challenge the e5 pawn and attack the bishop on c5. If Black takes, your c-pawn can take back."],
  },
  "four-knights": {
    side: "w", gameId: "a6429b18cad0dedb", piece: "n",
    goal: "Bring both knights into play early.",
    idea: "Use both knights to control the centre, then clear the way to castle.",
    steps: [e4, nf3,
      "Defend e4 and cover d5 with your second knight.",
      "Pressure the knight that guards e5 and clear the last square between your king and rook.", castle],
  },
  scotch: {
    side: "w", gameId: "0e9f8d719ebd2f50", piece: "p",
    goal: "Open the centre with an early d4.",
    idea: "Trade your d-pawn for Black’s e-pawn. Your knight can take its place in the centre.",
    steps: [e4, nf3,
      "Attack e5 a second time and open a diagonal for your bishop on c1.",
      "Take back with the knight. From d4 it attacks the knight on c6.",
      "Black’s new knight attacks e4. Protect the pawn while developing your other knight."],
  },
  vienna: {
    side: "w", gameId: "dffcad72ae29aa04", piece: "n",
    goal: "Leave room for the f-pawn to attack.",
    idea: "Bring out the queenside knight first. This leaves f3 clear so your pawn can go straight to f4.",
    steps: [e4,
      "Protect e4 without blocking the f-pawn.",
      "Offer a pawn to draw Black’s e-pawn away. Watch the diagonal leading to your king.",
      "Use the space Black gave up to put a second pawn in the centre.",
      "Remove Black’s new central pawn. Be ready for a queen check on h4."],
  },
  english: {
    side: "w", gameId: "4cca3653372f0946", piece: "b",
    goal: "Control the centre from the flank.",
    idea: "Use a wing pawn and a bishop on the long diagonal to control d5 from a distance.",
    steps: ["Control d5 with your c-pawn and keep both central pawns flexible.",
      "Add a second piece that controls d5.",
      "Vacate g2 so your bishop can move onto the long diagonal.",
      "Aim your bishop through the centre towards Black’s b7 pawn.",
      "Put a pawn on the square your knight guards. It also controls d5."],
  },
  "ruy-lopez": {
    side: "w", gameId: "7ec693864db22d55", piece: "b",
    goal: "Pressure the knight guarding e5.",
    idea: "Make Black work to hold e5 by attacking its defender, then get your king to safety.",
    steps: [e4, nf3, "Attack the knight on c6. It’s the only piece defending e5.",
      "Save your bishop from the a-pawn while keeping pressure on c6.", castle],
  },
  evans: {
    side: "w", gameId: "a077ea281c2e3284", piece: "p",
    goal: "Trade a pawn for time to develop.",
    idea: "Lure the bishop onto b4 so you can attack it while preparing to push d4.",
    steps: [e4, nf3, bc4,
      "Offer the b-pawn. If the bishop takes it, your next pawn move comes with a threat.",
      "Chase the bishop and support d4 in one move. That extra time is what your pawn bought."],
  },
  "kings-gambit": {
    side: "w", gameId: "7b219a9c1cf69be9", piece: "k",
    goal: "Offer the f-pawn for an attack.",
    idea: "Draw Black’s e-pawn away from the centre. Watch your own king as the f-file opens.",
    steps: [e4, "Offer your f-pawn to pull the e5 pawn away from d4.",
      "Guard h4 against a queen check and clear a square for castling.",
      "Chase the knight on f6 with a pawn and gain space.",
      "Clear the way to castle. Your bishop can attack h5 once the knight on f3 moves."],
  },
  philidor: {
    side: "b", gameId: "1af5190c64eb2e2c", piece: "p",
    goal: "Build a sturdy chain of pawns.",
    idea: "Use the d-pawn to hold e5. Your pieces will have less room, so plan where both knights belong.",
    steps: ["Meet e4 head-on and open a diagonal for the bishop on f8.",
      "White’s knight attacks e5. Defend it with your d-pawn.",
      "White attacks e5 again. Bring the b8 knight over to add a defender.",
      "Control d5 and take away the b5 square from White’s pieces.",
      "Attack e4 with the other knight. Your knight on d7 still guards e5."],
  },
  scandinavian: {
    side: "b", gameId: "1479fa983efe0380", piece: "q",
    goal: "Challenge e4 on the very first move.",
    idea: "Trade central pawns right away. When your queen takes back, be ready to move it out of danger.",
    steps: ["Attack e4 immediately and invite an exchange on d5.",
      "Take back the pawn. Watch for a knight coming to c3 to attack your queen.",
      "Escape the knight’s attack and pin it along the diagonal to the king.",
      "Bring your knight out to cover d5 and e4.",
      "Attack the queen on d1 along the diagonal. A knight coming to f3 would be pinned."],
  },
  "caro-kann": {
    side: "b", gameId: "531075a2e4d96176", piece: "b",
    goal: "Support d5 and free your bishop.",
    idea: "Prepare d5 with the c-pawn. This leaves a path for your light-squared bishop to come out.",
    steps: ["Support the d5 square without blocking your bishop on c8.",
      "Attack e4. Your c-pawn is ready to take back on d5.",
      "Trade pawns to make room for your bishop to attack the recapturing knight.",
      "Attack the knight on e4 before playing e6 would block this diagonal.",
      "Save your bishop from the knight on g3. It still watches the centre from g6."],
  },
  french: {
    side: "b", gameId: "173c196634583fec", piece: "b",
    goal: "Attack the base of a pawn chain.",
    idea: "Challenge White with d5. If the e-pawn advances, attack the d4 pawn that holds it up.",
    steps: ["Prepare to support d5 and open a path for your dark-squared bishop.",
      "Attack e4 with a pawn that your e6 pawn protects.",
      "Pin the knight to the king. It can no longer move to protect e4.",
      "White’s e5 pawn depends on d4. Attack that supporting pawn.",
      "Trade your attacked bishop for the knight with check. A pawn recapture will double White’s c-pawns."],
  },
  "queens-gambit": {
    side: "b", gameId: "108042cdb05c9fad", piece: "k",
    goal: "Hold d5 and decline the pawn offer.",
    idea: "Let White keep the offered c-pawn. Support your d-pawn and develop the kingside so you can castle.",
    steps: [d5, "Decline the offer on c4. Your e-pawn can now take back if White captures on d5.",
      "Add a defender to d5 and control e4.",
      "Break the pin on your knight by putting the bishop between it and your queen.", castle],
  },
  slav: {
    side: "b", gameId: "babecc852d9ff644", piece: "p",
    goal: "Defend d5 with your c-pawn.",
    idea: "Support the centre without blocking your bishop on c8. Get it into play before you close its diagonal.",
    steps: [d5, "Support d5 with your c-pawn. Notice the open diagonal from c8 to f5.", nf6,
      "Take the offered pawn. White may spend a move stopping you from protecting it with b5.",
      "White’s a4 prevents b5. Bring out the bishop to control e4 while the diagonal is clear."],
  },
  sicilian: {
    side: "b", gameId: "9ea8f9058eac8ca8", piece: "p",
    goal: "Fight for d4 from the side.",
    idea: "Trade your c-pawn for White’s central d-pawn. You keep both central pawns and open a file for your rook.",
    steps: ["Control d4 from the side. White will have to fight to occupy it.",
      "Cover e5 so a white pawn can’t easily chase a knight from f6.",
      "Trade your wing pawn for a central pawn. Look at the open space on the c-file.",
      "Attack e4 and make White spend a move protecting it.",
      "Keep White’s pieces out of b5 and prepare to gain space with b5 yourself."],
  },
  "kings-indian": {
    side: "b", gameId: "864f6d61e7f8203d", piece: "k",
    goal: "Let White advance, then strike back.",
    idea: "Give White space while you shelter your king. Prepare to challenge the pawn centre with e5 or c5.",
    steps: [nf6, "Make room for your bishop on g7.",
      "Set up your bishop on the long diagonal. It will pressure d4 when your knight moves.",
      "Support a future push to e5 and open a path for your other bishop.", castle],
  },
  "nimzo-indian": {
    side: "b", gameId: "6121b679e6cd4183", piece: "b",
    goal: "Pin a knight to prevent e4.",
    idea: "White wants two central pawns. Pin the knight that supports e4 so your own knight controls that square.",
    steps: [nf6, "Open the diagonal from f8 to b4 and prepare to challenge d4.",
      "Pin the knight on c3 to the king. It can’t move to help White play e4.", castle,
      "Prepare to bring the bishop to b7, where it can help control e4."],
  },
  dutch: {
    side: "b", gameId: "e873e86604fda7bf", piece: "k",
    goal: "Use the f-pawn to control e4.",
    idea: "Claim space on the kingside with your f-pawn. Develop quickly to protect the king it left behind.",
    steps: ["Control e4 with your f-pawn. Notice the diagonal this opens towards your king.",
      "Reinforce your grip on e4 and clear g8 for castling.",
      "Protect f5 and make room for the bishop.",
      "Develop your bishop and clear the last square between your king and rook.", castle],
  },
};
