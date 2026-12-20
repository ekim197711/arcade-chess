import { bc4, castle, d5, e4, nf3, nf6, type Guide } from "./openingGuides.ts";

const d4 = "Claim space with the queen’s pawn. It controls e5 and frees your bishop on c1.";
const c4 = "Attack the pawn on d5 from the side. If Black takes, you can build a centre with e4.";
const whiteKnight = "Support d4 with your knight and add another piece that controls e5.";
const retiKnight = "Control e5 and d4 with a knight while keeping your pawns flexible.";
const g3 = "Make room for your bishop on g2, at the foot of the long diagonal.";
const earlyD4 = "Challenge the pawn on e5 directly and open a path for your bishop on c1.";
const centrePair = "Put two pawns side by side in the centre while Black is preparing d5.";
const sicilianNc3 = "Develop towards d5, protect e4 and leave the f-pawn free to advance.";
const e5 = "Match White’s centre with a pawn that controls d4 and frees your bishop on f8.";
const defendE5 = "Protect the e5 pawn and develop your knight towards the centre.";
const counterKnight = "Attack the undefended pawn on e4 with your kingside knight.";
const blackG6 = "Make room for your bishop on g7, where it can put pressure on the centre.";
const slavC6 = "Defend d5 with the c-pawn and keep the diagonal from c8 to f5 clear.";
const decline = "Support d5 with the e-pawn so you can take back if White captures.";
const indianE6 = "Keep d5 under control and open the diagonal from f8 to b4.";
const benoniC5 = "Attack d4 with a wing pawn and invite White to advance past it.";
const sicilianC5 = "Contest d4 with the c-pawn so you can keep both central pawns.";
const sicilianD6 = "Cover e5 to make it harder for White to chase a knight from f6.";
const sicilianNc6 = "Bring the knight towards the centre. It joins your c-pawn in controlling d4.";
const sicilianTrade = "Trade the c-pawn for White’s d-pawn. The c-file is now clear of your pawns.";
const attackE4 = "Attack e4 with your knight and make White spend time defending the pawn.";

type Line = {
  id: string;
  name: string;
  level: "Easy" | "Medium" | "Hard";
  aliases?: string[];
  guide: Guide;
  source: { title: string; white: string; black: string; url: string; moves: string };
};

