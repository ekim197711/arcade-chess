import { useEffect, useEffectEvent, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, ExternalLink, Lightbulb, RotateCcw } from "lucide-react";
import { Chess, type Color, type Move, type Square } from "./chess";
import { BoardAnnotations } from "./BoardAnnotations";
import { BoardPanel, BoardSquare, ChessBoardFrame, PremoveControl } from "./BoardShared";
import { useBoardView, useLiveHistory } from "./BoardView";
import { premoveBoard, usePremoveQueue, type PlannedMove } from "./premoves";
import { requestStockfishMove, STOCKFISH_ELO_RANGE } from "./stockfish";
import { PromotionMenu, type PromotionPosition } from "./PromotionMenu";
import { useMusicPause } from "./musicActivity";
import type { PieceStyle } from "./PieceArtwork";
import type { OpeningLesson } from "./openingCourse";

export type PracticeProps = {
  light: string;
  dark: string;
  theme: PieceStyle;
  onMoveSound: (move: Move, game: Chess, side: Color) => void;
};

type Props = PracticeProps & {
  lesson: OpeningLesson;
  onBack: () => void;
  onRestart: () => void;
  onComplete: () => void;
  warning: ReactNode;
};

const names = { p: "pawn", b: "bishop", n: "knight", r: "rook", q: "queen", k: "king" };
const player = (side: Color) => side === "w" ? "White" : "Black";
type Variation = { base: number; moves: Move[]; step: number };

