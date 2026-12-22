import { AdvantageChart, ReviewBreakdown } from "./ReviewBreakdown";
import { RATINGS, moveRating, lossLabel } from "./moveRating";
export { moveRating } from "./moveRating";
import { useBoardView } from "./BoardView";
import { DragSquare } from "./DragSquare";
import { PromotionMenu, type PromotionPosition } from "./PromotionMenu";
import { bookMarks, situation } from "./reviewBook";
import { BookOpen, Hourglass, SkipBack, SkipForward, ChevronLeft, ChevronRight, Play, Pause } from "lucide-react";
import { NotationText } from "./ChessNotation";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PlayerName } from "./PlayerIdentity";
import type { PlayerAvatarId } from "./playerIdentityRules";
import { Chess, type Move, type Square } from "./chess";
import type { MoveAnalysis } from "./bot";
import { useGameAnalysis } from "./useGameAnalysis";
import { evaluatePlayerElo, evaluateReviewSkills } from "./reviewSkills";
import { reviewAdvantage, reviewEvaluationChange } from "./reviewAdvantage";
import { moveAccuracy, reviewAccuracy } from "./reviewAccuracy";
import { reviewEngineAgreement, assistanceSample, assistanceAssessment } from "./reviewAssistance";
import { normalizeMoveTimes, formatMoveTime, type MoveTimes } from "./moveTiming";
import { CheckCircle2, TriangleAlert, CircleAlert } from "lucide-react";
import { PieceArtwork, PIECE_CHOICES, loadPieceStyle, type PieceStyle } from "./PieceArtwork";
import type { PieceColor } from "./MedievalPiece";
import "./review.css";
import { BoardAnnotations } from "./BoardAnnotations";
import { BoardResizeHandle } from "./BoardResizeHandle";

const MOVE_SPEEDS = [0.5, 1, 1.5, 2, 3, 5, 10];
const SPECIAL_MOVE_WAITS = [0.5, 1, 1.5, 2, 2.5, 3];
const REVIEW_PREFERENCES_KEY = "arcade-chess-review-preferences-v1";
type ReviewPreferences = { showMoveAccuracy: boolean; showMoveTime: boolean; moveSeconds: number; specialMoveSeconds: number; theme: PieceStyle; showCoordinates: boolean; eventMode: "pause" | "stop" | "continue"; boardWidth: number | null };
function readReviewPreferences(fallbackTheme: PieceStyle): ReviewPreferences {
  const defaults: ReviewPreferences = { showMoveAccuracy: false, showMoveTime: false, moveSeconds: 1, specialMoveSeconds: 1.5, theme: fallbackTheme, showCoordinates: true, eventMode: "continue", boardWidth: null };
  try {
    const saved = JSON.parse(localStorage.getItem(REVIEW_PREFERENCES_KEY) ?? "null");
    if (!saved || typeof saved !== "object") return defaults;
    // Earlier versions automatically saved the two-second default on first visit.
    const legacyTiming = !saved.timingVersion && saved.moveSeconds === 2;
    if (legacyTiming) {
      saved.moveSeconds = defaults.moveSeconds;
      if (saved.eventMode === "pause" && saved.specialMoveSeconds === 1.5) saved.eventMode = defaults.eventMode;
    }
    return {
      moveSeconds: typeof saved.moveSeconds === "number" && Number.isFinite(saved.moveSeconds) && saved.moveSeconds >= 0.2 && saved.moveSeconds <= 30 ? saved.moveSeconds : defaults.moveSeconds,
      specialMoveSeconds: SPECIAL_MOVE_WAITS.includes(saved.specialMoveSeconds) ? saved.specialMoveSeconds : defaults.specialMoveSeconds,
      theme: PIECE_CHOICES.some((choice) => choice.id === saved.theme) ? saved.theme : defaults.theme,
      showMoveAccuracy: saved.showMoveAccuracy === true,
      showMoveTime: saved.showMoveTime === true,
      showCoordinates: typeof saved.showCoordinates === "boolean" ? saved.showCoordinates : defaults.showCoordinates,
      eventMode: ["pause", "stop", "continue"].includes(saved.eventMode) ? saved.eventMode : defaults.eventMode,
      boardWidth: typeof saved.boardWidth === "number" && Number.isFinite(saved.boardWidth) && saved.boardWidth >= 240 && saved.boardWidth <= 1200 ? saved.boardWidth : null,
    };
  } catch { return defaults; }
}

type Props = {
  pgn: string;
  opponent: string;
  opponentElo: number | null;
  opponentKind?: "human" | "bot";
  closeLabel?: string;
  playerName: string;
  playerNationality?: string | null;
  opponentNationality?: string | null;
  playerAvatar?: PlayerAvatarId | null;
  opponentAvatar?: PlayerAvatarId | null;
  spectating?: boolean;
  postGameAction?: ReactNode;
  theme: PieceStyle;
  color: PieceColor;
  light: string;
  dark: string;
  onClose: () => void;
  onMoveSound?: (move: Move, position: Chess) => void;
  moveTimesMs?: MoveTimes;
  timingSource?: "server" | "device";
};