// Short excerpts from the tournament archive. The library check compares each
// move, player and source with the original game by ID.
export const OPENING_LINES: Line[] = [
  {
    id: "london", name: "London System", level: "Easy",
    aliases: ["London Opening"],
    source: {
      title: "New York 1924", white: "Janowsky, Dawid Markelowicz", black: "Lasker, Edward",
      url: "https://www.pgnmentor.com/events/NewYork1924.pgn",
      moves: "1. d4 d5 2. Bf4 Nf6 3. e3 e6 4. Bd3 c5 5. c3",
    },
    guide: {
      side: "w", gameId: "50fc0b297c58b781", piece: "b",
      goal: "Build a triangle around d4.",
      idea: "Bring the bishop out before you play e3. Your three pawns can then support each other without trapping the bishop.",
      steps: [
        d4,
        "Place the bishop outside your future pawn triangle. It watches e5 and the route to c7.",
        "Support d4 and clear a path for your other bishop.",
        "Point your bishop towards h7, near the king’s usual castling square.",
        "Answer the attack on d4 by completing the triangle with c3, d4 and e3.",
      ],
    },
  },
  {
    id: "queens-gambit-white", name: "Queen’s Gambit", level: "Easy",
    source: {
      title: "World Cup 2023", white: "Wojtaszek,R", black: "Schitco,Ivan",
      url: "https://www.pgnmentor.com/events/WorldCup2023.pgn",
      moves: "1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Nf3 Be7 5. Bf4",
    },
    guide: {
      side: "w", gameId: "98a7644fc81a5f7e", piece: "q",
      goal: "Draw a defender away from the centre.",
      idea: "Offer your c-pawn to tempt Black’s d-pawn off d5. If Black declines, keep adding pressure with your pieces.",
      steps: [
        d4,
        c4,
        "Attack d5 with your knight as well as your pawn.",
        "Guard d4 so your central pawn stays secure if Black exchanges.",
        "Bring the bishop outside the pawn chain before e3 blocks its path.",
      ],
    },
  },
  {
    id: "colle", name: "Colle System", level: "Easy",
    source: {
      title: "Dortmund 2000", white: "Anand,V", black: "DEEP JUNIOR 6",
      url: "https://www.pgnmentor.com/events/Dortmund2000.pgn",
      moves: "1. d4 d5 2. Nf3 Nf6 3. e3 e6 4. Bd3 c5 5. c3",
    },
    guide: {
      side: "w", gameId: "e9324c42de2b4857", piece: "p",
      goal: "Prepare a central push to e4.",
      idea: "Keep d4 secure while you get ready to play e4. Your bishop on d3 will support the advance.",
      steps: [
        d4,
        whiteKnight,
        "Add a second defender to d4 and free the bishop on f1.",
        "Aim towards h7 while covering the square where your e-pawn wants to go.",
        "Black’s c-pawn challenges d4. Support it so you can use your e-pawn to advance.",
      ],
    },
  },
  {
    id: "jobava", name: "Jobava London", level: "Medium",
    aliases: ["Jobava London System"],
    source: {
      title: "Stavanger 2024", white: "Vaishali,Rameshbabu", black: "Muzychuk,A",
      url: "https://www.pgnmentor.com/events/Stavanger2024.pgn",
      moves: "1. d4 d5 2. Nc3 Nf6 3. Bf4 Bf5 4. e3 e6 5. Bd3",
    },
    guide: {
      side: "w", gameId: "b6e3b6fbe3792a4b", piece: "n",
      goal: "Pair a knight on c3 with Bf4.",
      idea: "Look at c7. The bishop on f4 can support a knight jumping to b5 and then c7 to fork the king and rook.",
      steps: [
        d4,
        "Put pressure on d5 and give your knight the option of jumping to b5.",
        "Line up the bishop with c7 before playing e3.",
        "Secure d4 and open a diagonal for your other bishop.",
        "Challenge the bishop on f5. If it takes, your queen can come to d3.",
      ],
    },
  },
  {
    id: "trompowsky", name: "Trompowsky Attack", level: "Medium",
    source: {
      title: "World Championship 2016", white: "Carlsen, Magnus", black: "Karjakin, Sergey",
      url: "https://www.pgnmentor.com/events/WorldChamp2016.pgn",
      moves: "1. d4 Nf6 2. Bg5 d5 3. e3 c5 4. Bxf6 gxf6 5. dxc5",
    },
    guide: {
      side: "w", gameId: "d4319a58cbfed1f4", piece: "b",
      goal: "Trade a bishop to double pawns.",
      idea: "Attack the knight on f6 early. If Black takes back with a pawn, you can play against the two pawns on the f-file.",
      steps: [
        d4,
        "Attack the knight while both of its pawn defenders are still in place.",
        "Protect d4 and open the path from f1 to c4.",
        "Trade your bishop for the knight. Watch which pawn Black uses to recapture.",
        "Remove the pawn attacking d4. Your c5 pawn now controls d6 and b6.",
      ],
    },
  },
  {
    id: "torre", name: "Torre Attack", level: "Easy",
    source: {
      title: "Interzonal 1990", white: "Kamsky, Gata", black: "Sax, Gyula",
      url: "https://www.pgnmentor.com/events/Interzonal1990.pgn",
      moves: "1. d4 Nf6 2. Nf3 e6 3. Bg5 c5 4. e3 Be7 5. Nbd2",
    },
    guide: {
      side: "w", gameId: "a11abba8d34ab781", piece: "b",
      goal: "Pin the knight that controls e4.",
      idea: "Use the pin on f6 to make it harder for Black to contest e4. Then bring your other knight into play.",
      steps: [
        d4,
        whiteKnight,
        "Pin the knight on f6 to Black’s queen before your e-pawn blocks the diagonal.",
        "Answer the attack on d4 while freeing your bishop on f1.",
        "Move the b1 knight towards e4. The c-pawn stays free to support d4.",
      ],
    },
  },
  {
    id: "veresov", name: "Veresov Attack", level: "Medium",
    source: {
      title: "Bad Harzburg 1939", white: "Ernst, Wilhelm", black: "Brinckmann, Alfred",
      url: "https://www.pgnmentor.com/events/BadHarzburg1939.pgn",
      moves: "1. d4 d5 2. Nc3 Nf6 3. Bg5 e6 4. e4 dxe4 5. Nxe4",
    },
    guide: {
      side: "w", gameId: "05135040dcc6e662", piece: "n",
      goal: "Use a pin to push e4 early.",
      idea: "Black’s knight helps hold e4. Tie it to the queen, then use your own knight to recapture in the centre.",
      steps: [
        d4,
        "Control e4 with your knight and challenge the pawn on d5.",
        "Attack the f6 knight. If Black plays e6, the knight will be pinned to the queen.",
        "Use the pin to attack d5 with a pawn. Your knight is ready to take back.",
        "Recapture on e4. Black’s knight cannot take yours without exposing the queen.",
      ],
    },
  },
  {
    id: "catalan", name: "Catalan Opening", level: "Medium",
    source: {
      title: "World Championship 2007", white: "Kramnik,V", black: "Grischuk,A",
      url: "https://www.pgnmentor.com/events/WorldChamp2007.pgn",
      moves: "1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 5. Nf3",
    },
    guide: {
      side: "w", gameId: "c19164999f4227ff", piece: "b",
      goal: "Put long-range pressure on d5.",
      idea: "Combine the Queen’s Gambit pawn offer with a bishop on g2. When the centre opens, that bishop can reach deep into Black’s queenside.",
      steps: [
        d4,
        "Take space on the queenside and control d5 before Black occupies it.",
        g3,
        "Set your bishop on the long diagonal facing the d5 pawn.",
        "Develop towards the centre and defend d4. The bishop’s diagonal reopens when the knight moves.",
      ],
    },
  },
  {
    id: "reti", name: "Réti Opening", level: "Medium",
    source: {
      title: "FIDE Championship 2002", white: "Zvjaginsev,V", black: "Xu Jun",
      url: "https://www.pgnmentor.com/events/FideChamp2002.pgn",
      moves: "1. Nf3 d5 2. c4 e6 3. g3 Nf6 4. Bg2 Be7 5. O-O",
    },
    guide: {
      side: "w", gameId: "f648f4f673342702", piece: "n",
      goal: "Attack d5 from the flank.",
      idea: "Keep your central pawns flexible. Make Black commit a pawn to the centre, then challenge it with your c-pawn.",
      steps: [
        retiKnight,
        c4,
        g3,
        "Put the bishop behind your knight. When the knight moves, the bishop will look straight at d5.",
        castle,
      ],
    },
  },
  {
    id: "kings-indian-attack", name: "King’s Indian Attack", level: "Easy",
    aliases: ["KIA"],
    source: {
      title: "Berlin 2022 Grand Prix 1", white: "Rapport,R", black: "Nakamura,Hi",
      url: "https://www.pgnmentor.com/events/Berlin2022-GP1.pgn",
      moves: "1. Nf3 d5 2. g3 Nf6 3. Bg2 e6 4. O-O Be7 5. d3",
    },
    guide: {
      side: "w", gameId: "6c4d6b4284d6d257", piece: "k",
      goal: "Castle early and prepare e4.",
      idea: "Set up your king and bishop first. Use d3 to support e4 when you are ready to claim more space.",
      steps: [
        retiKnight,
        g3,
        "Bring the bishop to g2 to guard your king and clear the way for castling.",
        castle,
        "Support a future e4 push while opening a diagonal for your bishop on c1.",
      ],
    },
  },
  {
    id: "bird", name: "Bird’s Opening", level: "Medium",
    source: {
      title: "Geneva 1977", white: "Timman, Jan H", black: "Torre, Eugenio",
      url: "https://www.pgnmentor.com/events/Geneva1977.pgn",
      moves: "1. f4 d5 2. Nf3 g6 3. e3 Bg7 4. Be2 Nf6 5. O-O",
    },
    guide: {
      side: "w", gameId: "ae9aaf0bf02e5886", piece: "p",
      goal: "Claim e5 with the f-pawn.",
      idea: "Your f-pawn controls e5 but leaves a diagonal to your king open. Bring out the kingside pieces and castle promptly.",
      steps: [
        "Control e5 from the flank. Keep an eye on the open diagonal from h4 to e1.",
        "Guard h4 against a queen check and add a second attacker to e5.",
        "Protect f4 and make space for your bishop on e2.",
        "Clear the way for castling while keeping your bishop close to home.",
        castle,
      ],
    },
  },
  {
    id: "larsen", name: "Nimzo–Larsen Attack", level: "Medium",
    aliases: ["Larsen’s Opening","Nimzovich Larsen"],
    source: {
      title: "Milan 1975", white: "Ljubojevic, Ljubomir", black: "Unzicker, Wolfgang",
      url: "https://www.pgnmentor.com/events/Milan1975.pgn",
      moves: "1. b3 e5 2. Bb2 Nc6 3. e3 Nf6 4. Bb5 d6 5. Ne2",
    },
    guide: {
      side: "w", gameId: "da8c3f35e6a832ca", piece: "b",
      goal: "Attack e5 from b2.",
      idea: "Start with a bishop on the long diagonal, then use your other bishop to attack the knight defending e5.",
      steps: [
        "Make room on b2 for your bishop while keeping the central pawns flexible.",
        "Attack the e5 pawn along the diagonal through c3 and d4.",
        "Open a path from f1 to b5 so the other bishop can join the attack.",
        "Attack the knight that protects e5. If the d-pawn moves, this knight will be pinned.",
        "Bring the g1 knight out without blocking either bishop. It can head to g3 or c3.",
      ],
    },
  },
  {
    id: "sokolsky", name: "Polish Opening", level: "Hard",
    aliases: ["Sokolsky Opening","Orangutan"],
    source: {
      title: "Wijk aan Zee 1972", white: "Smyslov, Vassily", black: "Adorjan, Andras",
      url: "https://www.pgnmentor.com/events/WijkaanZee1972.pgn",
      moves: "1. b4 e5 2. Bb2 Bxb4 3. Bxe5 Nf6 4. Nf3 O-O 5. e3",
    },
    guide: {
      side: "w", gameId: "5648715a6732b662", piece: "p",
      goal: "Trade a wing pawn for a centre pawn.",
      idea: "The b-pawn tempts Black’s bishop away from home. Your own bishop can use the newly opened diagonal to take e5.",
      steps: [
        "Take space on the queenside and clear b2 for the bishop.",
        "Attack e5. If Black’s bishop takes b4, you can take a central pawn in return.",
        "Take the e-pawn and look along the diagonal towards g7.",
        "Develop towards the centre and support the bishop on e5.",
        "Open the diagonal for your last bishop and control d4.",
      ],
    },
  },
  {
    id: "hungarian-opening", name: "Hungarian Opening", level: "Easy",
    aliases: ["Benko Opening","King’s Fianchetto"],
    source: {
      title: "Amsterdam 1977", white: "Hulak, Krunoslav", black: "Sosonko, Gennadi",
      url: "https://www.pgnmentor.com/events/Amsterdam1977.pgn",
      moves: "1. g3 d5 2. Bg2 e5 3. d3 Nc6 4. Nf3 Nf6 5. O-O",
    },
    guide: {
      side: "w", gameId: "2a1283e8128274c7", piece: "b",
      goal: "Develop the bishop before the knights.",
      idea: "Let Black occupy the centre, then use your bishop and knight to put pressure on the two central pawns.",
      steps: [
        g3,
        "Attack the d5 pawn immediately from the long diagonal.",
        "Control e4 and give your bishop on c1 a way out.",
        "Attack e5 and clear the last square between king and rook.",
        castle,
      ],
    },
  },
  {
    id: "bishops", name: "Bishop’s Opening", level: "Easy",
    source: {
      title: "Biel 2011", white: "Shirov,A", black: "Caruana,F",
      url: "https://www.pgnmentor.com/events/Biel2011.pgn",
      moves: "1. e4 e5 2. Bc4 Nf6 3. d3 c6 4. Nf3 Be7 5. O-O",
    },
    guide: {
      side: "w", gameId: "760e035be73c4401", piece: "b",
      goal: "Aim at f7 before moving a knight.",
      idea: "Start by putting pressure on f7. Support e4 with your d-pawn so your knight can develop and your king can castle.",
      steps: [
        e4,
        bc4,
        "The knight on f6 attacks e4. Defend it with a pawn and open the c1 bishop’s diagonal.",
        nf3,
        castle,
      ],
    },
  },
  {
    id: "center", name: "Centre Game", level: "Easy",
    aliases: ["Center Game"],
    source: {
      title: "Gibraltar 2019 GP", white: "Smith,An", black: "Guichard,P",
      url: "https://www.pgnmentor.com/events/Gibraltar2019.pgn",
      moves: "1. e4 e5 2. d4 exd4 3. Qxd4 Nc6 4. Qe3 Nf6 5. Nc3",
    },
    guide: {
      side: "w", gameId: "b6f8cfe803b1c1d5", piece: "q",
      goal: "Exchange central pawns right away.",
      idea: "Recapture with your queen to open the centre. Expect Black to develop a knight with an attack on your queen.",
      steps: [
        e4,
        earlyD4,
        "Take the pawn with your queen. Check which knight can attack it next.",
        "Retreat from the c6 knight while keeping your queen behind the e4 pawn.",
        "Develop a knight that protects e4 and controls d5.",
      ],
    },
  },
  {
    id: "danish", name: "Danish Gambit", level: "Hard",
    source: {
      title: "Vienna 1908", white: "Mieses, Jacques", black: "Berger, Johann Nepomuk",
      url: "https://www.pgnmentor.com/events/Vienna1908.pgn",
      moves: "1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2",
    },
    guide: {
      side: "w", gameId: "96d15ee44e0f2b04", piece: "b",
      goal: "Give two pawns for two active bishops.",
      idea: "Let Black’s pawn travel all the way to b2. Both your bishops can then attack the kingside from open diagonals.",
      steps: [
        e4,
        earlyD4,
        "Offer your c-pawn to clear the diagonal from b2 to g7.",
        "Leave the pawn on c3 alone for now. Aim your bishop at f7.",
        "Take the pawn on b2. Your bishops now point at g7 and f7. The price is two pawns.",
      ],
    },
  },
  {
    id: "ponziani", name: "Ponziani Opening", level: "Medium",
    source: {
      title: "Soviet Championship 1991", white: "Lukin, Andrei M", black: "Meister, Yakov",
      url: "https://www.pgnmentor.com/events/SovietChamp1991.pgn",
      moves: "1. e4 e5 2. Nf3 Nc6 3. c3 Nf6 4. d4 Nxe4 5. d5",
    },
    guide: {
      side: "w", gameId: "8dee40b086b91d8d", piece: "p",
      goal: "Prepare d4 before moving the bishop.",
      idea: "Use c3 to support d4. If Black grabs your e-pawn, advance with an attack on the c6 knight.",
      steps: [
        e4,
        nf3,
        "Prepare d4 with a pawn so you can take back there without moving your knight.",
        "Challenge e5. Black can take your e4 pawn, so look for a move that gains time.",
        "Chase the c6 knight away from its defence of e5. Your knight on f3 can then take the pawn.",
      ],
    },
  },
  {
    id: "scotch-gambit", name: "Scotch Gambit", level: "Medium",
    source: {
      title: "Netanya 1969", white: "Peretz, Malkiel", black: "Reshevsky, Samuel Herman",
      url: "https://www.pgnmentor.com/events/Netanya1969.pgn",
      moves: "1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Bc4 Bc5 5. O-O",
    },
    guide: {
      side: "w", gameId: "003699e9fcc6b29a", piece: "b",
      goal: "Develop with a pawn still missing.",
      idea: "Black has taken your d-pawn. Use the time you would spend taking back to bring out the bishop and castle.",
      steps: [
        e4,
        nf3,
        earlyD4,
        "Leave the d4 pawn in place for now. The bishop on c4 puts pressure on f7.",
        castle,
      ],
    },
  },
  {
    id: "smith-morra", name: "Smith–Morra Gambit", level: "Hard",
    aliases: ["Sicilian Morra"],
    source: {
      title: "SanAntonio 1972", white: "Smith, Kenneth R", black: "Byrne, Donald",
      url: "https://www.pgnmentor.com/events/SanAntonio1972.pgn",
      moves: "1. e4 c5 2. d4 cxd4 3. c3 dxc3 4. Nxc3 Nc6 5. Nf3",
    },
    guide: {
      side: "w", gameId: "f00e3d7e38e3780d", piece: "n",
      goal: "Open files against the Sicilian.",
      idea: "Offer a second pawn on c3. Recapturing with a knight gives you quick development and clears the c-file for a rook.",
      steps: [
        e4,
        "Challenge the c5 pawn immediately and invite Black to take on d4.",
        "Offer your c-pawn to pull Black’s pawn onto a square your knight can reach.",
        "Take back with the knight. Notice the open c-file and your control of d5.",
        "Cover d4, bring your second knight into play and prepare to castle after moving the bishop.",
      ],
    },
  },
  {
    id: "alapin", name: "Alapin Sicilian", level: "Medium",
    source: {
      title: "World Cup 2009", white: "Smerdon,D", black: "Dominguez Perez,L",
      url: "https://www.pgnmentor.com/events/WorldCup2009.pgn",
      moves: "1. e4 c5 2. c3 Nf6 3. e5 Nd5 4. d4 cxd4 5. cxd4",
    },
    guide: {
      side: "w", gameId: "ae8e07b829e3e260", piece: "p",
      goal: "Use c3 to build a pawn centre.",
      idea: "Prepare d4 with the c-pawn. If Black attacks e4 first, advance with a threat to the knight.",
      steps: [
        e4,
        "Prepare to answer a capture on d4 with a pawn of your own.",
        "Escape the knight’s attack by pushing past it. Now the knight must move.",
        "Support e5 and challenge Black’s c5 pawn.",
        "Take back with the c-pawn. You have two connected central pawns on d4 and e5.",
      ],
    },
  },
  {
    id: "grand-prix", name: "Grand Prix Attack", level: "Hard",
    aliases: ["Sicilian Grand Prix"],
    source: {
      title: "FIDE Championship 1998", white: "Adams, Michael", black: "Anand, Viswanathan",
      url: "https://www.pgnmentor.com/events/FideChamp1998.pgn",
      moves: "1. e4 c5 2. Nc3 Nc6 3. f4 g6 4. Nf3 Bg7 5. Bb5",
    },
    guide: {
      side: "w", gameId: "0ff9f07641c31946", piece: "p",
      goal: "Launch an early f-pawn attack.",
      idea: "Against the Sicilian, play f4 before your knight gets in the way. Aim to advance again once your pieces are ready.",
      steps: [
        e4,
        sicilianNc3,
        "Advance the f-pawn while f3 is clear. You now control e5 with a pawn.",
        "Develop behind your f-pawn. The knight supports e5 and can reach g5.",
        "Challenge Black’s c6 knight, a defender of the central squares d4 and e5.",
      ],
    },
  },
  {
    id: "closed-sicilian", name: "Closed Sicilian", level: "Easy",
    source: {
      title: "World Championship 1966", white: "Spassky, Boris V", black: "Petrosian, Tigran V",
      url: "https://www.pgnmentor.com/events/WorldChamp1966.pgn",
      moves: "1. e4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. d3",
    },
    guide: {
      side: "w", gameId: "24a29808e8baea10", piece: "b",
      goal: "Keep the centre closed with d3.",
      idea: "Build up behind your e-pawn. With no early exchange on d4, you have time to prepare a kingside attack.",
      steps: [
        e4,
        sicilianNc3,
        g3,
        "Bring your bishop to g2 to defend e4 from a distance.",
        "Add another defender to e4 and open the path for the bishop on c1.",
      ],
    },
  },
  {
    id: "advance-french", name: "French Advance", level: "Easy",
    aliases: ["French Defence Advance"],
    source: {
      title: "Candidates 2024", white: "Caruana,F", black: "Praggnanandhaa,R",
      url: "https://www.pgnmentor.com/events/Candidates2024.pgn",
      moves: "1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3",
    },
    guide: {
      side: "w", gameId: "c5108fa9bcc39c27", piece: "p",
      goal: "Build and defend a pawn chain.",
      idea: "Push the e-pawn past Black’s d-pawn to gain space. The d4 pawn supports that advance, so defend it carefully.",
      steps: [
        e4,
        centrePair,
        "Gain space and prevent a black knight from settling on f6.",
        "Black is attacking the base of your chain. Support d4 with the c-pawn.",
        "Black’s knight adds pressure to d4. Bring your own knight out to defend it.",
      ],
    },
  },
  {
    id: "tarrasch-french", name: "French Tarrasch", level: "Medium",
    aliases: ["French Defence Tarrasch"],
    source: {
      title: "World Cup 2023", white: "Azarov,S", black: "Erigaisi,Arjun",
      url: "https://www.pgnmentor.com/events/WorldCup2023.pgn",
      moves: "1. e4 e6 2. d4 d5 3. Nd2 c5 4. exd5 Qxd5 5. Ngf3",
    },
    guide: {
      side: "w", gameId: "392d21d6fd09fc68", piece: "n",
      goal: "Defend e4 without blocking c3.",
      idea: "Use the b1 knight to guard e4 from d2. Your c-pawn stays free, and a bishop on b4 would not pin a knight on c3.",
      steps: [
        e4,
        centrePair,
        "Meet the attack on e4 with your knight. On d2 it leaves c3 open for a pawn.",
        "Trade your attacked pawn for the pawn on d5.",
        "Bring the g1 knight to f3 to protect d4 from Black’s queen and c-pawn.",
      ],
    },
  },
  {
    id: "panov", name: "Panov Attack", level: "Medium",
    aliases: ["Caro-Kann","Panov Botvinnik"],
    source: {
      title: "World Championship 1966", white: "Spassky, Boris V", black: "Petrosian, Tigran V",
      url: "https://www.pgnmentor.com/events/WorldChamp1966.pgn",
      moves: "1. e4 c6 2. d4 d5 3. exd5 cxd5 4. c4 Nf6 5. Nc3",
    },
    guide: {
      side: "w", gameId: "b807ac719628ee7e", piece: "p",
      goal: "Challenge the Caro–Kann with c4.",
      idea: "Exchange on d5, then attack the replacement pawn with c4. You may end up with an isolated d-pawn, so develop quickly.",
      steps: [
        e4,
        centrePair,
        "Trade your e-pawn for the pawn on d5 and draw Black’s c-pawn into the centre.",
        "Challenge that pawn with c4 before Black settles into a defensive setup.",
        "Attack d5 a second time and develop your queenside knight.",
      ],
    },
  },
  {
    id: "exchange-spanish", name: "Ruy Lopez Exchange", level: "Medium",
    aliases: ["Spanish Exchange"],
    source: {
      title: "World Championship 2007", white: "Svidler,P", black: "Aronian,L",
      url: "https://www.pgnmentor.com/events/WorldChamp2007.pgn",
      moves: "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6 5. O-O",
    },
    guide: {
      side: "w", gameId: "7208258f2e07c6c9", piece: "b",
      goal: "Give up a bishop to double pawns.",
      idea: "Exchange on c6 to leave Black with two c-pawns. Black keeps both bishops, so pay attention to open diagonals.",
      steps: [
        e4,
        nf3,
        "Aim your bishop at the knight that guards e5.",
        "Trade the bishop for the knight. Black will need a pawn to take back on c6.",
        castle,
      ],
    },
  },
  {
    id: "goring", name: "Göring Gambit", level: "Hard",
    source: {
      title: "Leningrad 1977", white: "Mariotti, Sergio", black: "Smejkal, Jan",
      url: "https://www.pgnmentor.com/events/Leningrad1977.pgn",
      moves: "1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. c3 dxc3 5. Nxc3",
    },
    guide: {
      side: "w", gameId: "eab6f129559ca9f8", piece: "n",
      goal: "Offer a pawn for swift development.",
      idea: "After the Scotch pawn exchange, use c3 to open lines and bring out both knights while Black has developed only one.",
      steps: [
        e4,
        nf3,
        earlyD4,
        "Offer the c-pawn to lure Black’s pawn off d4 and onto c3.",
        "Take back with a developing move. Both your knights now have a say in the centre.",
      ],
    },
  },
  {
    id: "petrov", name: "Petrov Defence", level: "Easy",
    aliases: ["Petroff Defence","Russian Game"],
    source: {
      title: "World Championship 2021", white: "Carlsen,M", black: "Nepomniachtchi,I",
      url: "https://www.pgnmentor.com/events/WorldChamp2021.pgn",
      moves: "1. e4 e5 2. Nf3 Nf6 3. Nxe5 d6 4. Nf3 Nxe4 5. d4 d5",
    },
    guide: {
      side: "b", gameId: "648cde499da77e05", piece: "n",
      goal: "Answer a knight attack with one of your own.",
      idea: "Counterattack e4 when White attacks e5. Chase White’s knight away before taking the pawn back.",
      steps: [
        e5,
        counterKnight,
        "Force the knight off e5 before recapturing. The pawn on d6 attacks it.",
        "Now that White’s knight has retreated, take the pawn on e4.",
        "Protect your advanced knight with a pawn and match White’s central space.",
      ],
    },
  },
  {
    id: "pirc", name: "Pirc Defence", level: "Medium",
    source: {
      title: "Medias 2011", white: "Karjakin,Sergey", black: "Ivanchuk,V",
      url: "https://www.pgnmentor.com/events/Medias2011.pgn",
      moves: "1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. f4 Bg7 5. Nf3 O-O",
    },
    guide: {
      side: "b", gameId: "1581dcdb00f72aab", piece: "b",
      goal: "Challenge a big centre from g7.",
      idea: "Let White advance in the centre while you set up your bishop on g7. Castle before deciding where to strike.",
      steps: [
        "Control e5 and keep both e5 and c5 available as future pawn advances.",
        "Attack e4 and make White spend time defending it.",
        blackG6,
        "Set up the bishop behind your knight. When the knight moves, the bishop will bear down on d4.",
        castle,
      ],
    },
  },
  {
    id: "modern", name: "Modern Defence", level: "Medium",
    source: {
      title: "Soviet Championship 1991", white: "Maljutin, Evgeni", black: "Rashkovsky, Nukhim N",
      url: "https://www.pgnmentor.com/events/SovietChamp1991.pgn",
      moves: "1. e4 g6 2. d4 Bg7 3. Nc3 d6 4. Be3 c6 5. Qd2 b5",
    },
    guide: {
      side: "b", gameId: "ab7eb24eabd287fb", piece: "b",
      goal: "Keep the long diagonal clear.",
      idea: "Bring out your bishop before committing the g8 knight. Against White’s queenside buildup, gain space with your b-pawn.",
      steps: [
        blackG6,
        "Attack the d4 pawn along the long diagonal before putting a knight in the way.",
        "Control e5 and make space for your bishop on c8.",
        "Prepare b5 with a supporting pawn and take the d5 square under control.",
        "Gain queenside space and threaten to chase the c3 knight with b4.",
      ],
    },
  },
  {
    id: "alekhine", name: "Alekhine Defence", level: "Hard",
    source: {
      title: "World Championship 1972", white: "Spassky, Boris V", black: "Fischer, Robert James",
      url: "https://www.pgnmentor.com/events/WorldChamp1972.pgn",
      moves: "1. e4 Nf6 2. e5 Nd5 3. d4 d6 4. Nf3 Bg4 5. Be2 e6",
    },
    guide: {
      side: "b", gameId: "48978fe877fc82e6", piece: "n",
      goal: "Draw White’s pawns forward.",
      idea: "Invite the e-pawn to chase your knight. Once White occupies space with pawns, look for targets at the front of the chain.",
      steps: [
        "Attack the e4 pawn immediately. Expect it to advance against your knight.",
        "Step into the centre and attack the c3 and e3 squares.",
        "Challenge the pawn that chased your knight. White must decide how to support e5.",
        "Pin the f3 knight to the queen. That knight was helping to hold e5.",
        "Support the knight on d5 and open a path for your other bishop.",
      ],
    },
  },
  {
    id: "owen", name: "Owen’s Defence", level: "Medium",
    source: {
      title: "FIDE Championship 2000", white: "Grischuk,A", black: "Lima,Da",
      url: "https://www.pgnmentor.com/events/FideChamp2000.pgn",
      moves: "1. e4 b6 2. d4 Bb7 3. Bd3 e6 4. Nf3 c5 5. c3 Nf6",
    },
    guide: {
      side: "b", gameId: "e9d431f146139b24", piece: "b",
      goal: "Attack e4 from b7.",
      idea: "Use a long diagonal to attack the e-pawn. Then challenge White’s other central pawn with c5.",
      steps: [
        "Clear b7 for your bishop without committing the central pawns.",
        "Attack e4 from b7. White will have to spend a move protecting it.",
        "Control d5 and clear the way for the f8 bishop.",
        "Attack d4 from the side while your bishop keeps an eye on e4.",
        "Add a second attack on e4. Look for ways to move or exchange its defenders.",
      ],
    },
  },
  {
    id: "nimzowitsch", name: "Nimzowitsch Defence", level: "Hard",
    aliases: ["Nimzovich Defence"],
    source: {
      title: "Trencianske 1949", white: "Sefc, Jan", black: "Rossolimo, Nicolas",
      url: "https://www.pgnmentor.com/events/Trencianske1949.pgn",
      moves: "1. e4 Nc6 2. d4 d5 3. e5 Bf5 4. c3 e6 5. Bd3 Nge7",
    },
    guide: {
      side: "b", gameId: "180cff7134a661ee", piece: "n",
      goal: "Bring a knight out before your pawns.",
      idea: "Develop a knight to pressure d4. After White advances e5, get your light-squared bishop out before closing its diagonal.",
      steps: [
        "Control d4 and e5 immediately with the knight on c6.",
        "Attack e4 with your d-pawn now that White has two pawns in the centre.",
        "Develop the bishop outside the pawn chain. It will watch the square d3.",
        "Protect both d5 and the bishop on f5 while opening the f8 bishop’s diagonal.",
        "Bring out the g8 knight to defend the bishop that White just attacked.",
      ],
    },
  },
  {
    id: "two-knights", name: "Two Knights Defence", level: "Hard",
    source: {
      title: "World Championship 1892", white: "Steinitz, William", black: "Chigorin, Mikhail",
      url: "https://www.pgnmentor.com/events/WorldChamp1892.pgn",
      moves: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5",
    },
    guide: {
      side: "b", gameId: "7cdd23fd053cf729", piece: "n",
      goal: "Counterattack when f7 comes under fire.",
      idea: "White’s knight and bishop can gang up on f7. Block the bishop’s diagonal and then chase it with a knight.",
      steps: [
        e5,
        defendE5,
        counterKnight,
        "Block the bishop on c4 from reaching f7. White’s knight now attacks f7 alone.",
        "Attack the bishop with your c6 knight. The white pawn on d5 still blocks the bishop’s path to f7.",
      ],
    },
  },
  {
    id: "hungarian", name: "Hungarian Defence", level: "Easy",
    source: {
      title: "Hastings 1981", white: "Taulbut, Shaun M", black: "Smyslov, Vassily",
      url: "https://www.pgnmentor.com/events/Hastings1981.pgn",
      moves: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Be7 4. d4 d6 5. dxe5 dxe5",
    },
    guide: {
      side: "b", gameId: "11194ba2e987ed44", piece: "b",
      goal: "Prepare to castle against the Italian.",
      idea: "Place your bishop on e7 to cover g5, where White’s knight could otherwise join the attack on f7.",
      steps: [
        e5,
        defendE5,
        "Cover g5 with your bishop and clear f8 for castling.",
        "White’s pawn attacks e5. Add a pawn defender on d6.",
        "Recapture with the pawn. Your knight on c6 protects the new pawn on e5.",
      ],
    },
  },
  {
    id: "berlin", name: "Berlin Defence", level: "Medium",
    source: {
      title: "World Championship 2014", white: "Carlsen, Magnus", black: "Anand, Viswanathan",
      url: "https://www.pgnmentor.com/events/WorldChamp2014.pgn",
      moves: "1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O Nxe4 5. d4 Nd6",
    },
    guide: {
      side: "b", gameId: "d8297fb4d4a6c6e2", piece: "k",
      goal: "Counterattack the Ruy Lopez.",
      idea: "When the bishop attacks your c6 knight, look at White’s undefended e-pawn. Your other knight can put it under pressure.",
      steps: [
        e5,
        defendE5,
        counterKnight,
        "White has castled. Take the e4 pawn, but be ready to move your knight again.",
        "Retreat the knight with an attack on the bishop on b5. Your knight also protects e5.",
      ],
    },
  },
  {
    id: "schliemann", name: "Schliemann Defence", level: "Hard",
    aliases: ["Jaenisch Gambit"],
    source: {
      title: "Medias 2011", white: "Karjakin,Sergey", black: "Nisipeanu,LD",
      url: "https://www.pgnmentor.com/events/Medias2011.pgn",
      moves: "1. e4 e5 2. Nf3 Nc6 3. Bb5 f5 4. Nc3 fxe4 5. Nxe4 d5",
    },
    guide: {
      side: "b", gameId: "7064ba752fd510cf", piece: "p",
      goal: "Fight the Spanish bishop with f5.",
      idea: "Attack e4 with a flank pawn. If a knight recaptures, use d5 to hit that knight and gain space.",
      steps: [
        e5,
        defendE5,
        "Offer your f-pawn to challenge White’s e-pawn. This opens lines near your own king.",
        "Remove White’s central pawn and invite the c3 knight onto e4.",
        "Attack that knight with your d-pawn. The push also opens the way for your c8 bishop.",
      ],
    },
  },
  {
    id: "qga", name: "Queen’s Gambit Accepted", level: "Easy",
    aliases: ["QGA"],
    source: {
      title: "World Championship 1963", white: "Botvinnik, Mikhail", black: "Petrosian, Tigran V",
      url: "https://www.pgnmentor.com/events/WorldChamp1963.pgn",
      moves: "1. d4 d5 2. c4 dxc4 3. Nf3 Nf6 4. e3 e6 5. Bxc4 c5",
    },
    guide: {
      side: "b", gameId: "46faf627dd08731e", piece: "p",
      goal: "Take on c4 and strike back with c5.",
      idea: "Accept the offered pawn, then let White recover it while you develop. Use your own c-pawn to attack the centre.",
      steps: [
        d5,
        "Take the offered pawn. You give up your central foothold to make White spend time getting the pawn back.",
        nf6,
        "Prepare c5 and open a diagonal for your bishop on f8.",
        "White has recovered the pawn. Challenge d4 right away with your own c-pawn.",
      ],
    },
  },
  {
    id: "semi-slav", name: "Semi-Slav Defence", level: "Medium",
    source: {
      title: "World Championship 2008", white: "Kramnik,V", black: "Anand,V",
      url: "https://www.pgnmentor.com/events/WorldChamp2008.pgn",
      moves: "1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 e6 5. e3 Nbd7",
    },
    guide: {
      side: "b", gameId: "657398ff5fdcbb35", piece: "p",
      goal: "Reinforce d5 from both sides.",
      idea: "Anchor your d-pawn with pawns on c6 and e6. Your bishop on c8 has less room, so plan a way to free it later.",
      steps: [
        d5,
        slavC6,
        nf6,
        "Complete the triangle. Both neighbouring pawns now support d5.",
        "Use the b8 knight to support a future push to e5 or c5.",
      ],
    },
  },
  {
    id: "tarrasch", name: "Tarrasch Defence", level: "Medium",
    source: {
      title: "World Championship B 1910", white: "Lasker, Emanuel", black: "Janowsky, Dawid Markelowicz",
      url: "https://www.pgnmentor.com/events/WorldChamp1910b.pgn",
      moves: "1. d4 d5 2. c4 e6 3. Nc3 c5 4. cxd5 exd5 5. Nf3 Nc6",
    },
    guide: {
      side: "b", gameId: "7e5089b6d86b463d", piece: "p",
      goal: "Strike at d4 with an early c5.",
      idea: "Meet the Queen’s Gambit with a counterattack. If exchanges leave your d-pawn isolated, use the open lines to keep your pieces active.",
      steps: [
        d5,
        decline,
        "Attack d4 while White is still putting pressure on d5.",
        "Take back with the e-pawn. Your bishops now have open diagonals on both sides.",
        "Bring the knight to c6 to add another attack on d4.",
      ],
    },
  },
  {
    id: "chigorin", name: "Chigorin Defence", level: "Medium",
    source: {
      title: "Ostende 1905", white: "Leonhardt, Paul Saladin", black: "Chigorin, Mikhail",
      url: "https://www.pgnmentor.com/events/Ostende1905.pgn",
      moves: "1. d4 d5 2. c4 Nc6 3. Nf3 Bg4 4. e3 e6 5. Nc3 Bb4",
    },
    guide: {
      side: "b", gameId: "a3b4df79315738dd", piece: "n",
      goal: "Use pieces to challenge d4.",
      idea: "The knight on c6 blocks your c-pawn but attacks d4 immediately. Use your bishops to pin White’s knights.",
      steps: [
        d5,
        "Attack d4 with a knight. Notice that you can no longer play c5 in one move.",
        "Pin the f3 knight to the queen, making it harder for the knight to move.",
        "Support d5 and open the diagonal from f8 to b4.",
        "Pin the other knight to the king. Both bishops now restrict White’s knights.",
      ],
    },
  },
  {
    id: "albin", name: "Albin Countergambit", level: "Hard",
    source: {
      title: "Interzonal A 1982", white: "Browne, Walter S", black: "Mestel, A Jonathan",
      url: "https://www.pgnmentor.com/events/Interzonal1982a.pgn",
      moves: "1. d4 d5 2. c4 e5 3. dxe5 d4 4. Nf3 Nc6 5. Nbd2 Bg4",
    },
    guide: {
      side: "b", gameId: "37d52b1c2e338a5d", piece: "p",
      goal: "Offer a pawn to reach d4.",
      idea: "When White accepts your offer, push the other pawn deep into White’s position. Develop quickly to keep it there.",
      steps: [
        d5,
        "Offer the e-pawn in return for a chance to push your d-pawn past White’s centre.",
        "Plant the pawn on d4. It takes c3 and e3 away from White’s pieces.",
        "Support the advanced pawn and attack the extra white pawn on e5.",
        "Put pressure on the f3 knight. It protects the extra pawn on e5.",
      ],
    },
  },
  {
    id: "queens-indian", name: "Queen’s Indian Defence", level: "Medium",
    source: {
      title: "World Championship 2007", white: "Gelfand,B", black: "Morozevich,A",
      url: "https://www.pgnmentor.com/events/WorldChamp2007.pgn",
      moves: "1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Bb7 5. Bg2 Be7",
    },
    guide: {
      side: "b", gameId: "3a40bacc7c7c1828", piece: "b",
      goal: "Control e4 with a bishop and knight.",
      idea: "White’s knight is on f3, so there is no knight on c3 to pin. Develop your bishop on b7 to help control e4 instead.",
      steps: [
        nf6,
        indianE6,
        "Clear b7 for the bishop and support a future c5 push.",
        "Aim the bishop towards e4. Your knight on f6 already watches that square.",
        "Clear the last square between king and rook so you can castle next.",
      ],
    },
  },
  {
    id: "bogo", name: "Bogo-Indian Defence", level: "Medium",
    aliases: ["Bogoljubow"],
    source: {
      title: "Baden-Baden 2019", white: "Keymer,Vincent", black: "Caruana,F",
      url: "https://www.pgnmentor.com/events/Baden2019.pgn",
      moves: "1. d4 Nf6 2. c4 e6 3. Nf3 Bb4+ 4. Bd2 Qe7 5. g3 Nc6",
    },
    guide: {
      side: "b", gameId: "02851d7725846333", piece: "b",
      goal: "Develop with a check on b4.",
      idea: "Use a bishop check to make White block the diagonal. Decide how to support your bishop before choosing a central pawn break.",
      steps: [
        nf6,
        indianE6,
        "Give check along the open diagonal to e1. White needs to block or move the king.",
        "Defend the bishop with your queen. If White trades bishops you can take back.",
        "Develop towards d4 and prepare a possible push to e5.",
      ],
    },
  },
  {
    id: "grunfeld", name: "Grünfeld Defence", level: "Hard",
    source: {
      title: "World Championship 2010", white: "Topalov,V", black: "Anand,V",
      url: "https://www.pgnmentor.com/events/WorldChamp2010.pgn",
      moves: "1. d4 Nf6 2. c4 g6 3. Nc3 d5 4. cxd5 Nxd5 5. e4 Nxc3",
    },
    guide: {
      side: "b", gameId: "eb07cccd693b36cc", piece: "n",
      goal: "Let White build a centre to attack.",
      idea: "Play d5 to provoke exchanges. When White puts two pawns in the centre, challenge them with a bishop on g7 and a later c5.",
      steps: [
        nf6,
        blackG6,
        "Strike at c4 and block White’s plan to occupy e4 comfortably.",
        "Recapture on d5 with the knight. White can chase it by advancing the e-pawn.",
        "Trade the attacked knight for White’s c3 knight. After a pawn recapture, aim your bishop at d4.",
      ],
    },
  },
  {
    id: "benoni", name: "Modern Benoni", level: "Hard",
    source: {
      title: "World Championship 1960", white: "Botvinnik, Mikhail", black: "Tal, Mihail",
      url: "https://www.pgnmentor.com/events/WorldChamp1960.pgn",
      moves: "1. d4 Nf6 2. c4 c5 3. d5 e6 4. Nc3 exd5 5. cxd5 d6",
    },
    guide: {
      side: "b", gameId: "f227d6b06d27c7af", piece: "p",
      goal: "Create an uneven pawn structure.",
      idea: "Exchange your e-pawn for White’s d-pawn. White gains space in the centre, while you keep an extra pawn on the queenside.",
      steps: [
        nf6,
        benoniC5,
        "Attack the advanced d5 pawn before White can consolidate.",
        "Exchange on d5. If the c-pawn recaptures, White will have no c-pawn to slow your queenside pawns.",
        "Prevent White from pushing d6 and control e5. Your c5 pawn is now protected too.",
      ],
    },
  },
  {
    id: "benko", name: "Benko Gambit", level: "Hard",
    aliases: ["Volga Gambit"],
    source: {
      title: "FIDE Championship 2004", white: "Kasimdzhanov,R", black: "Ramirez,Al",
      url: "https://www.pgnmentor.com/events/FideChamp2004.pgn",
      moves: "1. d4 Nf6 2. c4 c5 3. d5 b5 4. cxb5 a6 5. bxa6 Bxa6",
    },
    guide: {
      side: "b", gameId: "115867bd9c9536d0", piece: "p",
      goal: "Open two files for your rooks.",
      idea: "Sacrifice a queenside pawn to clear the a- and b-files. Your rooks can later pressure the pawns White still has there.",
      steps: [
        nf6,
        benoniC5,
        "Offer the b-pawn to pull White’s c-pawn away from d5.",
        "Offer the a-pawn too. Taking it will clear both files for your rooks.",
        "Take back with the bishop. You are a pawn down, but your bishop attacks f1 and your queenside files are clear.",
      ],
    },
  },
  {
    id: "budapest", name: "Budapest Gambit", level: "Hard",
    source: {
      title: "Wijk aan Zee 2014", white: "Gelfand,B", black: "Rapport,R",
      url: "https://www.pgnmentor.com/events/WijkaanZee2014.pgn",
      moves: "1. d4 Nf6 2. c4 e5 3. dxe5 Ng4 4. Nf3 Bc5 5. e3 Nc6",
    },
    guide: {
      side: "b", gameId: "37b3c4f9b38a9f75", piece: "n",
      goal: "Recover a pawn through active play.",
      idea: "Offer the e-pawn to pull White’s d-pawn away. Use the threat to f2 to gain time while attacking the pawn on e5.",
      steps: [
        nf6,
        "Offer a pawn on e5 to draw White’s d-pawn away from the centre.",
        "Move the attacked knight to g4. It targets e5 and the vulnerable f2 pawn.",
        "Aim a second piece at f2. White may have to block this diagonal.",
        "White’s e3 blocks your bishop, so bring another knight into the attack on e5.",
      ],
    },
  },
  {
    id: "dragon", name: "Sicilian Dragon", level: "Hard",
    source: {
      title: "Dusseldorf 2023", white: "Aronian,L", black: "Abdusattorov,Nodirbek",
      url: "https://www.pgnmentor.com/events/Dusseldorf2023.pgn",
      moves: "1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6",
    },
    guide: {
      side: "b", gameId: "6960b87b3e02deb8", piece: "b",
      goal: "Set up a bishop on the long diagonal.",
      idea: "Give your bishop a home on g7. From there it will put pressure on the centre and queenside once your knight moves.",
      steps: [
        sicilianC5,
        sicilianD6,
        sicilianTrade,
        attackE4,
        "Prepare to develop the bishop on g7. Watch for White trying to trade off this important defender.",
      ],
    },
  },
  {
    id: "accelerated", name: "Accelerated Dragon", level: "Medium",
    aliases: ["Sicilian Accelerated Dragon"],
    source: {
      title: "World Cup 2021", white: "Vachier Lagrave,M", black: "Paravyan,D",
      url: "https://www.pgnmentor.com/events/WorldCup2021.pgn",
      moves: "1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 g6 5. Nc3 Bg7",
    },
    guide: {
      side: "b", gameId: "e9d6a963ed42ac18", piece: "b",
      goal: "Keep the option of playing d5 in one turn.",
      idea: "Develop your knight and bishop before touching the d-pawn. If White allows it, push straight to d5 to challenge e4.",
      steps: [
        sicilianC5,
        sicilianNc6,
        sicilianTrade,
        "Prepare a home for the bishop on g7 while keeping the d-pawn on its starting square.",
        "Aim directly at the knight on d4. A later d5 push can open the centre for your pieces.",
      ],
    },
  },
  {
    id: "scheveningen", name: "Sicilian Scheveningen", level: "Hard",
    source: {
      title: "World Cup 2015", white: "Radjabov, Teimour", black: "Svidler, Peter",
      url: "https://www.pgnmentor.com/events/WorldCup2015.pgn",
      moves: "1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e6",
    },
    guide: {
      side: "b", gameId: "1c732407539adc01", piece: "p",
      goal: "Control the centre with d6 and e6.",
      idea: "Build a compact wall of two pawns. Together they cover c5, d5, e5 and f5 while keeping your options open.",
      steps: [
        sicilianC5,
        sicilianD6,
        sicilianTrade,
        attackE4,
        "Pair the e6 pawn with d6. The new pawn guards d5 and f5 and frees the bishop on f8.",
      ],
    },
  },
  {
    id: "kan", name: "Sicilian Kan", level: "Medium",
    source: {
      title: "Gibraltar 2019 GP", white: "Hanley,C", black: "Chinguun,Sumiya",
      url: "https://www.pgnmentor.com/events/Gibraltar2019.pgn",
      moves: "1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 a6 5. Nc3 Qc7",
    },
    guide: {
      side: "b", gameId: "9a67336c1f7ea8dd", piece: "q",
      goal: "Keep the knights flexible with a6.",
      idea: "Control b5 before committing a knight. The queen can then use c7 without a white knight jumping to b5 to attack it.",
      steps: [
        sicilianC5,
        "Cover d5 and open a diagonal for your bishop on f8.",
        sicilianTrade,
        "Take b5 away from White’s knight and prepare to gain space on the queenside.",
        "Put your queen on the half-open c-file. It looks diagonally towards h2 and keeps a close eye on c4.",
      ],
    },
  },
  {
    id: "sveshnikov", name: "Sicilian Sveshnikov", level: "Hard",
    source: {
      title: "World Championship 2018", white: "Caruana, Fabiano", black: "Carlsen, Magnus",
      url: "https://www.pgnmentor.com/events/WorldChamp2018.pgn",
      moves: "1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5",
    },
    guide: {
      side: "b", gameId: "082fe9215df86574", piece: "p",
      goal: "Chase the knight and concede d5.",
      idea: "Push e5 to drive the knight from d4. In return, White gets a square on d5 that neither of your neighbouring pawns can attack.",
      steps: [
        sicilianC5,
        sicilianNc6,
        sicilianTrade,
        attackE4,
        "Chase the knight on d4. Notice that the c-pawn is gone and the e-pawn can no longer cover d5.",
      ],
    },
  },
];
