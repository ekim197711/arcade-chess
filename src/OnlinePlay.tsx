import { useBoardView, useLiveHistory } from "./BoardView";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Chess, type Square, type PlayMode } from "./chess";
import { supabase, supabaseConfiguration } from "./supabase";
import { PieceArtwork, type PieceStyle } from "./PieceArtwork";
import { BoardSquare, BoardPanel, ChessBoardFrame, PremoveControl } from "./BoardShared";
import { BoardAnnotations } from "./BoardAnnotations";
import type { BoardSound } from "./soundThemes";
import { PromotionMenu, type PromotionPiece } from "./PromotionMenu";
import { premoveBoard, usePremoveQueue } from "./premoves";
import { GameReview } from "./GameReview";
import { OnlineResult } from "./OnlineResult";
import { OpponentHistoryLink } from "./OpponentHistory";
import { PagedItems } from "./PagedItems";
import { OnlineSocial } from "./OnlineSocial";
import { PlayerName } from "./PlayerIdentity";
import { PlayerReport } from "./PlayerReport";
import { clockRemaining, formatClock, gamePlayer, reconnectDeadline, predictOnlineMove, predictionWasSaved, ONLINE_TIME_CONTROLS, type OnlineGame, type OnlineProfile, type OnlinePremove, type OnlineMovePrediction } from "./onlineChess";
import "./online.css";
import { invalidateHomeData } from "./homeDataCache";
import { useMusicPause } from "./musicActivity";

type Reply = { game?: OnlineGame | null; profile?: OnlineProfile; queued?: boolean; fallback_at?: string; server_now: string; error?: string; edge_required?: boolean;
  presence?: Pick<OnlineGame,"version"|"white_seen_at"|"black_seen_at"|"white_disconnected_at"|"black_disconnected_at"> & { game_id: string } };
