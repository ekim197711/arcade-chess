import { Chess, type Move } from "./chess";
import { OPENING_CATALOG } from "./openingCatalog";
import gambits from "./gambits.json";

const key = (fen: string) => fen.split(" ").slice(0, 4).join(" ");
const positions = new Map<string, string>();
const extra = {
  "e4": "King’s Pawn Opening", "d4": "Queen’s Pawn Opening",
  "e4 e5": "Open Game", "d4 d5": "Closed Game",
  "e4 e6": "French Defence", "e4 c6": "Caro–Kann Defence",
  "e4 Nf6": "Alekhine Defence", "e4 e5 Nf3 Nf6": "Petrov Defence",
  "e4 e5 Nf3 Nc6 Bc4": "Italian Game",
  "e4 e5 Nf3 Nc6 Bc4 Nf6": "Two Knights Defence",
  "d4 d5 c4": "Queen’s Gambit", "d4 d5 c4 dxc4": "Queen’s Gambit Accepted",
  "d4 d5 Bf4": "London System", "d4 Nf6 Bf4": "London System",
  "f3 e5 g4 Qh4#": "Fool’s mate", "e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#": "Scholar’s mate",
};

export function bookName(fen: string) {
  if (!positions.size) {
    for (const {name, prefix} of [...OPENING_CATALOG, ...Object.entries(extra).map(([prefix,name]) => ({prefix,name}))]) {
      const game = new Chess();
      for (const san of prefix.split(" ")) game.move(san);
      positions.set(key(game.fen()), name);
    }
  }
  return positions.get(key(fen));
}

// Match longer named gambits by their recorded move order.
const lines = new Map(gambits.flatMap(group => group.scenarios.map(s =>
  [s.pgn.replace(/\d+\.\s*/g, "").trim(), s.eco + " · " + s.name] as const)));
export function bookMarks(moves: Move[]) {
  let sequence = "";
  const standard = moves[0]?.before === new Chess().fen();
  return moves.map((move, index) => {
    if (index > 40) return undefined;
    sequence = (sequence + " " + move.san).trim();
    return (standard && lines.get(sequence)) || bookName(move.after);
  });
}

export function situation(game: Chess, move?: Move) {
  if (game.isCheckmate()) return "Checkmate";
  if (game.isDraw()) return game.drawReason();
  if (move?.isEnPassant()) return "En passant";
  if (move?.promotion) return move.promotion === "q" ? "Promotion" : "Underpromotion";
  if (move?.isKingsideCastle()) return "Kingside castling";
  if (move?.isQueensideCastle()) return "Queenside castling";
  return game.isCheck() ? "Check" : null;
}