export function OpeningPractice({ lesson, onBack, onRestart, onMoveSound, onComplete, theme, light, dark, warning }: Props) {
  const { guide, source } = lesson;
  const { side, steps } = guide;
  const line = useMemo(() => {
    const game = new Chess();
    game.loadPgn(source.moves);
    return game.history({ verbose: true }).slice(0, steps.length * 2 - (side === "w" ? 1 : 0));
  }, [source, side, steps]);

  const [ply, setPly] = useState(0);
  const [from, setFrom] = useState<Square | null>(null);
  const [feedback, setFeedback] = useState("");
  const [panel, setPanel] = useState("Guide");
  const [variation, setVariation] = useState<Variation | null>(null);
  const [best, setBest] = useState<{ fen: string; move: Move | null } | null>(null);
  const [retry, setRetry] = useState(0);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; anchor: PromotionPosition } | null>(null);
  const { view, flip } = useBoardView(side);
  const { premoves, setPremoves, takePremove } = usePremoveQueue<PlannedMove>();
  const moves = line.slice(0, ply);
  const game = useMemo(() => new Chess(line[ply - 1]?.after), [line, ply]);
  const expected = line[ply];
  const done = ply === line.length;
  const waiting = !done && expected.color !== side;
  const count = moves.filter(move => move.color === side).length;
  function clear() {
    setFrom(null);
    setPremoves([]);
    setFeedback("");
    setPromotion(null);
  }
  const { past, ply: cursor, lastMove, seek } = useLiveHistory(lesson.id, moves, clear);
  useMusicPause(!done || !!variation || !!past);
  const whatIf = useMemo(() => {
    if (!variation) return null;
    const position = new Chess();
    for (const move of line.slice(0, variation.base)) position.move(move.san);
    for (const move of variation.moves.slice(0, variation.step)) position.move(move.san);
    return position;
  }, [variation, line]);
  const position = whatIf ?? past ?? game;
  const fen = position.fen();
  const mover = whatIf?.turn() ?? side;
  const canPlay = !promotion && (whatIf ? !whatIf.isGameOver() : !past && !done);
  const displayedLast = variation ? variation.moves[variation.step - 1] ?? line[variation.base - 1] : lastMove;
  const suggestion = whatIf && best?.fen === fen ? best.move : undefined;
  const preview = useMemo(() => premoveBoard(position, premoves, side), [position, premoves, side]);
  const legalMoves = from && canPlay && !waiting ? position.moves({ square: from, verbose: true }) : [];
  const targets = from && canPlay ? (waiting ? preview.targets(from) : legalMoves.map(move => move.to)) : [];
  const hint = whatIf ? suggestion : !past && !waiting && !done ? expected : null;

  useEffect(() => {
    if (!whatIf || whatIf.isGameOver()) return;
    const controller = new AbortController();
    const fen = whatIf.fen();
    setBest(null);
    void requestStockfishMove(fen, whatIf.pgn(), STOCKFISH_ELO_RANGE.max, controller.signal, undefined, { fullStrength: true })
      .then(move => {
        if (!controller.signal.aborted) setBest({ fen, move: move ? new Chess(fen).move(move) : null });
      })
      .catch(() => { if (!controller.signal.aborted) setBest({ fen, move: null }); });
    return () => controller.abort();
  }, [whatIf, retry]);

  function startWhatIf() {
    clear();
    setBest(null);
    setVariation({ base: cursor, moves: [], step: 0 });
    setPanel("Guide");
  }

  function seekVariation(step: number) {
    clear();
    setBest(null);
    setVariation(previous => previous && { ...previous, step });
  }

  function returnToLesson() {
    clear();
    setVariation(null);
    setPanel("Guide");
  }

  function addVariationMove(origin: Square, target: Square, choice?: string, anchor?: PromotionPosition) {
    if (!variation || !whatIf || whatIf.isGameOver()) return;
    const candidates = whatIf.moves({ square: origin, verbose: true }).filter(move => move.to === target);
    if (candidates.some(move => move.promotion) && !choice) {
      setPromotion({ from: origin, to: target, anchor: anchor ?? { x: innerWidth / 2, y: innerHeight / 2 } });
      return;
    }
    const move = candidates.find(move => move.promotion === choice);
    if (!move) { setFrom(null); return; }
    const next = [...variation.moves.slice(0, variation.step), move];
    clear();
    setBest(null);
    setVariation({ ...variation, moves: next, step: next.length });
    setPanel("Guide");
    onMoveSound(move, new Chess(move.after), side);
  }

  function advance() {
    setPly(ply + 1);
    setFrom(null);
    setFeedback("");
    onMoveSound(expected, new Chess(expected.after), side);
    if (ply + 1 === line.length) {
      setPremoves([]);
      setPanel("Guide");
      onComplete();
    }
  }

  function play(origin: Square, target: Square) {
    if (past || done) return;
    setPanel("Guide");
    setFrom(null);
    if (waiting) {
      if (preview.targets(origin).includes(target)) setPremoves([...premoves, { from: origin, to: target }]);
      return;
    }
    // Only the next move in the legal score can advance the lesson, including queued moves.
    if (origin === expected.from && target === expected.to) {
      advance();
      return;
    }
    setPremoves([]);
    const other = game.moves({ square: origin, verbose: true }).find(move => move.to === target);
    setFeedback(other ? `${other.san} is legal. Try ${expected.san} for this line.` : "That move isn’t legal. Try the highlighted squares.");
  }

  function movePiece(origin: Square, target: Square, anchor?: PromotionPosition) {
    if (whatIf) addVariationMove(origin, target, undefined, anchor);
    else play(origin, target);
  }

  const reply = useEffectEvent(() => { if (waiting) advance(); });
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(reply, 850);
    return () => window.clearTimeout(timer);
  }, [waiting, ply]);

  const executePremove = useEffectEvent(() => {
    const move = takePremove(game.fen());
    if (move) play(move.from, move.to);
  });
  useEffect(() => {
    if (premoves.length && !waiting && !past && !done) executePremove();
  }, [premoves, waiting, past, done, ply]);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") { setFrom(null); setPremoves([]); setFeedback(""); setPromotion(null); }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [setPremoves]);

  const restart = variation ? <button onClick={returnToLesson}>Back to lesson</button>
    : <button onClick={onRestart}><RotateCcw size={15} />{done ? "Practise again" : "Restart"}</button>;
  return <section className="opening-course opening-practice" data-panel={panel}>
    <BoardPanel className="opening-coach" aria-label="Lesson guide">
      <div className="opening-actions">
        <button onClick={onBack}><ArrowLeft size={16} /> All lessons</button>{flip}
      </div>
      <div className="opening-intro">
        <span className="opening-kicker">{lesson.level} · Play as {player(side)}</span>
        <h1>{lesson.name}</h1>
        <p><Lightbulb size={17} aria-hidden="true" />{guide.idea}</p>
      </div>
      <nav className="opening-mobile arena-segmented" aria-label="Practice panels">
        {["Guide", "Plan", "Moves"].map(name =>
          <button key={name} aria-pressed={panel === name} onClick={() => setPanel(name)}>{name}</button>)}
        {restart}
      </nav>
      <div className="opening-plan">
        <h2>{guide.goal}</h2>
        <p>{guide.idea}</p>
      </div>
      <div className="opening-instruction" role="status">
        {variation && whatIf ? <>
          <span className="opening-kicker">What if? · {whatIf.isGameOver() ? "Variation finished" : player(mover) + " to move"}</span>
          {whatIf.isGameOver() ? <p>{whatIf.isCheckmate() ? "Checkmate" : whatIf.drawReason() ?? "Game over"}</p>
            : suggestion ? <div className="opening-best">
              <p>Best move <strong>{suggestion.san}</strong></p>
              <button onClick={() => addVariationMove(suggestion.from, suggestion.to, suggestion.promotion)} disabled={!!promotion}>Play {suggestion.san}</button>
            </div>
              : best?.fen === fen ? <button onClick={() => { setBest(null); setRetry(retry + 1); }}>Best move unavailable. Retry</button>
                : <p>Stockfish is finding the best move…</p>}
          <div className="opening-seek">
            <button aria-label="Previous variation move" disabled={variation.step === 0} onClick={() => seekVariation(variation.step - 1)}><ChevronLeft size={18} /></button>
            <button aria-label="Next variation move" disabled={variation.step === variation.moves.length} onClick={() => seekVariation(variation.step + 1)}><ChevronRight size={18} /></button>
            <button onClick={returnToLesson}>Return to lesson</button>
          </div>
        </> : past ? <>
          <span className="opening-kicker">Reviewing move {cursor} of {ply}</span>
          <h2>{lastMove ? player(lastMove.color) + " played " + lastMove.san : "Starting position"}</h2>
          {done && <button className="opening-primary" onClick={startWhatIf}>What if?</button>}
          <button onClick={() => seek(ply)}>Return to {done ? "finish" : "practice"}</button>
        </> : done ? <>
          <h2 className="opening-done"><CheckCircle2 size={23} /> Lesson completed</h2>
          <p>You played all five moves as {player(side)}. Select a move to review the position.</p>
          <div className="opening-finish-actions">
            <button className="opening-primary" onClick={startWhatIf}>What if?</button>
            <button onClick={onBack}>Choose another lesson</button>
          </div>
          {warning}
        </> : <>
          <span className="opening-kicker">{waiting ? player(expected.color) + " to move" : "Your move as " + player(side)} · {count + 1} of {steps.length}</span>
          <div className="opening-steps" aria-hidden="true">{steps.map((_, index) =>
            <i key={index} data-status={index < count ? "done" : index === count ? "current" : ""} />)}</div>
          {hint ? <>
            <h2>{hint.san === "O-O" ? "Castle" : (hint.captured ? "Capture with " : "Move ") + "your " + names[hint.piece]}</h2>
            <div className="opening-squares">{hint.from} → {hint.to} <small>{hint.san}</small></div>
            <p>{feedback || steps[count]}</p>
            {!count && !feedback && <small className="opening-how">Tap or drag the highlighted piece to the outlined square.</small>}
          </> : <h2>{ply ? "Good move! " : ""}{player(expected.color)} is playing {expected.san}…</h2>}
        </>}
        <PremoveControl moves={premoves} onCancel={clear} />
      </div>
      <div className="opening-reset">{restart}</div>
    </BoardPanel>

    <div className="board-stage opening-stage">
      <ChessBoardFrame color={view} light={light} dark={dark}>
        <div className="chessboard opening-board" role="group" aria-label={whatIf ? "What if? board" : player(side) + " practice board"}>
          <BoardAnnotations color={view} positionKey={fen} onCancelPremoves={clear} />
          {Array.from({ length: 64 }, (_, index) => {
            const row = Math.floor(index / 8), col = index % 8;
            const square = `${String.fromCharCode(97 + (view === "w" ? col : 7 - col))}${view === "w" ? 8 - row : row + 1}` as Square;
            const piece = preview.get(square);
            const legal = targets.includes(square);
            const classes = [
              "square", (row + col) % 2 ? "square-dark" : "square-light",
              from === square && "square-selected",
              displayedLast?.from === square && "square-last square-last-from",
              displayedLast?.to === square && "square-last square-last-to",
              legal && "square-target", legal && waiting && "square-premove-target",
              premoves.some(move => move.from === square) && "square-premove-from",
              premoves.some(move => move.to === square) && "square-premove-to",
              hint?.from === square && "hint-from", hint?.to === square && "hint-to",
            ].filter(Boolean).join(" ");
            return <BoardSquare key={square} square={square} theme={theme} piece={piece} className={classes}
              positionKey={fen} canDrag={canPlay && piece?.color === mover}
              aria-label={`${square} ${piece ? player(piece.color) + " " + names[piece.type] : "empty"}`}
              aria-pressed={from === square} disabled={!canPlay}
              onPickUp={() => setFrom(square)} onMovePiece={movePiece}
              onClick={event => {
                if (from && from !== square && (legal || piece?.color !== mover)) movePiece(from, square, { x: event.clientX, y: event.clientY });
                else setFrom(piece?.color === mover && from !== square ? square : null);
              }}>
              {legal && (piece || legalMoves.some(move => move.to === square && move.captured)) && <span className="move-capture" />}
            </BoardSquare>;
          })}
        </div>
      </ChessBoardFrame>
    </div>

    <BoardPanel className="opening-record" aria-label="Lesson moves and source">
      <h2>{variation ? "What if? moves" : "Move history"}</h2>
      {variation ? <nav aria-label="Variation moves" className="opening-variation-moves">
        <button aria-current={variation.step === 0 ? "step" : undefined} onClick={() => seekVariation(0)}>Starting position</button>
        {variation.moves.map((move, index) => <button key={index} aria-current={variation.step === index+1 ? "step" : undefined}
          onClick={() => seekVariation(index + 1)}>{move.san}</button>)}
      </nav> : <>
      <nav aria-label="Move history" className="opening-score">
        <span /><span>White</span><span>Black</span>
        {steps.map((_, index) => <div key={index}>
          <span>{index + 1}.</span>
          {[index * 2, index * 2 + 1].map(i => moves[i]
            ? <button key={i} aria-current={cursor === i + 1} onClick={() => seek(i + 1)}>{moves[i].san}</button>
            : <span key={i}>–</span>)}
        </div>)}
      </nav>
      <div className="opening-seek">
        <button aria-label="Previous move" disabled={!cursor} onClick={() => seek(cursor - 1)}><ChevronLeft size={18} /></button>
        <button aria-label="Next move" disabled={!past} onClick={() => seek(cursor + 1)}><ChevronRight size={18} /></button>
        <button disabled={!past} onClick={() => { seek(ply); setPanel("Guide"); }}>{done ? "Finish" : "Live"}</button>
      </div>
      </>}
      <div className="opening-source">
        <span className="opening-kicker">Historic game</span>
        <strong>{source.white.split(",")[0]} vs. {source.black.split(",")[0]}</strong>
        <a href={source.url} target="_blank" rel="noreferrer">{source.title} <ExternalLink size={13} /></a>
      </div>
    </BoardPanel>
    {promotion && <PromotionMenu color={mover} position={promotion.anchor} theme={theme} onCancel={() => setPromotion(null)}
      onChoose={piece => addVariationMove(promotion.from, promotion.to, piece)} />}
  </section>;
}