export function GameReview({ pgn, opponent, opponentElo, opponentKind = "bot", closeLabel = "Back to home", playerName, playerNationality, opponentNationality, playerAvatar, opponentAvatar, spectating, postGameAction, theme, color, light, dark, onClose, onMoveSound, moveTimesMs, timingSource = "device" }: Props) {
  const [reviewTab, setReviewTab] = useState("board");
  const [preferences, setPreferences] = useState(() => readReviewPreferences(theme));
  const { showMoveAccuracy, showMoveTime, eventMode, moveSeconds, specialMoveSeconds, showCoordinates, theme: reviewTheme, boardWidth } = preferences;
  const symbols = useRef<HTMLDialogElement>(null);
  const boardFrame = useRef<HTMLDivElement>(null);
  const [boardPixels, setBoardPixels] = useState(520);
  useEffect(() => {
    const frame = boardFrame.current;
    if (!frame) return;
    const measure = () => setBoardPixels(Math.round(frame.getBoundingClientRect().width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);
  function resizeReviewBoard(width: number | undefined) {
    setPreferences(current => ({ ...current, boardWidth: width === undefined ? null : Math.round(Math.max(240, Math.min(1200, width))) }));
  }
  const [savingFailed, setSavingFailed] = useState(false);
  const [themeLoading, setThemeLoading] = useState(false);
  const [themeError, setThemeError] = useState("");
  function setEventMode(value: string) {
    if (value === "pause" || value === "stop" || value === "continue") {
      setPreferences((current) => ({ ...current, eventMode: value }));
    }
  }
  useEffect(() => {
    try {
      localStorage.setItem(REVIEW_PREFERENCES_KEY, JSON.stringify({ ...preferences, timingVersion: 2 }));
      setSavingFailed(false);
    } catch { setSavingFailed(true); }
  }, [preferences]);
  async function changeReviewTheme(value: string) {
    const choice = PIECE_CHOICES.find((item) => item.id === value);
    if (!choice || choice.id === reviewTheme) return;
    setThemeLoading(true);
    setThemeError("");
    try {
      await loadPieceStyle(choice.id);
      setPreferences((current) => ({ ...current, theme: choice.id }));
    } catch { setThemeError("Could not load that theme. Please try again."); }
    finally { setThemeLoading(false); }
  }
  const [eventNotice, setEventNotice] = useState("");
  const [ply, setPly] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [variation, setVariation] = useState<{ title: "What if" | "Best move line" | "Played line"; base: number; line: string[]; step: number } | null>(null);
  const [variationPlaying, setVariationPlaying] = useState(false);
  const preview = variation !== null;
  const [explainOpen, setExplainOpen] = useState(false);
  useEffect(() => { setExplainOpen(false); }, [ply]);
  const { analyses, failed } = useGameAnalysis(pgn);
  const liveAnalysis = useRef({ analyses, failed });
  liveAnalysis.current = { analyses, failed };
  const moves = useMemo(() => {
    const game = new Chess();
    game.loadPgn(pgn);
    return game.history({ verbose: true });
  }, [pgn]);
  const marks = useMemo(() => bookMarks(moves), [moves]);
  const timings = useMemo(() => normalizeMoveTimes(moveTimesMs, moves.length), [moveTimesMs, moves.length]);
  const samples = useMemo(() => ({ w: assistanceSample(moves, "w"), b: assistanceSample(moves, "b") }), [moves]);
  const assessments = useMemo(() => ({ w: assistanceAssessment(samples.w, analyses, timings, timingSource), b: assistanceAssessment(samples.b, analyses, timings, timingSource) }), [samples, analyses, timings, timingSource]);
  const skillRatings = useMemo(() => evaluateReviewSkills(moves, analyses, color), [moves, analyses, color]);
  const playerElo = useMemo(() => evaluatePlayerElo(moves, analyses, color), [moves, analyses, color]);
  const move = moves[ply - 1];
  const analysis = analyses[ply - 1];
  const historicPosition = useMemo(() => {
    const game = new Chess();
    game.loadPgn(pgn);
    for (let index = moves.length; index > ply; index--) game.undo();
    return game;
  }, [pgn, moves.length, ply]);
  const recordedAdvantage = reviewAdvantage(historicPosition, ply === 0 ? analyses[0]?.evaluationBefore : analysis?.evaluationAfter, failed);
  const evaluationChange = ply === 0 ? null : reviewEvaluationChange(
    historicPosition.isDraw() ? 0 : analysis?.evaluationAfter,
    ply === 1 ? analyses[0]?.evaluationBefore : analyses[ply - 2]?.evaluationAfter,
  );
  const boardRating = analysis ? moveRating(analysis) : missingGrade(failed);
  const position = useMemo(() => {
    if (!variation) return historicPosition;
    const game = new Chess();
    game.loadPgn(pgn);
    for (let index = moves.length; index > variation.base; index--) game.undo();
    for (const san of variation.line.slice(0, variation.step)) game.move(san);
    return game;
  }, [historicPosition, moves.length, pgn, variation]);
  const last = variation ? (variation.step ? position.history({ verbose: true }).at(-1) : moves[variation.base - 1]) : move;
  const {view, flip} = useBoardView(color);
  const finished = position.isGameOver();
  const canContinue = !finished || position.moves().length > 0;
  const editing = reviewTab === "board" && variation?.title === "What if" && canContinue;
  const rows = position.board();
  if (view === "b") { rows.reverse(); rows.forEach((row) => row.reverse()); }

  const positionFen = position.fen();
  const suggestedSan = variation ? (variation.title === "Best move line" ? variation.line[variation.step] : undefined) : analyses[ply]?.suggested;
  const [extraSuggestion, setExtraSuggestion] = useState<{ fen: string; san: string | null; score?: number } | null>(null);
  const needsExtraSuggestion = (preview || (ply === moves.length && !suggestedSan)) && !finished;
  useEffect(() => {
    if (!needsExtraSuggestion) return;
    let worker: Worker | undefined;
    try {
      worker = new Worker(new URL("./reviewBestMove.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (event: MessageEvent<{ fen: string; san: string | null; score?: number }>) => {
        setExtraSuggestion(event.data);
        worker?.terminate();
      };
      worker.onerror = () => { setExtraSuggestion({fen:positionFen,san:null}); worker?.terminate(); };
      worker.postMessage(positionFen);
    } catch { setExtraSuggestion({fen:positionFen,san:null}); worker?.terminate(); }
    return () => worker?.terminate();
  }, [positionFen, needsExtraSuggestion]);
  const arrow = useMemo(() => {
    const san = suggestedSan ?? (extraSuggestion?.fen === positionFen ? extraSuggestion.san : null);
    if (!san) return null;
    try {
      const current = new Chess(positionFen);
      if (current.isGameOver()) return null;
      const best = current.move(san);
      return { from: best.from, to: best.to, san: best.san, path: bestMoveArrow(best.from, best.to, view) };
    } catch { return null; }
  }, [positionFen, suggestedSan, extraSuggestion, view]);
  const previousSoundPosition = useRef(positionFen);
  useEffect(() => {
    if (previousSoundPosition.current === positionFen) return;
    previousSoundPosition.current = positionFen;
    if (last) onMoveSound?.(last, position);
  }, [positionFen, last, position, onMoveSound]);


  useEffect(() => {
    if (!playing || preview) return;
    if (ply >= moves.length) { setPlaying(false); setEventNotice(""); return; }
    const delay = (moveSeconds + (eventNotice && eventMode === "pause" ? specialMoveSeconds : 0)) * 1000;

    const advance = () => {
      const rating = liveAnalysis.current.analyses[ply];
      const next = moves[ply]!;
      const special = next.san.includes("+") || next.san.includes("#") || !!next.promotion ||
        !!next.captured || next.isKingsideCastle() || next.isQueensideCastle() ||
        !!rating && (rating.matches || rating.loss >= 50);
      setVariation(null);
      setPly(ply + 1);
      setEventNotice(special && eventMode !== "continue" ? `${next.san}: ${rating ? moveRating(rating).label : "Special move"}` : "");
      if (special && eventMode === "stop") setPlaying(false);
    };
    const timer = window.setTimeout(advance, delay);
    return () => window.clearTimeout(timer);
  }, [playing, ply, moves, eventMode, eventNotice, preview, moveSeconds, specialMoveSeconds]);

  useEffect(() => {
    if (!variation || !variationPlaying) return;
    if (variation.step >= variation.line.length) { setVariationPlaying(false); return; }
    const timer = window.setTimeout(() => {
      setVariation((current) => current ? { ...current, step: current.step + 1 } : null);
    }, moveSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [variation, variationPlaying, moveSeconds]);

  function showLine(best: boolean) {
    if (!move || !analysis) return;
    setPlaying(false);
    setEventNotice("");
    setPanel("analysis");
    setVariation({ title: best ? "Best move line" : "Played line", base: ply - 1, line: [...(best ? analysis.suggestedLine : analysis.playedLine)], step: 0 });
    setVariationPlaying(true);
  }

  const [selected, select] = useState<Square | null>(null);
  const [promotion, promote] = useState<{choices: Move[]; point: PromotionPosition} | null>(null);
  const [panel, setPanel] = useState("analysis");
  const list = useRef<HTMLElement>(null);
  const step = variation?.step ?? ply;
  const total = variation?.line.length ?? moves.length;
  const running = preview ? variationPlaying : playing;
  const extra = extraSuggestion?.fen === positionFen ? extraSuggestion : null;
  const advantage = preview ? reviewAdvantage(position, extra?.score, extra?.san === null) : recordedAdvantage;
  const opening = useMemo(() => {
    if (!variation) return marks.slice(0, ply).filter(Boolean).at(-1);
    return bookMarks(position.history({ verbose: true })).filter(Boolean).at(-1);
  }, [variation, marks, ply, position]);
  const motif = situation(preview ? position : historicPosition, last);
  const legal = selected ? position.moves({square:selected, verbose:true}) : [];
  useEffect(() => {
    select(null);
    promote(null);
  }, [positionFen, view, reviewTab]);
  useEffect(() => {
    const nav = list.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="step"]');
    if (nav && active) nav.scrollTop += active.getBoundingClientRect().top - nav.getBoundingClientRect().top - nav.clientHeight / 2 + active.offsetHeight / 2;
    else if (nav) nav.scrollTop = 0;
  }, [ply, panel, reviewTab, showMoveAccuracy, showMoveTime]);

  function pause() {
    setPlaying(false);
    setVariationPlaying(false);
    setEventNotice("");
  }
  function startWhatIf() {
    pause();
    select(null);
    promote(null);
    setVariation({ title: "What if", base: ply, line: [], step: 0 });
    setPanel("analysis");
  }
  function branch(candidate: Move) {
    if (!variation || !editing) return;
    pause();
    select(null);
    promote(null);
    const line = [...variation.line.slice(0, variation.step), candidate.san];
    setVariation({ ...variation, line, step: line.length });
  }
  function tryMove(from: Square, to: Square, point: PromotionPosition) {
    if (!editing) return;
    const choices = position.moves({square:from, verbose:true}).filter(m => m.to === to);
    if (choices.length > 1) promote({choices, point});
    else if (choices.length) branch(choices[0]);
    else select(position.get(to)?.color === position.turn() && from !== to ? to : null);
  }
  function seek(index: number) {
    pause();
    if (variation) setVariation({...variation, step: Math.max(0, Math.min(total,index))});
    else jump(index);
  }
  function togglePlay() {
    if (running) return pause();
    if (!total) return;
    if (step === total) seek(0);
    if (preview) setVariationPlaying(true);
    else setPlaying(true);
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (symbols.current?.open || reviewTab !== "board" || promotion || event.altKey || event.ctrlKey || event.metaKey ||
          (event.target instanceof Element && event.target.closest("input,select,textarea,[contenteditable]"))) return;
      switch (event.key) {
        case "ArrowLeft": seek(step-1); break;
        case "ArrowRight": seek(step+1); break;
        case "Home": seek(0); break;
        case "End": seek(total); break;
        case "Escape": if (selected) select(null); else if (preview) jump(ply); break;
        case " ": if (event.target instanceof HTMLButtonElement) return; togglePlay(); break;
        default: return;
      }
      event.preventDefault();
    }
    window.addEventListener("keydown",key);
    return () => window.removeEventListener("keydown",key);
  });

  const errors = moves.flatMap((_, index) => analyses[index]?.loss >= 50 ? [index+1] : []);
  const nextError = errors.find(index => index > ply) ?? errors[0];

  function jump(index: number) {
    pause();
    select(null);
    promote(null);
    setVariation(null);
    setPly(Math.max(0, Math.min(moves.length, index)));
  }

  return (
    <section className="game-review personal-review" data-panel={panel} data-review-tab={reviewTab} aria-labelledby="review-title">
      <header>
        <h2 id="review-title">Game review</h2>{flip}
      <nav className="review-screen-tabs arena-segmented" aria-label="Review sections">{[["board", "Replay"], ["accuracy", "Accuracy"], ["skills", "Skills"], ["assistance", "Fair play"], ["options", "Options"]].map(([id, label]) => <button key={id} aria-pressed={reviewTab === id} onClick={() => {setPlaying(false);setVariationPlaying(false);setReviewTab(id!);}}>{label}</button>)}
        <button type="button" aria-haspopup="dialog" onClick={() => { pause(); symbols.current?.showModal(); }}>Symbols</button>
      </nav>
        <button type="button" onClick={onClose} >{closeLabel}</button>
      </header>
      <dialog ref={symbols} className="review-symbols" aria-labelledby="review-symbols-title">
        <div className="symbols-heading">
          <h3 id="review-symbols-title">Move symbols</h3>
          <button type="button" onClick={() => symbols.current?.close()}>Close</button>
        </div>
        <p>Grades show the estimated loss compared with the engine’s best move. One pawn equals 100 centipawns.</p>
        <dl>
          {RATINGS.map((rating, index) => {
            const next = RATINGS[index + 1];
            return <div key={rating.key}>
              <dt className={`move-rating rating-${rating.key}`}><b>{rating.icon}</b>{rating.label}</dt>
              <dd>{rating.key === "best" ? "Top score, including ties" :
                next ? `${rating.threshold}–${next.threshold - 1} centipawns` : `${rating.threshold}+ centipawns`}</dd>
            </div>;
          })}
        </dl>
      </dialog>
      <div className="review-layout" hidden={reviewTab !== "board" && reviewTab !== "options"}>
        <aside className="review-move-column" aria-label="All game moves">
          <div className="review-player-headings" aria-label="Move columns">
            {(["w", "b"] as const).map((side) => <div key={side}>
              <span className="review-player-role">{!spectating && `${side === color ? "USER" : opponentKind === "human" ? "OPPONENT" : "BOSS"} / `}{side === "w" ? "White" : "Black"}</span>
              <strong><PlayerName name={side === color ? playerName : opponent} nationality={side === color ? playerNationality : opponentNationality} avatar={side === color ? playerAvatar : opponentAvatar} /></strong>
              {side !== color && opponentKind === "human" && opponentElo !== null && <small title="Online rating at game start">{opponentElo} Elo</small>}
            </div>)}
          </div>
          <nav ref={list} className="review-moves" data-expanded={showMoveAccuracy || showMoveTime} aria-label="Review move list">
            {moves.map((item, index) => <button key={index} title={marks[index]} aria-current={ply === index + 1 ? "step" : undefined} onClick={() => { jump(index + 1); setPanel("analysis"); }}>
              <span className="review-side" data-side={item.color} role="img" aria-label={item.color === "w" ? "White" : "Black"} />
              <span className="review-move-notation">{Math.floor(index / 2) + 1}. {item.san}</span>
              <RatingBadge failed={failed} analysis={analyses[index]} />
              {marks[index] && <BookOpen size={14} aria-label={marks[index]} />}
              {showMoveAccuracy && <AccuracyBadge analysis={analyses[index]} failed={failed} />}
              {showMoveTime && timings[index] !== null && <span className="review-move-time" aria-label={`Time spent: ${formatMoveTime(timings[index])}`}>{formatMoveTime(timings[index])}</span>}
            </button>)}
          </nav>
          {moves.length > 0 && <div className="replay-chart">
            <h3>Advantage · White above, Black below</h3>
            <AdvantageChart moves={moves} analyses={analyses} ply={ply} select={jump} />
          </div>}
        </aside>
        <div className="review-board-column">
          <section className="review-advantage" aria-label={preview ? "Variation evaluation" : "Position evaluation"}>
            <div className="review-advantage-heading" aria-live="polite">
              <strong>{advantage.label}</strong><span>{advantage.score}</span>
            </div>
            {!preview && <span className="review-advantage-change">Change from previous: <strong>{evaluationChange ?? "—"}</strong></span>}
            <span className="review-turn">{finished ? motif : (position.turn() === "w" ? "White" : "Black") + " to move"}</span>
            <div className={`review-advantage-track${advantage.pending ? " review-advantage-pending" : ""}`} role="img" aria-label={`${advantage.label}, evaluation ${advantage.score}`}>
              <div className="review-advantage-white" style={{ width: `${advantage.whitePercent}%` }} />
            </div>
          </section>
          <div className="analysis-stage">
          <div ref={boardFrame} className="review-board-frame" style={{ "--review-board-width": boardWidth === null ? undefined : `${boardWidth}px` } as CSSProperties}>
          <div className="review-board chessboard" style={{ "--board-square-light": light, "--board-square-dark": dark } as CSSProperties} aria-label={preview ? variation.title + " chessboard" : "Replay chessboard"}>
            <BoardAnnotations coordinates={showCoordinates} color={view} positionKey={positionFen} />
            {rows.flatMap((row, rowIndex) => row.map((piece, columnIndex) => {
              const file = String.fromCharCode(97 + (view === "w" ? columnIndex : 7 - columnIndex));
              const rank = view === "w" ? 8 - rowIndex : rowIndex + 1;
              const square = `${file}${rank}` as Square;
              const canDrag = editing && piece?.color === position.turn();
              const target = legal.find(m => m.to === square);
              const artwork = piece && <PieceArtwork type={piece.type} color={piece.color} theme={reviewTheme} fitToSquare />;
              return <DragSquare key={square} square={square} positionKey={positionFen + view} canDrag={canDrag}
                artwork={artwork} onPointerDownCapture={pause} onPickUp={() => select(square)} onMovePiece={tryMove}
                aria-pressed={selected === square} data-legal={target ? target.captured ? "capture" : "move" : undefined}
                onClick={event => {
                  pause();
                  const rect = event.currentTarget.getBoundingClientRect();
                  if (selected) tryMove(selected, square, {x:rect.left,y:rect.top});
                  else if (canDrag) select(square);
                }} className={`square square-${(rowIndex + columnIndex) % 2 ? "dark" : "light"}${last && (last.from === square || last.to === square) ? " review-highlight" : ""}${last?.from === square ? " square-last-from" : ""}${last?.to === square ? " square-last-to" : ""}`} aria-label={`${square}${piece ? ` ${piece.color === "w" ? "White" : "Black"} ${piece.type}` : ""}`}>
                {piece && <span className="chess-piece">{artwork}</span>}
                {!preview && piece && move?.to === square && <span className={`review-piece-rating rating-${boardRating.key}`} role="img" aria-label={boardRating.label} title={boardRating.label}>{boardRating.icon}</span>}
              </DragSquare>;
            }))}
            {arrow && <svg className="review-best-arrow" viewBox="0 0 8 8" role="img" aria-label={`Best move: ${arrow.san}, ${arrow.from} to ${arrow.to}`} data-from={arrow.from} data-to={arrow.to}><path d={arrow.path} /></svg>}
          </div>
          <BoardResizeHandle onResize={resizeReviewBoard} fitToStageHeight={false} />
          </div>
          </div>
          {promotion && <PromotionMenu position={promotion.point} theme={reviewTheme} color={position.turn()}
            onCancel={() => promote(null)} onChoose={type => branch(promotion.choices.find(m => m.promotion === type)!)} />}
          <div className="review-board-size" hidden={reviewTab !== "options"}>
            <label htmlFor="review-board-size">Board size <output>{boardWidth === null ? "Auto" : `${boardWidth}px`}</output></label>
            <input id="review-board-size" aria-label="Review board size" type="range" min="240" max="1200" step="10" value={boardWidth ?? Math.max(240, Math.min(1200, boardPixels))} onChange={event => resizeReviewBoard(Number(event.target.value))} />
            <button type="button" onClick={() => resizeReviewBoard(undefined)}>Auto-fit board</button>
            <small>Drag the corner or use the slider. Saved on this device; fits the available space.</small>
          </div>
          <div className="review-controls" hidden={reviewTab !== "board"}>
            <button aria-label="Start" title="Start (Home)" disabled={!step} onClick={() => seek(0)}><SkipBack /></button>
            <button aria-label="Previous" title="Previous (←)" disabled={!step} onClick={() => seek(step-1)}><ChevronLeft /></button>
            <button className="transport-play" aria-label={preview ? running ? "Pause line" : "Play line" : undefined} disabled={!total} onClick={togglePlay}>{running ? <Pause /> : <Play />}{running ? "Pause" : "Play"}</button>
            <button aria-label="Next" title="Next (→)" disabled={step===total} onClick={() => seek(step+1)}><ChevronRight /></button>
            <button aria-label="End" title="End (End)" disabled={step===total} onClick={() => seek(total)}><SkipForward /></button>
            <button type="button" className="review-what-if" disabled={!preview && !canContinue}
              title={!preview && !canContinue ? "Go back to a position with legal moves" : undefined}
              onClick={() => preview ? jump(ply) : startWhatIf()}>{preview ? "Return to game" : "What if?"}</button>
          </div>
          <div className="review-scrubber" hidden={reviewTab !== "board"}>{variation?.title ?? "Game"} · {step} / {total}
            <input aria-label="Replay position" type="range" min="0" max={total} value={step} onChange={event => seek(Number(event.target.value))} />
          </div>

          <nav className="analysis-panels" hidden={reviewTab !== "board"}>
            {["analysis","moves"].map(name => <button key={name} aria-pressed={panel===name} onClick={() => setPanel(name)}>{name}</button>)}
          </nav>
        </div>
        <aside className="review-details">
          {reviewTab === "board" && <>
          <div className="analysis-context" aria-live="polite">
            {opening && <strong><BookOpen size={16}/> {opening}</strong>}
            {motif && <strong>{motif}</strong>}
            {preview && arrow && <span>Engine suggests <b>{arrow.san}</b></span>}
            {eventNotice && <span role="status">{eventNotice} · {playing ? "Extra pause" : "Paused"}</span>}
          </div>
          {!preview && <>
          <p role="status">{failed ? "Analysis unavailable. Replay is still available." : `Analyzed ${Object.keys(analyses).length} of ${moves.length} moves`}</p>
          <section className="review-suggestion" aria-live="polite">

            <h3><NotationText text={move ? `${Math.floor((ply - 1) / 2) + 1}${move.color === "w" ? "." : "..."} ${move.san}` : "Starting position"}/></h3>
            <p><NotationText text={move ? `${move.color === "w" ? "White" : "Black"} played ${move.san}.` : moves.length ? "Choose Play or Next to start the replay." : "No moves were played in this game."}/></p>
            {move && <RatingBadge failed={failed} analysis={analysis} />}
            {move && <p className="review-selected-accuracy">Move accuracy: <AccuracyBadge analysis={analysis} failed={failed} /></p>}
            {move && <p className="review-selected-time">Time spent on this move: <strong>{formatMoveTime(timings[ply - 1])}</strong></p>}
            {analysis && !preview && !analysis.matches && <p className="grade-summary">{lossLabel(analysis)} · Try <strong>{analysis.suggested}</strong></p>}
            <div className="review-move-actions">
              <button type="button" disabled={!nextError || nextError===ply} onClick={()=>jump(nextError)}>Next error</button>
              <button className="review-explain-toggle" type="button" disabled={!move || !analysis} aria-expanded={explainOpen} aria-controls="review-move-explanation" onClick={() => {
                setPlaying(false);
                setEventNotice("");
                setExplainOpen(!explainOpen);
              }}>{explainOpen ? "Hide explanation" : "Explain"}</button>
              <button type="button" disabled={!move || !analysis} onClick={() => showLine(true)}>Best move</button>
              <button disabled={!analysis} onClick={() => showLine(false)}>Played line</button>
            </div>
            {move && !analysis && <p>{failed ? "No suggestion available." : "Analyzing this position..."}</p>}
            {explainOpen && analysis && <div id="review-move-explanation">
              <p className="review-explanation"><NotationText text={analysis.explanation}/></p>
              <div className="review-lines">
                <p><strong>Played line:</strong> <NotationText text={analysis.playedLine.join(" / ")}/></p>
                {!analysis.matches && <p><strong>Better line:</strong> <NotationText text={analysis.suggestedLine.join(" / ")}/></p>}
                <small>Each line shows the move and the strongest immediate reply found. Deeper tactics may change the assessment.</small>
              </div>
            </div>}
          </section>

          </>}
          {variation && <section className="review-variation" aria-label={variation.title}>
            <strong>{variation.title}</strong>
            {ply < moves.length && <button className="review-resume" title="Resume the original game" onClick={() => { jump(ply); setPlaying(true); }}>Resume</button>}
            <ol>{variation.line.map((san, index) => <li key={index}>
              <button type="button" aria-current={variation.step === index + 1 ? "step" : undefined} aria-label={`Show position after ${san}`} onClick={() => {
                setVariationPlaying(false);
                setVariation({ ...variation, step: index + 1 });
              }}>{san}</button>
            </li>)}</ol>
            <p role="status">{editing && variation.step === variation.line.length ? `Play a legal move for ${position.turn() === "w" ? "White" : "Black"}.` :
              variation.step === variation.line.length ? "Line complete." : `Step ${variation.step} / ${variation.line.length}.`} Game paused at position {ply}.</p>
          </section>}
          </>}
          <div className="review-settings-bottom" hidden={reviewTab !== "options"}>
          <div className="review-appearance" role="group" aria-label="Review settings">
            <label>Review piece theme
              <select value={reviewTheme} disabled={themeLoading} onChange={(event) => void changeReviewTheme(event.target.value)}>
                {PIECE_CHOICES.map((choice) => <option key={choice.id} value={choice.id}>{choice.label}</option>)}
              </select>
            </label>
            <label className="review-coordinate-toggle"><input type="checkbox" checked={showCoordinates} onChange={(event) => setPreferences((current) => ({ ...current, showCoordinates: event.target.checked }))} /> Show board coordinates</label>
            <label className="review-coordinate-toggle">
              <input type="checkbox" checked={showMoveAccuracy} onChange={event => setPreferences({...preferences, showMoveAccuracy: event.target.checked})} />
              Show accuracy on move cards
            </label>
            <label className="review-coordinate-toggle">
              <input type="checkbox" checked={showMoveTime} onChange={event => setPreferences({...preferences, showMoveTime: event.target.checked})} />
              Show time spent on move cards
            </label>
          <label className="review-speed-setting">Seconds per move
            <select value={moveSeconds} onChange={(event) => {
              const seconds = Number(event.target.value);
              setPreferences((current) => ({ ...current, moveSeconds: seconds }));
            }} aria-describedby="review-speed-note">
              {!MOVE_SPEEDS.includes(moveSeconds) && <option value={moveSeconds}>{moveSeconds} seconds (saved)</option>}
              {MOVE_SPEEDS.map((seconds) => <option key={seconds} value={seconds}>{seconds} {seconds === 1 ? "second" : "seconds"}</option>)}
            </select>
          </label>
          <p id="review-speed-note" className="review-note">Applies to replay and best-move lines.</p>
          <label className="review-event-setting">On special moves
            <select value={eventMode} onChange={(event) => { setEventMode(event.target.value); setEventNotice(""); }}>
              <option value="continue">Keep playing</option><option value="pause">Wait extra time</option><option value="stop">Stop until I press Play</option>
            </select>
          </label>
          {eventMode === "pause" && <label className="review-event-setting">Extra wait on special moves
            <select value={specialMoveSeconds} aria-describedby="review-special-wait-note" onChange={(event) => {
              const seconds = Number(event.target.value);
              if (SPECIAL_MOVE_WAITS.includes(seconds)) setPreferences((current) => ({ ...current, specialMoveSeconds: seconds }));
            }}>
              {SPECIAL_MOVE_WAITS.map((seconds) => <option key={seconds} value={seconds}>{seconds.toFixed(1)} seconds</option>)}
            </select>
          </label>}
          {eventMode === "pause" && <p id="review-special-wait-note" className="review-note">Adds {specialMoveSeconds.toFixed(1)} seconds to the normal move delay.</p>}
          <p className="review-note">Special moves: best moves, inaccuracies or worse, captures, checks, castling and promotions.</p>
          </div>
          {themeLoading && <p role="status">Loading review theme...</p>}
          {themeError && <p role="alert">{themeError}</p>}
          {savingFailed && <p role="alert">Review preferences could not be saved in this browser. Your choices still apply while this page is open.</p>}
          </div>

        </aside>
      </div>
      <section className="review-accuracy" aria-labelledby="review-accuracy-title">
        <h3 id="review-accuracy-title">Game accuracy</h3>
        <div className="review-accuracy-scores">
          {([color, color === "w" ? "b" : "w"] as const).map((side) => {
            const accuracy = reviewAccuracy(moves, analyses, side);
            return <div key={side}>
              <span>{side === color ? playerName : opponent} / {side === "w" ? "White" : "Black"}</span>
              <strong>{accuracy.score === null ? "—" : `${accuracy.score.toFixed(1)}%`}</strong>
              <small>{accuracy.expected === 0 ? "No moves played" : `${accuracy.analyzed} / ${accuracy.expected} moves analyzed${accuracy.analyzed < accuracy.expected ? failed ? " · Partial analysis" : " · Updating" : " · Complete"}`}</small>
            </div>;
          })}
        </div>
        <ReviewBreakdown moves={moves} analyses={analyses} ply={ply} select={index=>{jump(index);setReviewTab("board");}} />
        <p className="review-note">Estimated from this review engine's move-evaluation loss. Overall accuracy is the average of each side's analyzed move scores.</p>
        <details className="review-skill-method">
          <summary>How accuracy is calculated</summary>
          <p>Best ties the top score. Excellent loses under 0.20 pawns, Good under 0.50, Inaccuracy under 1 and Mistake under 2. Larger losses, including exactly 2, are blunders. Next error visits inaccuracies and worse for both sides.</p>
          <p>A best-scoring move earns 100%. Each pawn of evaluation loss halves the score: 0.5 pawns gives 70.7%, 1 pawn gives 50%, and 2 pawns gives 25%. Scores use the short review search and may change with deeper analysis.</p>
        </details>
      </section>
      <section className="review-assistance" aria-labelledby="review-assistance-title">
        <h3 id="review-assistance-title">Assistance assessment</h3>
        {postGameAction && <div className="review-controls">{postGameAction}</div>}
        <div className="review-assistance-grid">
          {([color, color === "w" ? "b" : "w"] as const).map((side) => {
            const agreement = reviewEngineAgreement(moves, analyses, side);
            const isPlayer = side === color;
            const isHuman = isPlayer || opponentKind === "human";
            const assessment = assessments[side];
            const tone = !isHuman || assessment.level === "strong" ? "red" : assessment.level === "elevated" ? "yellow" : assessment.level === "insufficient" ? "neutral" : "green";
            const Icon = tone === "green" ? CheckCircle2 : tone === "yellow" ? TriangleAlert : CircleAlert;
            const sideTimes = timings.filter((time, index): time is number => time !== null && moves[index].color === side).sort((a, b) => a - b);
            const medianTime = sideTimes.length ? (sideTimes[Math.floor((sideTimes.length - 1) / 2)] + sideTimes[Math.floor(sideTimes.length / 2)]) / 2 : null;
            return <article key={side} aria-label={`${isPlayer ? "Player" : opponentKind === "human" ? "Opponent" : "Bot"} assistance assessment`}>
              <h4><PlayerName name={isPlayer ? playerName : opponent} nationality={isPlayer ? playerNationality : opponentNationality} avatar={isPlayer ? playerAvatar : opponentAvatar} /> / {side === "w" ? "White" : "Black"}</h4>
              <p className={`review-assistance-verdict assistance-${tone}`}><Icon size={22} aria-hidden="true" />{isHuman ? assessment.label : "Known automated opponent"}</p>
              <p className="review-note">{isHuman ? assessment.level === "insufficient" ? "At least 12 analyzed positions after the opening are needed. Forced play, checks and reduced endgames are excluded." : "Heuristic pattern assessment, not a cheating verdict or a probability. A green check means few indicators, not proof of unassisted play." : "This is the built-in bot, so automated play is expected."}</p>
              {isHuman && assessment.signals.length > 0 && <ul className="review-assistance-signals">{assessment.signals.map(signal => <li key={signal}>{signal}</li>)}</ul>}
              <dl>
                <div><dt>Review engine agreement</dt><dd>{agreement.agreement === null ? "—" : `${agreement.agreement.toFixed(1)}%`}</dd></div>
                <div><dt>Best-scoring moves</dt><dd>{agreement.matches} / {agreement.analyzed}</dd></div>
                <div><dt>Longest matching run</dt><dd>{agreement.analyzed ? `${agreement.longestStreak} moves` : "—"}</dd></div>
                <div><dt>Positions used in assessment</dt><dd>{assessment.considered} / {assessment.available}</dd></div>
                <div><dt>Move times recorded</dt><dd>{sideTimes.length} / {agreement.expected}</dd></div>
                <div><dt>Median turn time</dt><dd>{formatMoveTime(medianTime)}</dd></div>
              </dl>
              <p className="review-note">{sideTimes.length ? timingSource === "server" ? "Times recorded by the game server. They include network delay and reconnect waits." : "Times recorded on this device. Pauses and reloads can affect them; they are not independently verified." : "Move timing was not recorded for this game. Missing times are not estimated."}</p>
              <small>{agreement.expected === 0 ? "No moves played" : `${agreement.analyzed} / ${agreement.expected} moves analyzed${agreement.analyzed < agreement.expected ? failed ? " · Partial analysis" : " · Updating" : " · Complete"}`}</small>
            </article>;
          })}
        </div>
        <details className="review-skill-method">
          <summary>What this assessment can tell you</summary>
          <p>Agreement counts moves tied for the best score in the short review search. Runs count consecutive analyzed turns for that side; missing analysis breaks a run. Opening knowledge, forced moves and straightforward positions can all produce high agreement. A low score also cannot rule out occasional help.</p>
          <p>The four indicator levels combine agreement, average evaluation loss and matching runs in eligible positions. Consistent turn times may strengthen a pattern only with at least 12 measured moves, excluding sub-0.5-second premoves and interruptions over two minutes. Strong indicators require at least 25 analyzed positions and 20 server-timed moves. Device timings cannot produce the strongest level.</p>
          <p>These rules are not calibrated against assisted and unassisted players. The short engine search, limited sample and absence of cross-game context prevent reliable claims of certainty. Missing timing or analysis is shown explicitly.</p>
          <p><a href="https://support.chess.com/en/articles/8568369-what-do-i-need-to-know-about-fair-play-on-chess-com" target="_blank" rel="noreferrer">Why accuracy and fair-play detection are different</a></p>
        </details>
      </section>
      <section className="review-skills" aria-labelledby="review-skills-title">
        <div className="review-elo-scores" aria-label="Player Elo scores">
          <div><span>{playerName} · ESTIMATE</span><strong>{playerElo === null ? "—" : `~${playerElo}`}</strong><small>{playerElo === null ? "Three analyzed moves needed" : "Estimated from this game"}</small></div>
          {opponentElo !== null && <div><span>{opponent} · {opponentKind === "human" ? "ONLINE ELO" : "LADDER RATING"}</span><strong>{opponentElo}</strong><small>{opponentKind === "human" ? "Online rating at game start" : "Progression rating"}</small></div>}
        </div>
        <h3 id="review-skills-title">{spectating ? `${playerName}’s estimated Elo by skill` : "Your estimated Elo by skill"}</h3>
        <p className="review-note">{playerName} · {color === "w" ? "White" : "Black"} · {failed ? "Partial analysis" : Object.keys(analyses).length < moves.length ? "Updating as moves are analyzed" : "Game analysis complete"}</p>
        <dl className="review-skill-grid">
          {skillRatings.map((skill) => <div key={skill.name}>
            <dt>{skill.name}</dt>
            <dd>{skill.elo === null ? <span className="review-skill-empty">Not enough moves</span> : <><strong>~{skill.elo}</strong> <span>Elo</span></>}</dd>
            <small>{skill.moves} analyzed {skill.moves === 1 ? "move" : "moves"}{skill.moves < 3 ? " · 3 needed" : ""}</small>
          </div>)}
        </dl>
        <details className="review-skill-method">
          <summary>How these estimates work</summary>
          <p>Rough single-game estimates from average move-evaluation loss, not official or calibrated Elo ratings. Opening covers the first 10 moves per side; Endgame covers positions with at most 13 points of combined non-pawn, non-king material. Tactics covers captures, checks, promotions and forcing analyzed lines, including missed opportunities. Strategy covers quiet moves between opening and endgame. Tactical moves can also count toward a game phase.</p>
          <p>At least 3 analyzed moves are needed per skill; small samples are less reliable. Lower average loss produces a higher estimate on a 400–2400 scale, rounded to 50 Elo. The review engine has limited depth, so deeper tactics may change the assessment.</p>
        </details>
      </section>
    </section>
  );
}

function bestMoveArrow(from: Square, to: Square, color: PieceColor) {
  const center = (square: Square) => {
    const file = square.charCodeAt(0) - 97;
    const rank = Number(square[1]) - 1;
    return { x: (color === "w" ? file : 7 - file) + 0.5, y: (color === "w" ? 7 - rank : rank) + 0.5 };
  };
  const start = center(from), end = center(to);
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const dx = (end.x - start.x) / length, dy = (end.y - start.y) / length;
  const neck = { x: end.x - dx * 0.48, y: end.y - dy * 0.48 };
  const offset = (point: { x: number; y: number }, width: number) => `${point.x - dy * width},${point.y + dx * width}`;
  return `M ${offset(start, 0.11)} L ${offset(neck, 0.11)} L ${offset(neck, 0.32)} L ${end.x},${end.y} L ${offset(neck, -0.32)} L ${offset(neck, -0.11)} L ${offset(start, -0.11)} Z`;
}

function RatingBadge({ analysis, failed }: { analysis?: MoveAnalysis; failed: boolean }) {
  const rating = analysis ? moveRating(analysis) : missingGrade(failed);
  return <span className={"move-rating rating-" + rating.key} title={analysis ? lossLabel(analysis) : rating.label}><b aria-hidden="true">{rating.icon}</b> {rating.label}</span>;
}
function missingGrade(failed: boolean) {
  return {key:"pending", label:failed ? "Unrated" : "Analyzing move", icon:failed ? "—" : <Hourglass size={13} aria-hidden="true" />};
}

function AccuracyBadge({ analysis, failed }: { analysis?: MoveAnalysis; failed: boolean }) {
  const accuracy = moveAccuracy(analysis);
  const label = accuracy === null ? failed ? "Accuracy unavailable" : "Accuracy pending" : `${accuracy.toFixed(1)}% accuracy`;
  return <span className="review-move-accuracy" aria-label={label} title={label}>{accuracy === null ? "—" : `${accuracy.toFixed(1)}%`}</span>;
}
