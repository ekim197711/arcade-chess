export type LessonTurn = {
  prompt: string;
  hint: string;
  answers: string[];
  reply?: string;
};

export type LessonExercise = {
  position?: string;
  takeaway: string;
  turns: LessonTurn[];
};

export type ChessLesson = {
  id: string;
  title: string;
  description: string;
  exercises: LessonExercise[];
};

type LessonUnit = { title: string; lessons: ChessLesson[] };

function turn(prompt: string, hint: string, answer: string | string[], reply?: string): LessonTurn {
  return { prompt, hint, answers: Array.isArray(answer) ? answer : [answer], reply };
}

function exercise(position: LessonExercise["position"], takeaway: string, ...turns: LessonTurn[]): LessonExercise {
  return { position, takeaway, turns };
}

export const CHESS_LESSONS: LessonUnit[] = [
  {
    title: "First moves",
    lessons: [
      {
        id: "board-and-pawns", title: "The board and pawns",
        description: "White moves first, then players alternate. A square is named by its file (a–h) and rank (1–8). Each side starts with eight pawns, with the queen on a square of her own color.",
        exercises: [
          exercise(undefined, "A pawn can move two squares on its first move if both squares ahead are empty.",
            turn("Move the pawn in front of White’s king two squares forward.", "Select e2, then e4.", "e4")),
          exercise("4k3/8/3p4/4P3/8/8/8/4K3 w - - 0 1", "Pawns move straight into empty squares and normally capture one square diagonally forward.",
            turn("Capture the black pawn with your white pawn.", "Move from e5 to d6.", "exd6")),
        ],
      },
      {
        id: "rook-and-bishop", title: "Rooks and bishops",
        description: "Rooks slide along ranks and files. Bishops slide diagonally and stay on one square color. Neither can jump over pieces.",
        exercises: [
          exercise("4k3/8/p7/8/8/8/R7/4K3 w - - 0 1", "The rook followed the a-file and replaced the pawn it captured.",
            turn("Capture the pawn with your rook.", "Follow the a-file from a2 to a6.", "Rxa6")),
          exercise("4k3/8/7p/8/8/8/3B4/4K3 w - - 0 1", "The bishop traveled four squares along a single diagonal.",
            turn("Capture the pawn with your bishop.", "Follow the diagonal from d2 through e3, f4 and g5.", "Bxh6")),
        ],
      },
      {
        id: "knight-and-queen", title: "Knights and queens",
        description: "A knight jumps in an L shape, two squares in one direction and one at a right angle. A queen slides along ranks, files and diagonals.",
        exercises: [
          exercise(undefined, "The knight can develop even while the pawn in front of it is still on its starting square.",
            turn("Bring the knight on g1 to f3.", "The pawns on the second rank cannot block the knight’s jump.", "Nf3")),
          exercise("4k3/8/8/8/4p2p/8/8/3KQ3 w - - 0 1", "The queen captured along a diagonal. From h4 she also attacks the pawn on e4 along the rank.",
            turn("Use your queen to capture the pawn on h4.", "Trace the diagonal from e1 through f2 and g3.", "Qxh4")),
        ],
      },
      {
        id: "the-king", title: "The king and safe squares",
        description: "The king usually moves one square in any direction. A king can capture an unprotected enemy piece, but it can never move into check.",
        exercises: [
          exercise("4k3/4P3/8/8/8/8/8/4K3 b - - 0 1", "Black’s king could capture on e7 because no white piece protected that square.",
            turn("Play as Black and capture the white pawn safely.", "Move the king from e8 to e7.", "Kxe7")),
          exercise("k7/8/8/8/8/8/5r2/4K3 w - - 0 1", "The rook guards the second rank and the f-file. Moving to d1 keeps the king safe.",
            turn("Move your king to its only safe square without capturing.", "Look for a square outside both lines of the rook’s attack.", "Kd1")),
        ],
      },
    ],
  },
  {
    title: "Rules & checkmate",
    lessons: [
      {
        id: "check-and-mate", title: "Check and checkmate",
        description: "An attacked king is in check. Escape by moving the king, capturing the attacker or blocking a sliding attack. If there’s no legal escape, it’s checkmate.",
        exercises: [
          exercise("k3r3/8/8/8/8/8/2B5/4K3 w - - 0 1", "The bishop blocked the e-file, so the rook no longer attacks the king.",
            turn("Block the check with your bishop.", "Place the bishop between the rook on e8 and your king.", "Be4+")),
          exercise("7k/8/5KQ1/8/8/8/8/8 w - - 0 1", "The queen checks from g7. White’s king protects her, and she covers both escape squares.",
            turn("Use your queen to deliver checkmate from the seventh rank.", "Put the queen next to the black king where your king can protect it.", "Qg7#")),
        ],
      },
      {
        id: "castling", title: "Castling",
        description: "Castling moves your king two squares toward its rook. That rook crosses over beside it. Both pieces must be unmoved, the path empty, and the king cannot start in, cross through or land in check.",
        exercises: [
          exercise("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "On kingside castling, the king goes to g1 and the rook goes to f1. The notation is O-O.",
            turn("Castle kingside by moving the white king two squares.", "Select e1 and then g1.", "O-O")),
          exercise("r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1", "On Black’s queenside, the king goes to c8 and the rook goes to d8. The notation is O-O-O.",
            turn("Play as Black and castle queenside.", "Move the king toward the a-file rook, from e8 to c8.", "O-O-O")),
        ],
      },
      {
        id: "special-pawn-moves", title: "En passant and promotion",
        description: "En passant is available immediately after an adjacent enemy pawn advances two squares past yours. A pawn that reaches the far rank must become a queen, rook, bishop or knight.",
        exercises: [
          exercise("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2", "The black pawn just played d7–d5. Your pawn landed on d6 and removed the pawn from d5.",
            turn("Capture Black’s d-pawn en passant.", "Move the pawn on e5 as if Black had stopped on d6.", "exd6")),
          exercise("8/P7/7k/8/8/8/8/4K3 w - - 0 1", "A queen usually provides the greatest reach. The new piece can move as soon as its side is next to play.",
            turn("Promote your pawn to a queen.", "Move a7 to a8 and choose Queen.", "a8=Q")),
        ],
      },
      {
        id: "draws", title: "Stalemate and draws",
        description: "Stalemate is a draw when the player to move has no legal move and is out of check. Draws can also arise through repetition, a long stretch without pawns moving or captures, or a position where mate is impossible.",
        exercises: [
          exercise("7k/8/4QK2/8/8/8/8/8 w - - 0 1", "After Qf7 the king on h8 is safe on its square but cannot move to g8, g7 or h7. That’s stalemate.",
            turn("Put the queen on f7 to see how an accidental stalemate happens.", "Slide one square diagonally from e6 to f7.", "Qf7")),
          exercise("7k/8/5KQ1/8/8/8/8/8 w - - 0 1", "Qg7 checks the king, so leaving it with no escape wins the game.",
            turn("Checkmate instead of stalemating. Deliver a protected check.", "The king on f6 protects g7.", "Qg7#")),
        ],
      },
    ],
  },
  {
    title: "Openings & tactics",
    lessons: [
      {
        id: "opening-principles", title: "Center, development and safety",
        description: "Use the first moves to contest the center, bring pieces off the back rank and get your king to safety. This Italian Game example puts all three ideas to work.",
        exercises: [
          exercise(undefined, "White placed a pawn in the center, developed two pieces and castled. The rook now stands on f1.",
            turn("Use the king’s pawn to seize central space.", "Advance from e2 to e4.", "e4", "e5"),
            turn("Develop the kingside knight and attack e5.", "The knight on g1 can reach f3.", "Nf3", "Nc6"),
            turn("Develop your kingside bishop toward Black’s f7 pawn.", "Look down the diagonal starting at f1.", "Bc4", "Bc5"),
            turn("Castle to shelter your king.", "Move e1 to g1.", "O-O")),
        ],
      },
      {
        id: "forks", title: "Forks",
        description: "A fork attacks two targets with one piece. A fork that gives check forces the opponent to deal with the king first.",
        exercises: [
          exercise("4k3/8/8/5N2/4q3/8/8/6K1 w - - 0 1", "The knight checks from d6 and attacks the queen on e4 once the king moves.",
            turn("Find a knight check that also attacks Black’s queen.", "Look for a move that attacks e8 and e4 from the same square.", "Nd6+")),
          exercise("4k3/8/3n1b2/8/3PP3/8/8/4K3 w - - 0 1", "From e5 the pawn attacks d6 and f6. The d4 pawn can recapture if either piece takes on e5.",
            turn("Use a pawn to fork the knight and bishop.", "Can the e-pawn reach a square between the two pieces?", "e5")),
        ],
      },
      {
        id: "pins-and-skewers", title: "Pins and skewers",
        description: "A pin restricts a piece because moving it would expose a more valuable target. A skewer drives away the more valuable piece and exposes the one behind it.",
        exercises: [
          exercise("4k3/3n4/8/8/2B5/8/8/4K3 w - - 0 1", "With the bishop on b5, the knight cannot move because doing so would expose its king.",
            turn("Pin the knight to its king with your bishop.", "Line up b5, d7 and e8 on the same diagonal.", "Bb5")),
          exercise("4q3/8/4k3/8/8/8/8/R6K w - - 0 1", "The king had to step off the e-file, exposing the queen to the rook.",
            turn("Check along the e-file to skewer Black’s queen.", "The rook can slide from a1 to e1.", "Re1+", "Kd6"),
            turn("Take the exposed queen.", "Stay on the e-file.", "Rxe8")),
        ],
      },
      {
        id: "discovered-attacks", title: "Discovered checks and back-rank mates",
        description: "Moving one piece can uncover a check by another. When the opposing king’s own pieces block its escape, look for a rook or queen check along the back rank.",
        exercises: [
          exercise("4k3/8/8/7q/8/8/4B3/4R1K1 w - - 0 1", "The bishop took the queen and uncovered a rook check on the e-file.",
            turn("Capture the queen while uncovering check.", "Trace the diagonal from your bishop to h5.", "Bxh5+")),
          exercise("6k1/5ppp/8/8/8/8/6PP/4R1K1 w - - 0 1", "The pawns trapped Black’s king on the back rank, so the rook’s check was mate.",
            turn("Find the back-rank mate before Black can give the king an escape square.", "Use the open e-file.", "Re8#")),
        ],
      },
    ],
  },
  {
    title: "Escape from traps and gambits",
    lessons: [
      {
        id: "scholars-mate-defense", title: "Stop Scholar’s Mate",
        description: "When a queen comes out early, check what it attacks. A bishop on c4 and a queen on h5 or f3 can combine for mate on f7.",
        exercises: [
          // 1. e4 e5 2. Qh5 Nc6 3. Bc4
          exercise("r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3",
            "The g-pawn cut off the queen’s diagonal. When the queen switched to f3, the knight blocked the new route to f7 and developed at the same time.",
            turn("Block the queen’s route to f7 while attacking the queen.", "The diagonal from h5 to f7 passes through g6.", "g6", "Qf3"),
            turn("Develop a piece that blocks the queen’s new route to f7.", "The queen on f3 needs the f-file. Put a knight on f6.", "Nf6")),
          // 1. e4 e5 2. Qh5
          exercise("rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 1 2",
            "Nc6 protects e5. Chasing the queen with g6 here would allow Qxe5+, checking the king and attacking the rook on h8.",
            turn("White’s bishop is still home. Which pawn does the queen already threaten, and how can you defend it by developing?", "The queenside knight can guard e5 from c6.", "Nc6")),
        ],
      },
      {
        id: "poisoned-captures", title: "Spot a poisoned capture",
        description: "Before taking an undefended pawn or queen, look at your opponent’s next checks. In the Blackburne Shilling Gambit and Legal’s trap, the obvious capture opens an attack.",
        exercises: [
          // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4
          exercise("r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
            "Trading on d4 removes the knight and lets you castle. Grabbing e5 would let Black reply Qg5, attacking both the knight on e5 and the pawn on g2.",
            turn("Remove Black’s advanced knight before it can join the attack.", "Your knight on f3 can trade on d4.", "Nxd4", "exd4"),
            turn("Put your king safely behind its pawns.", "The path to g1 is clear.", "O-O")),
          // 1. e4 e5 2. Nf3 Nc6 3. Bc4 d6 4. Nc3 Bg4 5. h3 Bh5 6. Nxe5
          exercise("r2qkbnr/ppp2ppp/2np4/4N2b/2B1P3/2N4P/PPPP1PP1/R1BQK2R b KQkq - 0 6",
            "Taking the queen would allow Bxf7+, Ke7, Nd5#. Capturing the knight first removes the threat and lets you recover the bishop by taking White’s bishop on c4.",
            turn("White left the queen hanging. Which capture removes a key attacker instead?", "The knight on e5 can take on f7. Capture it with your c6 knight.", "Nxe5", "Qxh5"),
            turn("Recover the minor piece White took.", "Your knight on e5 attacks the bishop on c4.", "Nxc4")),
        ],
      },
      {
        id: "englund-gambit-escape", title: "Escape the Englund Gambit trap",
        description: "In this Englund Gambit line, Black’s queen checks from b4 and attacks b2. Get out of check, then develop with tempo so the queen cannot keep taking pawns and pieces.",
        exercises: [
          // 1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+
          exercise("r1b1kbnr/pppp1ppp/2n5/4P3/1q3B2/5N2/PPP1PPPP/RN1QKB1R w KQkq - 5 5",
            "Bd2 blocks the check and attacks the queen. After Qxb2, Nc3 frees the a1 rook to attack along the b-file and the bishop on d2 guards the knight.",
            turn("Block the check with a bishop and attack the queen at the same time.", "The bishop on f4 can reach d2, on the queen’s checking diagonal.", "Bd2", "Qxb2"),
            turn("Develop the queenside knight so the rook can reach b1.", "Move the b1 knight toward the center. The bishop guards c3.", "Nc3")),
          // After 5. Bd2 Qxb2 6. Nc3 Bb4
          exercise("r1b1k1nr/pppp1ppp/2n5/4P3/1b6/2N2N2/PqPBPPPP/R2QKB1R w KQkq - 2 7",
            "The rook attacks the queen on b2. That makes Black handle its own threat before it can exploit the pin on c3.",
            turn("Attack the exposed queen with tempo.", "The knight has already cleared b1 for the rook.", "Rb1")),
        ],
      },
      {
        id: "return-gambit-material", title: "Give a pawn back for activity",
        description: "Accepting a gambit can leave an opponent ahead in development. Returning the material can buy time to develop or challenge the center.",
        exercises: [
          // 1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2
          exercise("rnbqkbnr/pppp1ppp/8/8/2B1P3/8/PB3PPP/RN1QK1NR b KQkq - 0 5",
            "In the Danish Gambit, d5 gives back a pawn, interrupts the bishop’s line to f7, and lets Nf6 attack both d5 and e4.",
            turn("Interrupt the bishop’s attack on f7 with a central pawn break.", "Use the two-square advance from d7 to d5.", "d5", "Bxd5"),
            turn("Develop a knight that attacks both the bishop on d5 and the pawn on e4.", "The kingside knight can do both from f6.", "Nf6")),
          // 1. d4 d5 2. c4 dxc4 3. Nf3
          exercise("rnbqkbnr/ppp1pppp/8/8/2pP4/5N2/PP2PPPP/RNBQKB1R b KQkq - 1 3",
            "Black let White recapture on c4 in the Queen’s Gambit Accepted. Black now has a developed knight, an open path for the king’s bishop, and pressure on d4.",
            turn("Develop your kingside knight while White prepares to recover the c4 pawn.", "Develop to f6 to help control the center.", "Nf6", "e3"),
            turn("Open a diagonal for the f8 bishop.", "Move the e-pawn one square.", "e6", "Bxc4"),
            turn("Challenge White’s pawn on d4 with a pawn break.", "The pawn on c7 can move two squares.", "c5")),
        ],
      },
      {
        id: "decline-and-counter", title: "Decline or counter a gambit",
        description: "Before accepting a pawn, decide which side gains time and open lines. You can keep a useful piece active by retreating, or respond in the center with a countergambit.",
        exercises: [
          // 1. e4 e5 2. f4
          exercise("rnbqkbnr/pppp1ppp/8/4p3/4PP2/8/PPPP2PP/RNBQKBNR b KQkq - 0 2",
            "Falkbeer’s countergambit meets the King’s Gambit by offering a central pawn. The follow-up e4 takes space and keeps the g1 knight from developing safely to f3.",
            turn("Challenge White in the center without capturing the f4 pawn.", "Offer your d-pawn to White’s e4 pawn.", "d5", "exd5"),
            turn("Advance your remaining central pawn to restrict White’s kingside knight.", "Which pawn can move forward to attack f3?", "e4")),
          // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4
          exercise("r1bqk1nr/pppp1ppp/2n5/2b1p3/1PB1P3/5N2/P1PP1PPP/RNBQK2R b KQkq - 0 4",
            "Bb6 declines the Evans Gambit without losing the bishop’s line toward f2. The move a6 creates a retreat on a7 if White advances the a-pawn again.",
            turn("Decline the gambit while keeping your bishop on the diagonal toward f2.", "Retreat the c5 bishop one square along that diagonal.", "Bb6", "a4"),
            turn("Make a retreat square for the bishop in case White plays a5.", "Clear a7 by moving the pawn one square.", "a6")),
        ],
      },
    ],
  },
  {
    title: "Use traps and gambits",
    lessons: [
      {
        id: "use-scholars-mate", title: "Punish an exposed f7",
        description: "Scholar’s Mate uses a queen and bishop to attack f7, which only Black’s king defends at the start. If Black covers f7, develop your other pieces and watch for attacks on your queen.",
        exercises: [
          // 1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6
          exercise("r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
            "Black’s knight attacked the queen but left f7 exposed. The bishop on c4 protects the queen on f7, and the king has no safe move.",
            turn("Use your queen to deliver checkmate before the knight can capture it.", "Follow the diagonal from h5 to f7.", "Qxf7#")),
        ],
      },
      {
        id: "use-legals-trap", title: "Finish Legal’s trap",
        description: "When Black takes the offered queen in this position, White can mate with two knights and a bishop. Before offering material, calculate the forcing line and check what happens if your opponent declines.",
        exercises: [
          // 1. e4 e5 2. Nf3 Nc6 3. Bc4 d6 4. Nc3 Bg4 5. h3 Bh5 6. Nxe5 Bxd1
          exercise("r2qkbnr/ppp2ppp/2np4/4N3/2B1P3/2N4P/PPPP1PP1/R1BbK2R w KQkq - 0 7",
            "The knight on e5 guards f7. The other knight joins from d5 and checks the king, while the bishop and first knight cover its exits.",
            turn("Force the king out with a protected bishop check.", "The knight on e5 covers f7.", "Bxf7+", "Ke7"),
            turn("Bring your other knight in to deliver mate.", "The c3 knight can check the king on e7 from d5.", "Nd5#")),
        ],
      },
      {
        id: "use-evans-gambit", title: "Build a center with the Evans Gambit",
        description: "White offers the b-pawn to gain time against the bishop on c5. If Black accepts, use the extra time to build a center.",
        exercises: [
          // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5
          exercise("r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4",
            "After c3 drives the bishop back, White can put a second pawn in the center. The point of the sacrifice is to put that time to work.",
            turn("Offer a pawn to draw the bishop away from c5.", "Advance the b-pawn two squares.", "b4", "Bxb4"),
            turn("Chase the bishop while preparing to advance your d-pawn.", "Play the c-pawn one square forward.", "c3", "Ba5"),
            turn("Use the time you’ve gained to challenge e5.", "Advance the d-pawn two squares.", "d4")),
        ],
      },
      {
        id: "use-danish-gambit", title: "Open diagonals with the Danish Gambit",
        description: "White can offer pawns to develop both bishops quickly. Once your pieces are active, look for a concrete target and watch for a central counterattack.",
        exercises: [
          // 1. e4 e5 2. d4 exd4
          exercise("rnbqkbnr/pppp1ppp/8/8/3pP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3",
            "The bishop on c4 targets f7, and the bishop on b2 attacks along the diagonal toward g7. Black can challenge this setup with ...d5.",
            turn("Offer another pawn to clear your bishops’ diagonals.", "Advance the c-pawn one square.", "c3", "dxc3"),
            turn("Develop a bishop toward Black’s king.", "The f1 bishop can reach c4 to attack f7.", "Bc4", "cxb2"),
            turn("Recover a pawn and develop your other bishop in the same move.", "Capture on b2 with the bishop from c1.", "Bxb2")),
        ],
      },
    ],
  },
  {
    title: "Endgame technique",
    lessons: [
      {
        id: "king-and-pawn", title: "King activity and opposition",
        description: "In pawn endings the king becomes an active piece. When the kings face each other with one square between them, the side to move often has to yield ground.",
        exercises: [
          exercise("4k3/8/8/4K3/4P3/8/8/8 w - - 0 1", "With kings on e6 and e8, Black must yield ground. The white king can step forward on the opposite side.",
            turn("Step directly toward Black’s king to take the opposition.", "Put one empty square between the kings on the e-file.", "Ke6", "Kd8"),
            turn("Step to a key square on the side Black gave up.", "Occupy f7 so your king can help the pawn advance.", "Kf7")),
          exercise("8/8/7p/8/8/5K2/8/k7 w - - 0 1", "The diagonal move gained a file and a rank. Black’s pawn could give check, but it could not get away.",
            turn("Step to g4 to catch the h-pawn before it runs away.", "Advance diagonally from f3.", "Kg4", "h5+"),
            turn("Answer the check by capturing the pawn.", "Black’s king is too far away to protect h5.", "Kxh5")),
        ],
      },
      {
        id: "rook-mate", title: "Mate with a rook",
        description: "Use the rook to cut off a rank or file. Bring your king forward to control escape squares, then give the final check at the board edge.",
        exercises: [
          exercise("4k3/8/4K3/8/8/8/8/R7 w - - 0 1", "The rook covers the eighth rank and White’s king controls d7, e7 and f7.",
            turn("Checkmate the king on the edge of the board.", "Move your rook to the eighth rank without letting the king capture it.", "Ra8#")),
        ],
      },
      {
        id: "passed-pawns", title: "Passed pawns and pawn races",
        description: "A passed pawn has no enemy pawn ahead of it on its own or adjacent files. A distant passer can draw a king away from the rest of the board.",
        exercises: [
          exercise("8/k6p/8/1P6/6K1/8/8/8 w - - 0 1", "Each pawn advance keeps Black’s king tied to the queenside while your king approaches the h-pawn.",
            turn("Push your passed b-pawn so Black must keep watching it.", "There is no enemy pawn on the a-, b- or c-file.", "b6+")),
          exercise("7k/P7/8/8/8/8/7p/4K3 w - - 0 1", "The new queen checks Black’s king immediately. Black must answer the check before promoting the h-pawn.",
            turn("Win time in the pawn race by promoting to a queen with check.", "The two kings are on different ranks. Look along the eighth rank from a8.", "a8=Q+")),
        ],
      },
      {
        id: "active-rooks", title: "Active rooks",
        description: "A rook on the seventh rank can attack several pawns at once. Behind a passed pawn, a rook keeps supporting it as it advances.",
        exercises: [
          exercise("6k1/5p1p/8/8/8/8/8/R5K1 w - - 0 1", "From a7 the rook attacks f7 and can reach h7 once f7 is cleared.",
            turn("Invade the seventh rank with your rook.", "Use the open a-file.", "Ra7")),
          exercise("6k1/8/8/3P4/8/8/8/R5K1 w - - 0 1", "The rook has a clear line up the d-file and will support the passed pawn as it advances.",
            turn("Place your rook behind the passed pawn.", "Bring the rook to the pawn’s file on the first rank.", "Rd1")),
        ],
      },
    ],
  },
  {
    title: "Advanced strategy",
    lessons: [
      {
        id: "prophylaxis", title: "Prophylaxis",
        description: "Before choosing a plan, ask what your opponent wants to do next. A small preventive move can neutralize a threat and give you time to improve your position.",
        exercises: [
          exercise("r5k1/5ppp/8/8/8/8/P4PPP/6K1 w - - 0 1", "Moving the h-pawn creates h2 as an escape square. A rook check on the back rank now has an answer.",
            turn("Create an escape square on h2 before the a-file opens.", "Advance the h-pawn to make room for your king.", ["h3", "h4"])),
          exercise("6k1/7p/8/3pP3/2p5/8/PP1P4/6K1 w - - 0 1", "White exchanged the advanced c-pawn and kept a pawn on the b-file.",
            turn("Challenge the advanced c-pawn with your b-pawn.", "Advance one square so the pawns attack each other.", "b3", "cxb3"),
            turn("Recapture so Black cannot create a passer.", "The a2 pawn guards b3.", "axb3")),
        ],
      },
      {
        id: "pawn-breaks", title: "Pawn breaks",
        description: "A pawn break challenges an enemy pawn chain. Choose the file or diagonal you want to open before trading pawns.",
        exercises: [
          exercise("4k3/8/4p3/3p4/3P4/8/2P5/4K3 w - - 0 1", "With c4 you attack d5. If Black takes on c4, the d-file no longer has a black pawn blocking it.",
            turn("Challenge the d5 pawn with your c-pawn.", "Use the c-pawn’s two-square advance.", "c4")),
          exercise("6k1/7p/6p1/8/7P/8/8/6KR w - - 0 1", "The pawn exchange cleared your rook’s path up the h-file. It can now attack the h7 pawn.",
            turn("Use the h-pawn to open a path for your rook.", "Advance to a square the g-pawn attacks.", "h5", "gxh5"),
            turn("Recapture with the piece that benefits from the open line.", "The rook on h1 has a clear path to h5.", "Rxh5")),
        ],
      },
      {
        id: "outposts-and-exchanges", title: "Outposts and exchanges",
        description: "An outpost is a useful square an enemy pawn cannot drive your piece from. Trading pieces can also improve your position when you exchange a restricted piece for a more active one.",
        exercises: [
          exercise("6k1/pp3ppp/8/4P3/2P5/2N5/P4PPP/6K1 w - - 0 1", "The c4 pawn supports the knight on d5, and Black has no c- or e-pawn to chase it away.",
            turn("Put your knight on a central outpost supported by the c-pawn.", "Jump from c3 to the square diagonally ahead of c4.", "Nd5")),
          exercise("6k1/5pp1/7p/6n1/8/4B3/3P1PPP/6K1 w - - 0 1", "The bishop removed the knight before it reached f3 or e4. A trade can be useful even when both pieces have similar material value.",
            turn("Trade your bishop for Black’s active knight.", "The knight sits on the e3–f4–g5 diagonal.", "Bxg5")),
        ],
      },
      {
        id: "underpromotion", title: "Underpromotion and forcing moves",
        description: "Promotion is a tactical choice. A knight promotion can give a check a queen cannot, and a rook promotion can avoid stalemate.",
        exercises: [
          exercise("8/4P1k1/8/8/8/8/8/6K1 w - - 0 1", "A knight on e8 attacks g7 immediately. A queen on e8 would give Black a free move.",
            turn("Promote with check using your only promotion that attacks g7.", "Look at the L-shaped move from e8.", "e8=N+")),
          exercise("8/k1P5/2K5/8/8/8/8/8 w - - 0 1", "A queen on c8 covers a6 diagonally and stalemates. A rook leaves a6 free and can win with help from the king.",
            turn("Promote to a rook to preserve Black’s escape square.", "Move to c8 and choose Rook.", "c8=R")),
        ],
      },
    ],
  },
];

export const ALL_CHESS_LESSONS = CHESS_LESSONS.flatMap(unit => unit.lessons);
