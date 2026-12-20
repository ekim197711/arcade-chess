import { useMemo, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Lightbulb, RotateCcw } from "lucide-react";
import { BoardAnnotations } from "./BoardAnnotations";
import { BoardPanel, BoardSquare, ChessBoardFrame } from "./BoardShared";
import { useBoardView, useLiveHistory } from "./BoardView";
import { Chess, type Color, type Move, type Square } from "./chess";
import type { LessonExercise } from "./chessLessons";
import { useMusicPause } from "./musicActivity";
import type { PieceStyle } from "./PieceArtwork";
import { PromotionMenu, type PromotionPiece, type PromotionPosition } from "./PromotionMenu";

export type LessonBoardAppearance = {
  theme: PieceStyle;
  light: string;
  dark: string;
  onMoveSound: (move: Move, position: Chess, side: Color) => void;
};

type Variation = { base: string; moves: Move[]; cursor: number; previous?: Move };
type Promotion = { from: Square; to: Square; anchor: PromotionPosition };

const pieceNames = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const playerName = (color: Color) => color === "w" ? "White" : "Black";
const squareAt = (view: Color, row: number, col: number) =>
  (String.fromCharCode(97 + (view === "w" ? col : 7 - col)) + (view === "w" ? 8 - row : row + 1)) as Square;