type Props = {
  userId: string; route: string; navigate: (route: string) => void; theme: PieceStyle; light: string; dark: string;
  appearance: ReactNode; boardWidth?: number; onBoardResize: (width: number | undefined) => void; loadingPieceStyle: boolean;
  onSound: (sound: BoardSound) => void;
  onMusicResult?: (result: "win" | "loss") => void;
  onMoveSound: (move: ReturnType<Chess["move"]>, position: Chess, side: "w" | "b") => void;
};
export function OnlinePlay({ userId, route, navigate, theme, light, dark, appearance, boardWidth, onBoardResize, loadingPieceStyle, onSound, onMusicResult, onMoveSound }: Props) {
  const boardFrameRef = useRef<HTMLDivElement>(null);
  const parts = route.split("/");
  const reviewing = parts[1] === "review";
  const opponentHistoryMatch = reviewing && parts[3] === "opponent" ? parts[4] : undefined;
  const newMatch = parts[1] === "new";
  const gameId = reviewing ? parts[2] : newMatch ? undefined : parts[1];
  const [game, setGame] = useState<OnlineGame | null>(null);
  useMusicPause(!reviewing && !!gameId && !game?.result);
  const [profile, setProfile] = useState<OnlineProfile | null>(null);
  const [minutes, setMinutes] = useState(newMatch && ONLINE_TIME_CONTROLS.some(time => time === Number(parts[2])) ? Number(parts[2]) : 5);
  const [mode, setMode] = useState<PlayMode>(newMatch && parts[3] === "freestyle" ? "freestyle" : "standard");
  const [lobbyTab, setLobbyTab] = useState("play");
  const [battleTab, setBattleTab] = useState("match");
  const [queued, setQueued] = useState(false);
  const [fallbackAt, setFallbackAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<OnlineGame[]>([]);
  const [historyMode, setHistoryMode] = useState<"mine" | "community">("mine");
  const [historyLimit, setHistoryLimit] = useState(20);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; x: number; y: number; queued?: boolean } | null>(null);
  const [resignConfirm, setResignConfirm] = useState(false);
  const { premoves, setPremoves, takePremove } = usePremoveQueue<OnlinePremove>();
  const [notice, setNotice] = useState("");
  const [prediction, setPrediction] = useState<OnlineMovePrediction | null>(null);
  const predictionRef = useRef<OnlineMovePrediction | null>(null);
  const soundedPrediction = useRef<OnlineMovePrediction | null>(null);
  function updatePrediction(next: OnlineMovePrediction | null) { predictionRef.current = next; setPrediction(next); }
  const gameRef = useRef(game); gameRef.current = game;
  const tokenRef = useRef<string | null>(null);
  const pendingRequest = useRef<Promise<void> | null>(null);
  const soundPosition = useRef<OnlineGame | null>(null);
  const inFlight = useRef(false), mounted = useRef(true), offset = useRef(0), queueRef = useRef(false);
  const minutesRef = useRef(minutes); minutesRef.current = minutes;
  const modeRef = useRef(mode); modeRef.current = mode;
  const nextRefreshAt = useRef(0), refreshFailures = useRef(0), manualReconnect = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      invalidateHomeData(userId);
      if (queueRef.current) void supabase?.rpc("online_matchmake", { p_cancel: true, p_minutes: minutesRef.current, ...(modeRef.current === "freestyle" ? { p_mode: modeRef.current } : {}) });
    };
  }, []);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()+offset.current),200); return () => clearInterval(timer); }, []);

  useEffect(() => {
    let active = true;
    void supabase?.auth.getSession().then(({ data }) => { if (active) tokenRef.current = data.session?.access_token ?? null; });
    const subscription = supabase?.auth.onAuthStateChange((_event, session) => { tokenRef.current = session?.access_token ?? null; }).data.subscription;
    const disconnect = () => {
      const current = gameRef.current;
      if (!current || current.result || reviewing || !tokenRef.current) return;
      // Browser close is best effort. Missing heartbeats enforce the same deadline
      // if the browser is killed or the network disappears without this event.
      void fetch(`${supabaseConfiguration.url}/rest/v1/rpc/online_disconnect`, {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: supabaseConfiguration.key, Authorization: `Bearer ${tokenRef.current}` },
        body: JSON.stringify({ p_game: current.id }),
      }).catch(() => {});
    };
    const offline = () => setError("Connection lost. Reconnect within 20 seconds to avoid forfeiting.");
    window.addEventListener("pagehide", disconnect);
    window.addEventListener("offline", offline);
    return () => { active = false; subscription?.unsubscribe(); window.removeEventListener("pagehide", disconnect); window.removeEventListener("offline", offline); };
  }, [reviewing]);

  async function request(action: string, extra: Record<string, unknown> = {}, background = false): Promise<void> {
    if (!supabase) return;
    const refresh = action === "state" || action === "join";
    if (background && refresh && (manualReconnect.current || Date.now() < nextRefreshAt.current)) return;
    const mutation = action !== "state";
    if (inFlight.current) {
      if (!mutation) return;
      await pendingRequest.current;
      if (!mounted.current) return;
      return request(action, extra, background);
    }
    if (action === "move" && !predictionRef.current) return;
    let release!: () => void;
    pendingRequest.current = new Promise<void>(resolve => { release = resolve; });
    inFlight.current = true; if (mutation) setBusy(true);
    if (refresh) nextRefreshAt.current = Date.now() + 2000;
    let rejected = false;
    try {
      let response;
      if (action === "state") {
        const current = gameRef.current;
        response = await supabase.rpc("online_state", { p_game: gameId,
          p_version: predictionRef.current?.status !== "uncertain" && current && current.id === gameId ? current.version : null });
        if (!response.error && response.data?.edge_required) {
          response = await supabase.functions.invoke<Reply>("multiplayer", { body: { action: "state", game_id: gameId } });
        }
      } else if (action === "join" || action === "cancel") {
        response = await supabase.rpc("online_matchmake", { p_minutes: minutes, p_cancel: action === "cancel", ...(mode === "freestyle" ? { p_mode: mode } : {}) });
      } else response = await supabase.functions.invoke<Reply>("multiplayer", { body: { action, minutes, game_id: gameId, ...extra } });
      const data = response.data as Reply | null, failure = response.error;
      if (failure || !data || data.error) {
        let message = data?.error ?? (failure as { message?: string } | null)?.message;
        const code = (failure as { code?: string } | null)?.code ?? "";
        if (refresh && (code.startsWith("22") || ["42501", "PGRST202", "PGRST301", "PGRST302"].includes(code))) manualReconnect.current = true;
        const response = (failure as { context?: Response } | null)?.context;
        if (response instanceof Response) {
          rejected = response.status >= 400 && response.status < 500;
          if (rejected && refresh) manualReconnect.current = true;
          try { message = (await response.clone().json()).error ?? message; } catch { /* Keep the connection message. */ }
        }
        throw new Error(message ?? "Connection interrupted. Reconnect within 20 seconds; clocks keep running.");
      }
      if (!mounted.current) return;
      refreshFailures.current = 0; manualReconnect.current = false;
      offset.current = Date.parse(data.server_now)-Date.now(); setNow(Date.parse(data.server_now)); setError("");
      if (data.presence) {
        const { game_id, ...presence } = data.presence;
        setGame(current => current?.id === game_id && current.version === presence.version ? { ...current, ...presence } : current);
      }
      if (data.profile) setProfile(data.profile);
      if (data.game) {
        const next = data.game;
        queueRef.current = false; setQueued(false); setFallbackAt(null);
        setGame(current => current?.id === next.id && current.version>next.version ? current : next);
        const pending = predictionRef.current;
        if (pending && pending.base.id === next.id) {
          const saved = predictionWasSaved(pending, next);
          if (saved || next.result || action === "move" || pending.status === "uncertain") {
            updatePrediction(null);
            if (!saved) {
              setPremoves([]);
              soundedPrediction.current = null;
              if (!next.result) { setNotice("Move was not saved. The confirmed position has been restored; please choose your move again."); onSound("invalid"); }
            }
          }
        }
        if ((action === "join" || action === "cancel") && !gameId) navigate(`online/${next.id}`);
      } else if (data.queued !== undefined) {
        queueRef.current = data.queued; setQueued(data.queued);
        setFallbackAt(data.fallback_at ? Date.parse(data.fallback_at) : null);
      }
    } catch (failure) {
      if (refresh) {
        refreshFailures.current += 1;
        nextRefreshAt.current = Date.now() + Math.min(10_000, 2000 * 2 ** Math.min(refreshFailures.current - 1, 3));
      }
      if (mounted.current) {
        const message = failure instanceof Error ? failure.message : "Online play unavailable. Please retry.";
        if (action === "move" && predictionRef.current) {
          if (rejected) {
            setPremoves([]);
            updatePrediction(null); soundedPrediction.current = null; setNotice(`${message}. The confirmed position has been restored.`); onSound("invalid"); setError("");
          } else { updatePrediction({ ...predictionRef.current, status: "uncertain" }); setError(message); }
        } else setError(message);
      }
    } finally { inFlight.current = false; release(); if (mounted.current) { if (mutation) setBusy(false); setLoading(false); } }
  }
  useEffect(() => {
    let active = true;
    setGame(null); updatePrediction(null); soundedPrediction.current = null; setSelected(null); setPromotion(null); setPremoves([]); setResignConfirm(false); setLoading(true); setError(""); soundPosition.current = null;
    nextRefreshAt.current=0; refreshFailures.current=0; manualReconnect.current=false;
    if (gameId) { void request("state"); return; }
    void (async () => {
      const [player, activeGame] = await Promise.all([
        supabase!.from("online_players").select("*").eq("user_id",userId).maybeSingle(),
        supabase!.from("online_games").select("*").is("result",null).or(`white_id.eq.${userId},black_id.eq.${userId}`).limit(1).maybeSingle(),
      ]);
      if (!active) return;
      if (player.error || activeGame.error) setError("Online play is unavailable. Please retry.");
      else {
        setProfile(player.data as OnlineProfile | null);
        if (activeGame.data) { navigate(`online/${activeGame.data.id}`); return; }
        if (newMatch) { await request("join"); return; }
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [gameId, userId]);
  useEffect(() => {
    if (reviewing || (!queued && (!gameId || game?.result))) return;
    const timer = window.setInterval(() => void request(queued ? "join" : "state", {}, true), 2000);
    const focus = () => void request(queued ? "join" : "state", {}, true);
    window.addEventListener("online",focus); window.addEventListener("focus",focus); window.addEventListener("pageshow",focus);
    return () => { clearInterval(timer); window.removeEventListener("online",focus); window.removeEventListener("focus",focus); window.removeEventListener("pageshow",focus); };
  }, [queued, gameId, game?.result, reviewing, minutes, mode]);
  useEffect(() => {
    if (gameId) return;
    let active = true; setHistoryLoading(true);
    let query = supabase!.from("online_games").select("*").not("result","is",null).order("finished_at",{ ascending: false }).limit(historyLimit);
    if (historyMode === "mine") query = query.or(`white_id.eq.${userId},black_id.eq.${userId}`);
    void query.then(({ data, error: failure }) => {
      if (!active) return; setHistoryLoading(false);
      if (failure) setError("Could not load online history. Please retry."); else setHistory(data as OnlineGame[]);
    });
    return () => { active = false; };
  }, [gameId, historyMode, historyLimit, userId]);
  const displayGame = prediction?.game ?? game;
  useEffect(() => { setPromotion(null); }, [displayGame?.fen]);
  const confirmedPosition = useMemo(() => { const chess = new Chess(); if (game?.pgn) chess.loadPgn(game.pgn); return chess; },[game?.pgn]);
  const confirmedMoves = useMemo(() => confirmedPosition.history({ verbose: true }), [confirmedPosition]);
  const position = useMemo(() => { if (!prediction) return confirmedPosition; const chess = new Chess(); chess.loadPgn(prediction.game.pgn); return chess; }, [confirmedPosition, prediction]);
  const moveHistory = useMemo(() => position.history({ verbose: true }), [position]);
  const side = game?.black_id === userId ? "b" : "w";
  const {view, flip} = useBoardView(side);
  const {past, ply, seek, controls, lastMove} = useLiveHistory(game?.id, moveHistory, () => {
    setSelected(null); setPremoves([]); setPromotion(null);
  });
  const participant = game?.white_id === userId || game?.black_id === userId;
  const canMove = !!game && participant && !game.result && game.turn === side && !prediction && !busy && !error;
  const canInteract = !past && !!game && participant && !game.result && (!busy || !!prediction) && !error && !reviewing;
  const premoveTurn = canInteract && displayGame?.turn !== side;
  const plannedBoard = useMemo(() => premoveBoard(position, promotion?.queued ? [promotion, ...premoves] : premoves, side), [position, premoves, promotion, side]);
  const queuingPremove = premoveTurn || premoves.length > 0;
  useEffect(() => {
    setSelected(square => square && plannedBoard.get(square)?.color === side ? square : null);
  }, [plannedBoard, side]);
  const legal = useMemo(() => selected ? queuingPremove ? plannedBoard.targets(selected) : position.moves({ square: selected, verbose: true }).map(move => move.to) : [], [selected, queuingPremove, plannedBoard, position]);

  const opponentSide = side === "w" ? "b" : "w";
  const opponentDeadline = game ? reconnectDeadline(game, opponentSide) : null;
  const opponentSeen = game ? Date.parse(opponentSide === "w" ? game.white_seen_at : game.black_seen_at) : now;
  const opponentDisconnected = game && (opponentSide === "w" ? game.white_disconnected_at : game.black_disconnected_at);
  const opponentReconnecting = opponentDeadline !== null && (!!opponentDisconnected || now - opponentSeen > 6000);

  useEffect(() => {
    const previous = soundPosition.current;
    soundPosition.current = game;
    if (!game || !previous || previous.id !== game.id || reviewing) return;
    if (game.ply_count > previous.ply_count) {
      for (const [index, move] of confirmedMoves.entries()) {
        if (index < previous.ply_count) continue;
        const sounded = soundedPrediction.current;
        if (sounded && index === sounded.base.ply_count && move.from === sounded.move.from && move.to === sounded.move.to && move.promotion === sounded.move.promotion) soundedPrediction.current = null;
        else onMoveSound(move, new Chess(move.after), side);
      }
    }
    if (game.result && !previous.result) {
      if (game.reason === "Time expired") onSound("timeout");
      const outcome = game.result === "1/2-1/2" ? "draw" : game.result === (side === "w" ? "1-0" : "0-1") ? "win" : "loss";
      onSound(outcome === "draw" ? "move" : outcome === "win" ? "win" : "lose");
      if (participant && outcome !== "draw") onMusicResult?.(outcome);
    }
  }, [game, confirmedMoves, reviewing, side, participant, onMoveSound, onSound, onMusicResult]);

  function makeMove(from: Square, to: Square, x?: number, y?: number, promotionPiece?: PromotionPiece, executeQueued = false) {
    if (!canInteract) return false;
    if (!executeQueued && queuingPremove) {
      if (plannedBoard.get(from)?.color !== side || !plannedBoard.targets(from).includes(to)) return false;
      setPremoves(previous => [...previous, { from, to, x, y }]); setSelected(null); setNotice(""); onSound("select");
      return true;
    }
    const candidate = position.moves({ square: from, verbose: true }).find(move => move.to === to);
    if (!candidate) { onSound("invalid"); return false; }
    if (candidate.promotion && !promotionPiece) {
      const target = document.querySelector(`.online-board [data-square="${to}"]`)?.getBoundingClientRect();
      setPromotion({ from, to, x: x ?? (target ? target.x + target.width/2 : innerWidth/2), y: y ?? (target ? target.y + target.height/2 : innerHeight/2), queued: executeQueued });
    } else {
      if (predictionRef.current) return false;
      const optimistic = predictOnlineMove(game!, { from, to, ...(promotionPiece ? { promotion: promotionPiece } : {}) }, Date.now() + offset.current);
      updatePrediction(optimistic); soundedPrediction.current = optimistic; setNotice(""); setPromotion(null);
      onMoveSound(optimistic.move, new Chess(optimistic.move.after), side);
      void request("move", { from, to, ...(promotionPiece ? { promotion: promotionPiece } : {}), version: optimistic.base.version });
    }
    if (!executeQueued) setSelected(null); return true;
  }
  function moveTo(square: Square, x: number, y: number) {
    if (!canInteract || promotion) return;
    if (selected && legal.includes(square)) makeMove(selected, square, x, y);
    else {
      const own = plannedBoard.get(square)?.color === side;
      if (own && selected !== square) onSound("select");
      setSelected(own && selected !== square ? square : null);
    }
  }
  useEffect(() => {
    if (!premoves.length) return;
    if (game?.result) { setPremoves([]); return; }
    if (!canMove || promotion || predictionRef.current) return;
    const queuedMove = takePremove(`${game!.id}:${game!.fen}`);
    if (!queuedMove) return;
    if (!makeMove(queuedMove.from, queuedMove.to, queuedMove.x, queuedMove.y, undefined, true)) {
      setPremoves([]);
      setNotice("Premoves canceled: the next move is no longer legal.");
    }
  }, [game?.fen, game?.result, canMove, premoves, promotion]);
  if (reviewing && game && !game.result) return <section className="game-review"><h2>Game still in progress</h2><p>Analysis becomes available when the game is complete.</p><button onClick={() => navigate(`online/${game.id}`)}>Resume match</button></section>;
  if (reviewing && game) {
    const fromHistory = parts[3] === "history";
    const reviewSide = opponentHistoryMatch ? parts[5] === "b" ? "b" : "w" : side;
    const player = gamePlayer(game, reviewSide);
    const opponent = gamePlayer(game, reviewSide === "w" ? "b" : "w");
    return <GameReview pgn={game.pgn} moveTimesMs={game.move_times_ms} timingSource="server" playerName={player.name} opponent={opponent.name}
      opponentElo={reviewSide === "w" ? game.black_rating : game.white_rating} opponentKind={game.is_bot ? "bot" : "human"}
      theme={theme} color={reviewSide} light={light} dark={dark} spectating={!!opponentHistoryMatch || !participant}
      playerNationality={player.nationality} opponentNationality={opponent.nationality} playerAvatar={player.avatar} opponentAvatar={opponent.avatar}
      postGameAction={<><PlayerReport game={game} userId={userId} />{!opponentHistoryMatch && <OpponentHistoryLink game={game} userId={userId} />}</>}
      onClose={() => navigate(opponentHistoryMatch ? `history/opponent/${opponentHistoryMatch}` : fromHistory ? `history/${game.is_bot ? "practice" : "human"}` : "online")}
      closeLabel={opponentHistoryMatch ? "Back to opponent history" : fromHistory ? "Back to game history" : "Back to online play"}
      onMoveSound={(move, position) => onMoveSound(move, position, reviewSide)} />;
  }
  if (game?.result && !reviewing) return <OnlineResult game={game} userId={userId} theme={theme} light={light} dark={dark} onReview={() => navigate(`online/review/${game.id}`)} onPlayAgain={() => navigate(`online/new/${game.minutes}/${confirmedPosition.mode}`)} onChooseTime={() => navigate("online")} onHome={() => navigate("home")} />;
  return <section className={`online-play ${game && !reviewing ? "online-battle" : "game-review"}`} data-lobby-tab={lobbyTab} data-battle-tab={battleTab} aria-label={game ? "Chess match" : undefined} aria-labelledby={game ? undefined : "online-title"}>
    {!game && <header><div><h2 id="online-title">Play against human</h2><p className="review-note">{profile ? `${profile.rating} overall Elo · ${profile.rated_games} rated games` : "Overall Elo starts at 1200"}</p></div></header>}
    {error && <p className="online-error" role="alert">{error} <button disabled={busy} onClick={() => void request(gameId ? "state" : queued ? "join" : "cancel")}>Reconnect</button></p>}
    {game && confirmedPosition.mode === "freestyle" && <p className="freestyle-notice">FREESTYLE · CHESS960 — To castle, move your king onto your rook.</p>}
    {loading && <p role="status">Connecting to the arena…</p>}
    {!gameId && <>
      <nav className="arena-segmented lobby-tabs" aria-label="Online arena sections">{[["play", "Find opponent"], ["friends", "Friends & chat"], ["games", "Community games"]].map(([id, label]) => <button key={id} aria-pressed={lobbyTab === id} onClick={() => setLobbyTab(id!)}>{label}</button>)}</nav>
      <div className="online-lobby"><h3>Find your next opponent</h3>
        <fieldset disabled={queued || busy || loading}><legend>Play style</legend><div className="online-times">{(["standard", "freestyle"] as const).map(style => <button key={style} aria-pressed={mode === style} onClick={() => setMode(style)}>{style === "standard" ? "Standard" : "Freestyle · Chess960"}</button>)}</div></fieldset>
        <fieldset disabled={queued || busy || loading}><legend>Minutes per player · no increment</legend><div className="online-times">{ONLINE_TIME_CONTROLS.map(time => <button key={time} aria-pressed={minutes === time} onClick={() => setMinutes(time)}>{time} min</button>)}</div></fieldset>
        <p>We match the closest overall Elo among available players using the same clock and play style. If nobody is available after 20 seconds, you’ll play an unrated practice bot.</p><p className="review-note">Completed online games, names and ratings are visible to other signed-in players.</p>
        {queued ? <><p role="status">Looking for a {mode === "freestyle" ? "Freestyle" : "Standard"} human opponent… Bot fallback in {Math.max(0,Math.ceil(((fallbackAt ?? now)-now)/1000))} seconds.</p><button disabled={busy} onClick={() => void request("cancel")}>Cancel search</button></> : <button className="online-primary" disabled={busy || loading || !!error} onClick={() => void request("join")}>Find opponent</button>}
      </div>
      <details className="review-skill-method"><summary>How online Elo works</summary><p>Arcade Gambit uses one overall online rating, initially 1200. Human games use the FIDE expected-score table, a 400-point difference cap and ΔR = K × (score − expected score). A win scores 1, a draw ½, and a loss 0. K is 40 for your first 30 rated games, then 20, or 10 once you have reached 2400. Changes round to the nearest integer, with halves away from zero.</p><p>This is an internal online rating, not an official FIDE rating. We use adult K rules, update after each game rather than monthly, and share a pool across all four clocks. Bot games and games where both sides have not moved are unrated. Games with a gap of at least 600 are also unrated if either rating is above 2600.</p><p><a href="https://handbook.fide.com/chapter/B02RBRegulations2024" target="_blank" rel="noreferrer">FIDE rapid and blitz rating regulations</a></p></details>
      <OnlineSocial userId={userId} />
      <section className="online-history" aria-labelledby="online-history-title"><h3 id="online-history-title">Online game history</h3><div className="online-times" role="group" aria-label="History filter"><button aria-pressed={historyMode === "mine"} onClick={() => { setHistoryMode("mine"); setHistoryLimit(20); }}>Your games</button><button aria-pressed={historyMode === "community"} onClick={() => { setHistoryMode("community"); setHistoryLimit(20); }}>Community games</button></div>
        {historyLoading ? <p role="status">Loading games…</p> : !history.length ? <p>No completed games yet.</p> : <div className="history-list"><PagedItems pageSize={4} mobilePageSize={3} label="Community games">{history.map(item => <div className="history-item" key={item.id}><span><strong><PlayerName {...gamePlayer(item, "w")} /> vs. <PlayerName {...gamePlayer(item, "b")} /></strong><small>{item.minutes}+0 · {item.is_bot ? "Bot practice" : item.rated ? "Rated human game" : "Unrated human game"} · {new Date(item.finished_at!).toLocaleString()}</small><small>White {item.white_rating} ({item.white_delta>=0 ? "+" : ""}{item.white_delta}) · Black {item.black_rating} ({item.black_delta>=0 ? "+" : ""}{item.black_delta})</small></span><strong>{item.result}</strong><a href={`#online/review/${item.id}`}>Analyze & replay</a></div>)}</PagedItems></div>}
        {history.length >= historyLimit && <button disabled={historyLoading} onClick={() => setHistoryLimit(limit => limit+20)}>Load older games</button>}
      </section>
    </>}
    {game && !reviewing && <>
      <nav className="arena-segmented online-battle-tabs" aria-label="Match panels">{[["match", "Board"], ["chat", "Chat"], ["looks", "Setup"]].map(([id, label]) => <button key={id} aria-pressed={battleTab === id} onClick={() => setBattleTab(id!)}>{label}</button>)}</nav>
      <div className="online-game-layout"><aside className="online-communication" aria-label="Game chat and emojis"><OnlineSocial userId={userId} game={game} /></aside><article className="cabinet online-cabinet" aria-label="Chess game">
        {([view === "w" ? "b" : "w",view] as const).map((clockSide,index) => <div key={clockSide} className={`online-clock ${displayGame?.turn === clockSide ? "online-clock-active" : ""} ${index === 0 ? "online-clock-opponent" : "online-clock-you"}`}><span><PlayerName {...gamePlayer(game, clockSide)} /><small>{clockSide === "w" ? game.white_rating : game.black_rating} Elo</small></span><time aria-label={`${clockSide === "w" ? "White" : "Black"} clock`}>{formatClock(clockRemaining(displayGame!,clockSide,now))}</time></div>)}
        <div className="board-stage online-board-stage"><ChessBoardFrame frameRef={boardFrameRef} color={view} light={light} dark={dark} width={boardWidth} loading={loadingPieceStyle} onResize={onBoardResize}>
        <div className="online-board chessboard" role="group" aria-label="Online chessboard" onKeyDown={event => { if (event.key === "Escape") { setPremoves([]); setSelected(null); setPromotion(null); } }}>
          <BoardAnnotations color={view} positionKey={`${game.id}:${(past ?? position).fen()}`} onCancelPremoves={() => { setPremoves([]); setSelected(null); setPromotion(null); }} />
          {Array.from({length:64},(_,index) => {
            const file=view === "w" ? index%8 : 7-index%8; const rank=view === "w" ? 8-Math.floor(index/8) : 1+Math.floor(index/8);
            const square=`${String.fromCharCode(97+file)}${rank}` as Square; const piece=(past ?? plannedBoard).get(square); const target=legal.includes(square);
            return <BoardSquare piece={piece} theme={theme} key={square} square={square} positionKey={`${game.id}:${piece?.color}:${piece?.type}`} canDrag={canInteract && !promotion && piece?.color === side}

              onPickUp={() => { onSound("select"); setSelected(square); }}
              onMovePiece={(from, to, anchor) => { makeMove(from, to, anchor.x, anchor.y); }}
              className={`square square-${(file+rank)%2 === 0 ? "light" : "dark"}${square === selected ? " square-selected" : ""}${lastMove?.from === square || lastMove?.to === square ? " square-last" : ""}${lastMove?.from === square ? " square-last-from" : ""}${lastMove?.to === square ? " square-last-to" : ""}${target ? " square-target" : ""}${target && queuingPremove ? " square-premove-target" : ""}${premoves.some(move => move.from === square) ? " square-premove-from" : ""}${premoves.some(move => move.to === square) ? " square-premove-to" : ""} ${piece?.color === "w" ? "piece-white" : "piece-black"}`}
              aria-label={`${square}${piece ? ` ${piece.color === "w" ? "White" : "Black"} ${piece.type}` : ""}${target ? queuingPremove ? " premove destination" : " legal destination" : ""}${premoves.some(move => move.from === square) ? " premove origin" : ""}${premoves.some(move => move.to === square) ? " premove target" : ""}`}
              aria-pressed={square === selected} disabled={!canInteract} onClick={event => moveTo(square,event.clientX,event.clientY)}>

              {target && <span className={`move-dot ${piece ? "move-capture" : ""}`} />}
            </BoardSquare>;
          })}
        </div></ChessBoardFrame></div>
      </article><BoardPanel className="online-game-info side-panel">
        <p role="status">{error ? "Reconnecting; both clocks continue." : prediction ? prediction.status === "saving" ? "Saving move…" : "Move shown locally; reconnecting to confirm…" : displayGame?.turn === side ? "Your move" : game.is_bot ? "Bot is thinking…" : "Waiting for opponent…"}</p>
        {opponentReconnecting && <p className="online-reconnecting" role="status">Opponent reconnecting · {Math.max(0,Math.ceil((opponentDeadline!-now)/1000))} seconds remaining</p>}
        {error && game && !game.result && <p role="status">Reconnect window: {Math.max(0, Math.ceil(((reconnectDeadline(game,side) ?? now)-now)/1000))} seconds remaining.</p>}
        {!game.result && <details className="online-instructions"><summary>Match help</summary><p className="review-note">Moves save automatically. After closing the browser or disconnecting, return within 20 seconds or forfeit. Your clock keeps running. During your opponent’s turn, select or drag a piece to queue moves. Keep selecting pieces to add more premoves; right-click or press Escape to cancel all. Right-drag between squares to draw translucent arrows; click to clear them.</p></details>}
        <PremoveControl moves={premoves} onCancel={()=>{setPremoves([]);setSelected(null);setPromotion(null);}}/>
        {notice && <p role="status">{notice}</p>}
          {!game.is_bot && !game.draw_offer && <button disabled={busy} onClick={() => void request("offer_draw")}>Offer draw</button>}
          {game.draw_offer && game.draw_offer !== userId && <><p>Opponent offered a draw.</p><button disabled={busy} onClick={() => void request("accept_draw")}>Accept draw</button><button disabled={busy} onClick={() => void request("decline_draw")}>Decline draw</button></>}
          {game.draw_offer === userId && <p>Draw offer sent.</p>}
          {resignConfirm ? <div><p>Resign this game?</p><button disabled={busy} onClick={() => void request("resign")}>Confirm resignation</button><button onClick={() => setResignConfirm(false)}>Keep playing</button></div> : <button disabled={busy} onClick={() => setResignConfirm(true)}>Resign</button>}
        <h3>Moves</h3>{flip}{controls}<div className="online-moves"><PagedItems list="ol" pageSize={10} mobilePageSize={6} focusIndex={Math.max(0,ply - 1)} label="Moves">{moveHistory.map((move,index) => <li key={index}><button aria-current={ply===index+1} onClick={()=>seek(index+1)}>{Math.floor(index/2)+1}{index%2 ? "…" : "."} {move.san}</button></li>)}</PagedItems></div>
        <div className="online-captures" aria-label="Captured pieces">
          {(["w", "b"] as const).map(color => <div key={color}>
            <span>{color === "w" ? "WHITE" : "BLACK"} LOST</span>
            <div>{(["q", "r", "b", "n", "p"] as const).flatMap(type => {
              const count = moveHistory.slice(0,ply).filter(move => move.captured === type && move.color !== color).length;
              return Array.from({length:count},(_,index) => <span key={`${type}-${index}`} className="online-captured-piece" role="img" aria-label={`${color === "w" ? "White" : "Black"} ${type} captured`}><PieceArtwork type={type} color={color} theme={theme} /></span>);
            })}</div>
          </div>)}
        </div>
        <details className="online-appearance"><summary>Board, pieces &amp; sound</summary>{appearance}</details>
      </BoardPanel></div>
      {promotion && canMove && <PromotionMenu position={promotion} color={side} theme={theme} onCancel={() => { setPromotion(null); setPremoves([]); }} onChoose={(piece: PromotionPiece) => { makeMove(promotion.from,promotion.to,promotion.x,promotion.y,piece,promotion.queued); setPromotion(null); }} />}
    </>}
  </section>;
}