export function LessonExerciseBoard({ title, description, exercise, number, total, saveError, nextAction,
  onBack, onRetry, onSolved, theme, light, dark, onMoveSound }: LessonBoardAppearance & {
  title: string;
  description: string;
  exercise: LessonExercise;
  number: number;
  total: number;
  saveError: boolean;
  nextAction?: { label: string; run: () => void };
  onBack: () => void;
  onRetry: () => void;
  onSolved: () => void;
}) {
  const [moves, setMoves] = useState<Move[]>([]);
  const [from, setFrom] = useState<Square | null>(null);
  const [focused, setFocused] = useState<Square>();
  const [feedback, setFeedback] = useState("");
  const [hintVisible, setHintVisible] = useState(false);
  const [panel, setPanel] = useState<"Guide" | "Concept" | "Moves">("Guide");
  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [variation, setVariation] = useState<Variation | null>(null);

  const side = useMemo(() => new Chess(exercise.position).turn(), [exercise]);
  const { view, flip } = useBoardView(side);
  function clearSelection() {
    setFrom(null);
    setPromotion(null);
    setFeedback("");
  }

  const { past, ply, seek, lastMove } = useLiveHistory(undefined, moves, clearSelection);
  const turn = exercise.turns[Math.floor(moves.length / 2)];
  const finishPly = exercise.turns.length * 2 - 1;
  const waiting = moves.length % 2 === 1 && !!turn?.reply;
  const solved = moves.length === finishPly;
  const variationPly = variation?.cursor ?? 0;
  const displayedMove = variation ? variation.moves[variationPly - 1] ?? variation.previous : lastMove;
  const fen = variation
    ? variation.moves[variationPly - 1]?.after ?? variation.base
    : lastMove?.after ?? exercise.position;
  const position = useMemo(() => new Chess(fen), [fen]);
  const canExplore = useMemo(() => position.moves().length > 0, [position]);
  const canPlay = !promotion && (variation ? canExplore : !past && !waiting && !solved);
  const legal = from && canPlay ? position.moves({ square: from, verbose: true }) : [];
  const hintMove = hintVisible && !past && !variation && !waiting && !solved
    ? position.moves({ verbose: true }).find(move => turn.answers.includes(move.san))
    : undefined;
  const mover = position.turn();
  const positionKey = position.fen();
  useMusicPause(!solved || !!past || !!variation);

  function commit(move: Move) {
    clearSelection();
    setPanel("Guide");
    setHintVisible(false);
    if (variation) {
      const line = [...variation.moves.slice(0, variationPly), move];
      setVariation({ ...variation, moves: line, cursor: line.length });
    } else {
      setMoves([...moves, move]);
      if (moves.length + 1 === finishPly) onSolved();
    }
    onMoveSound(move, new Chess(move.after), side);
  }

  function tryMove(origin: Square, target: Square, anchor?: PromotionPosition, choice?: PromotionPiece) {
    if ((!canPlay && !choice) || (choice && !promotion)) return;
    const candidates = position.moves({ square: origin, verbose: true }).filter(move => move.to === target);
    setPanel("Guide");
    if (!choice && candidates.some(move => move.promotion)) {
      setPromotion({ from: origin, to: target, anchor: anchor ?? { x: innerWidth / 2, y: innerHeight / 2 } });
      return;
    }
    const move = candidates.find(candidate => candidate.promotion === choice);
    clearSelection();
    if (!move) {
      setFeedback("That move is illegal in this position.");
      return;
    }
    if (!variation && !turn.answers.includes(move.san)) {
      setFeedback(`${move.san} is legal. Try a move that meets the exercise goal.`);
      return;
    }
    commit(move);
  }

  function showReply() {
    if (!waiting || past || variation || !turn.reply) return;
    commit(new Chess(positionKey).move(turn.reply));
  }

  function toggleVariation() {
    clearSelection();
    setPanel("Guide");
    if (variation) setVariation(null);
    else if (canExplore) setVariation({ base: positionKey, moves: [], cursor: 0, previous: lastMove });
  }

  const records = variation?.moves ?? moves;
  const cursor = variation ? variationPly : ply;
  function seekMove(index: number) {
    if (variation) {
      clearSelection();
      setVariation({ ...variation, cursor: index });
    } else seek(index);
  }

  function boardKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") clearSelection();
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.dataset.square) return;
    const index = Number(target.dataset.index);
    const offset = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    if (!offset) return;
    event.preventDefault();
    const row = Math.min(7, Math.max(0, Math.floor(index / 8) + offset[0]));
    const col = Math.min(7, Math.max(0, index % 8 + offset[1]));
    event.currentTarget.querySelector<HTMLElement>(`[data-index="${row * 8 + col}"]`)?.focus();
  }

  return <section className="chess-lessons lesson-workspace" data-panel={panel} aria-labelledby="exercise-title">
    <header className="lesson-exercise-heading">
      <h1 id="exercise-title">{title}</h1>
      <div className="lesson-board-actions">
        <button onClick={onBack}><ArrowLeft size={15} /> All lessons</button>
        {flip}
        <button onClick={toggleVariation} disabled={!variation && !canExplore}>
          {variation ? "Return to lesson" : "What if?"}
        </button>
      </div>
    </header>

    <nav className="lesson-panel-tabs" aria-label="Exercise panels">
      {(["Guide", "Concept", "Moves"] as const).map(tab => <button key={tab} aria-pressed={panel === tab}
        onClick={() => setPanel(tab)}>{tab}</button>)}
    </nav>

    <BoardPanel className="lesson-guide" aria-label="Exercise guide">
      <span className="lesson-eyebrow">Exercise {number} of {total}</span>
      <p className="lesson-context">{description}</p>
      <div className="lesson-instruction" aria-live="polite">
        {variation ? <>
          <h2>What if?</h2>
          <p>{canExplore ? `${playerName(mover)} to move. Try a move for either side.`
            : position.isCheckmate() ? "Checkmate" : "Stalemate"}</p>
        </> : past ? <>
          <h2>Reviewing the exercise</h2>
          <p>{displayedMove ? `${playerName(displayedMove.color)} played ${displayedMove.san}.` : "Starting position"}</p>
          <button onClick={() => seek(moves.length)}>Return to exercise</button>
        </> : solved ? <>
          <h2 className="lesson-success"><CheckCircle2 size={21} /> {number === total ? "Lesson complete" : "Exercise complete"}</h2>
          <p>{exercise.takeaway}</p>
          {saveError && <p role="alert">Browser storage is unavailable. Your latest progress is temporary.</p>}
          <button className="lesson-primary" onClick={nextAction?.run ?? onBack}>
            {nextAction?.label ?? "Back to all lessons"} <ArrowRight size={16} />
          </button>
        </> : waiting ? <>
          <h2>Correct. {playerName(mover)} to move.</h2>
          <button className="lesson-primary" onClick={showReply}>Show reply <ArrowRight size={16} /></button>
        </> : <>
          <span className="lesson-eyebrow">{playerName(mover)} to move</span>
          <h2>{turn.prompt}</h2>
          {hintVisible && <p>{turn.hint}</p>}
          <button aria-expanded={hintVisible} onClick={() => setHintVisible(!hintVisible)}>
            <Lightbulb size={16} /> {hintVisible ? "Hide hint" : "Show hint"}
          </button>
        </>}
        {feedback && <p className="lesson-feedback">{feedback}</p>}
      </div>
      {!variation && moves.length > 0 && <button className="lesson-retry" onClick={onRetry}>
        <RotateCcw size={15} /> {solved ? "Practise again" : "Restart exercise"}
      </button>}
    </BoardPanel>

    <div className="board-stage lesson-stage">
      <ChessBoardFrame color={view} light={light} dark={dark}>
        <div className="chessboard lesson-board" role="group" aria-label={variation ? "What if? board" : "Exercise board"}
          onKeyDown={boardKeys}>
          <BoardAnnotations color={view} positionKey={positionKey} onCancelPremoves={clearSelection} />
          {Array.from({ length: 64 }, (_, index) => {
            const row = Math.floor(index / 8), col = index % 8;
            const square = squareAt(view, row, col);
            const piece = position.get(square);
            const target = legal.some(move => move.to === square);
            const capture = target && legal.some(move => move.to === square && move.captured);
            const ownPiece = piece?.color === mover;
            const classes = ["square", (row + col) % 2 ? "square-dark" : "square-light", from === square && "square-selected",
              displayedMove?.from === square && "square-last square-last-from",
              displayedMove?.to === square && "square-last square-last-to", target && "square-target",
              (hintMove?.from === square || hintMove?.to === square) && "lesson-hint-square"].filter(Boolean).join(" ");
            return <BoardSquare key={square} type="button" square={square} piece={piece} theme={theme} className={classes}
              positionKey={`${positionKey}:${view}`} canDrag={canPlay && ownPiece}
              data-index={index} tabIndex={square === (focused ?? squareAt(view, 0, 0)) ? 0 : -1}
              aria-label={`${square}, ${piece ? playerName(piece.color) + " " + pieceNames[piece.type] : "empty"}`}
              aria-pressed={from === square} onFocus={() => setFocused(square)}
              onPickUp={() => setFrom(square)} onMovePiece={tryMove}
              onClick={event => {
                if (!canPlay) return;
                if (from && from !== square && !ownPiece) {
                  const rect = event.currentTarget.getBoundingClientRect();
                  tryMove(from, square, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
                } else setFrom(ownPiece && from !== square ? square : null);
              }}>
              {capture && <span className="move-capture" />}
            </BoardSquare>;
          })}
        </div>
      </ChessBoardFrame>
    </div>

    <BoardPanel className="lesson-moves" aria-label={variation ? "Variation move history" : "Exercise move history"}>
      <h2>{variation ? "What if? moves" : "Move history"}</h2>
      <div className="lesson-replay-controls">
        <button aria-label="Previous move" disabled={cursor === 0} onClick={() => seekMove(cursor - 1)}><ChevronLeft size={16} /></button>
        <button aria-label="Next move" disabled={cursor === records.length} onClick={() => seekMove(cursor + 1)}><ChevronRight size={16} /></button>
        <button disabled={cursor === records.length} onClick={() => seekMove(records.length)}>Latest</button>
      </div>
      <nav className="lesson-score" aria-label="Recorded positions">
        <button aria-current={cursor === 0 ? "step" : undefined} onClick={() => seekMove(0)}>Starting position</button>
        {records.map((move, index) => <button key={index} aria-label={`${index + 1}. ${playerName(move.color)} ${move.san}`}
          aria-current={cursor === index + 1 ? "step" : undefined} onClick={() => seekMove(index + 1)}>{move.san}</button>)}
      </nav>
    </BoardPanel>
    {promotion && <PromotionMenu theme={theme} color={mover} position={promotion.anchor}
      onCancel={() => setPromotion(null)} onChoose={choice => tryMove(promotion.from, promotion.to, promotion.anchor, choice)} />}
  </section>;
}
