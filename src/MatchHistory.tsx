import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { supabase } from "./supabase";
import { readHomeOnce } from "./homeDataCache";
import { gamePlayer, type OnlineGame } from "./onlineChess";
import { OpponentHistoryLink } from "./OpponentHistory";
import { Bot, Crown, Shuffle, Star, Users } from "lucide-react";
import { Chess } from "./chess";
import type { ArchivedMatch } from "./matchArchive";
import { bossPortrait, resolveBossCharacter } from "./bossArtwork";
import { bossRematchPlea } from "./bossRematches";
import { bossVictoryTaunt } from "./bossVictoryTaunts";
import { FinalPositionBoard } from "./FinalPositionBoard";
import { PagedItems } from "./PagedItems";
import { GameStartButton } from "./GameStartButton";
import type { PieceStyle } from "./PieceArtwork";
import { PlayerName } from "./PlayerIdentity";
const labels = { win: "Victory", loss: "Defeat", draw: "Draw", unfinished: "Unfinished" };
function movesFor(match: ArchivedMatch) { const game = new Chess(); game.loadPgn(match.pgn); return game.history({ verbose: true }); }
const gameTypes = {
  human: { title: "Online vs. people", description: "Rated and unrated games against other players", Icon: Users },
  practice: { title: "Online bot practice", description: "Practice games from the online lobby", Icon: Bot },
  standard: { title: "Standard Battle", description: "Boss games with the classic starting position", Icon: Crown },
  freestyle: { title: "Freestyle Battle", description: "Boss games with Chess960 starting positions", Icon: Shuffle },
};
type GameType = keyof typeof gameTypes;
const typeKeys = Object.keys(gameTypes) as GameType[];
export function historyGameType(value: string | undefined) { return typeKeys.find(type => type === value); }
export function archivedMatchType(match: ArchivedMatch) { return /\[Variant\s+"Chess960"\]/i.test(match.pgn) ? "freestyle" : "standard"; }

type OnlineHistoryGame = Pick<OnlineGame, "id" | "white_id" | "black_id" | "white_name" | "black_name" | "white_nationality" | "black_nationality" | "white_avatar" | "black_avatar" | "white_rating" | "black_rating" | "is_bot" | "created_at" | "result" | "ply_count" | "minutes" | "rated" | "mode">;
type HistoryEntry = {
  id: string; type: GameType; startedAt: string; opponent: string; elo: number;
  color: "w" | "b"; result: keyof typeof labels;
} & ({ archived: ArchivedMatch; online?: never } | { online: OnlineHistoryGame; archived?: never });

function HistoryRow({ entry, userId, onResume, navigate }: {
  entry: HistoryEntry; userId?: string; onResume: (match: ArchivedMatch) => void; navigate: (route: string) => void;
}) {
  const { online, archived } = entry;
  const mode = online?.mode === "freestyle" ? "Chess960" : "Standard";
  const opponent = online ? gamePlayer(online, entry.color === "w" ? "b" : "w") : { name: entry.opponent };
  return <div className={`history-item history-type-${entry.type}`}>
    <span><strong><PlayerName {...opponent} /></strong><small>
      {new Date(entry.startedAt).toLocaleString()} · {entry.elo} ELO · You played {entry.color === "w" ? "White" : "Black"}
      {archived?.debug && " · DEBUG TEST"}
      {online && ` · ${mode} · ${online.minutes}+0 · ${online.rated ? "Rated" : "Unrated"}`}
    </small></span>
    <span className={`match-outcome outcome-${entry.result}`}>{labels[entry.result]}</span>
    <span>{online ? online.ply_count : movesFor(archived).length} plies</span>
    <div className="history-actions">
      {entry.result === "unfinished" ? <GameStartButton size="small" tone="resume" onClick={() => online ? navigate(`online/${online.id}`) : onResume(archived)}>Resume game</GameStartButton>
        : <a href={online ? `#online/review/${online.id}/history` : `#review/${archived.id}`}>Replay &amp; analyze <span aria-hidden="true">→</span></a>}
      {online && <OpponentHistoryLink game={online} userId={userId} />}
    </div>
  </div>;
}

export function MatchHistory({ type, matches, userId, onResume, navigate, refreshToken = 0, onRefresh, refreshing = false, onLoadOlderBossGames, bossLoading = false }: {
  type?: GameType;
  matches: ArchivedMatch[]; userId?: string;
  onResume: (match: ArchivedMatch) => void; navigate: (route: string) => void;
  refreshToken?: number; onRefresh?: () => void; refreshing?: boolean;
  onLoadOlderBossGames?: () => void; bossLoading?: boolean;
}) {
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(""), [type]);
  const [online, setOnline] = useState<OnlineHistoryGame[]>([]);
  const [onlineError, setOnlineError] = useState(false);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const pageOffset = useRef(0), generation = useRef(0);
  async function loadOnline(reset: boolean) {
    if (!userId || !supabase) return;
    const client = supabase;
    const request = reset ? ++generation.current : generation.current;
    const offset = reset ? 0 : pageOffset.current;
    setOnlineLoading(true);
    try {
      const { data, error } = await readHomeOnce(userId, `online-history:${offset}`, () => client.from("online_games")
        .select("id,white_id,black_id,white_name,black_name,white_nationality,black_nationality,white_avatar,black_avatar,white_rating,black_rating,is_bot,created_at,result,ply_count,minutes,rated,mode")
        .or(`white_id.eq.${userId},black_id.eq.${userId}`)
        .order("created_at", { ascending: false }).order("id").range(offset, offset + 49));
      if (request !== generation.current) return;
      if (error) throw error;
      setOnline(previous => reset ? data : [...new Map([...previous, ...data].map(game => [game.id, game])).values()]);
      pageOffset.current = offset + data.length;
      setHasMore(data.length === 50);
      setOnlineError(false);
    } catch { if (request === generation.current) setOnlineError(true); }
    finally { if (request === generation.current) setOnlineLoading(false); }
  }
  useEffect(() => {
    void loadOnline(true);
    return () => { generation.current++; };
  }, [userId, refreshToken]);
  const entries = useMemo(() => {
    const local: HistoryEntry[] = matches.map(match => ({
      id: `boss:${match.id}`, type: archivedMatchType(match),
      startedAt: match.startedAt, opponent: match.opponent, elo: match.elo, color: match.color,
      result: match.result, archived: match,
    }));
    const remote: HistoryEntry[] = online.map(game => {
      const color = game.white_id === userId ? "w" : "b";
      return {
        id: `online:${game.id}`, type: game.is_bot ? "practice" : "human",
        startedAt: game.created_at, opponent: color === "w" ? game.black_name : game.white_name,
        elo: color === "w" ? game.black_rating : game.white_rating, color,
        result: !game.result ? "unfinished" : game.result === "1/2-1/2" ? "draw" : game.result === (color === "w" ? "1-0" : "0-1") ? "win" : "loss",
        online: game,
      };
    });
    return [...local, ...remote].sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  }, [matches, online, userId]);
  const games = entries.filter(entry => entry.type === type);
  const visible = games.filter(entry => `${entry.opponent} ${labels[entry.result]}`.toLowerCase().includes(query.trim().toLowerCase()));
  const isOnlineType = type === "human" || type === "practice";
  const loadOlder = isOnlineType ? hasMore ? () => void loadOnline(false) : undefined : onLoadOlderBossGames;
  const loading = isOnlineType ? onlineLoading : bossLoading;
  return <section className="game-review history-page" aria-labelledby="history-title">
    <header><h2 id="history-title">{type ? gameTypes[type].title : "Choose a game type"}</h2>
      {userId && onRefresh && <button type="button" disabled={refreshing || onlineLoading || bossLoading} onClick={onRefresh}>{refreshing ? "Refreshing…" : "Refresh saved data"}</button>}
    </header>
    {(!type || isOnlineType) && onlineError && <p className="review-note" role="status">Online history is unavailable. Use Refresh saved data to retry.</p>}
    {type ? <>
      {games.length > 0 && <div className="history-toolbar">
        <label className="history-filter">Search {gameTypes[type].title}<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Opponent or result" /></label>
        <span role="status">{query.trim() ? `${visible.length} of ${games.length} loaded` : `${games.length} ${loadOlder ? "loaded" : "saved"}`}</span>
      </div>}
      {visible.length > 0 ? <div className="history-list">
        <PagedItems key={`${type}:${query}`} pageSize={4} mobilePageSize={3} label="Saved games">
          {visible.map(entry => <HistoryRow key={entry.id} entry={entry} userId={userId} navigate={navigate} onResume={onResume} />)}
        </PagedItems>
      </div> : !(isOnlineType && onlineError && !games.length) && <p role="status">{loading ? "Loading games…" : query.trim() ? "No loaded games match your search." : isOnlineType && !userId ? "Sign in to see your online games." : loadOlder ? "No games of this type loaded yet." : "No saved games of this type yet."}</p>}
      {loadOlder && <button className="history-load-older" type="button" disabled={loading || refreshing} onClick={loadOlder}>{loading ? "Loading…" : "Load older games"}</button>}
    </> : <nav className="history-type-grid" aria-label="Game types">
      {typeKeys.map(key => {
        const { title, description, Icon } = gameTypes[key];
        return <a key={key} href={`#history/${key}`} className={`history-type-card history-type-${key}`}>
          <Icon size={24} aria-hidden="true" />
          <strong>{title}</strong>
          <span>{description}</span>
        </a>;
      })}
    </nav>}
  </section>;
}
export function MatchResult({ match, onReview, onHome, theme, light, dark }: { match: ArchivedMatch; onReview: () => void; onHome: () => void; theme: PieceStyle; light: string; dark: string }) {
  const moves = movesFor(match);
  const character = resolveBossCharacter(match.opponent, __BOSS_PORTRAITS__);
  const angryPortrait = character && __BOSS_PORTRAITS__[character]?.includes("angry")
    ? bossPortrait(character, __BOSS_PORTRAITS__, "angry") : undefined;
  const happyPortrait = bossPortrait(character, __BOSS_PORTRAITS__, "won");
  return <section className="game-review match-result" aria-labelledby="result-title">
    <div key={match.id} className="result-confetti" aria-hidden="true">
      {Array.from({ length: 64 }, (_, index) => <i key={index} style={{
        left: `${(index * 37) % 100}%`,
        backgroundColor: ["#ffe34d", "#ff779d", "#67e8f9", "#a78bfa", "#8df5b4"][index % 5],
        animationDelay: `${(index % 11) * 0.075}s`,
        animationDuration: `${2.6 + (index % 7) * 0.18}s`,
        "--confetti-drift": `${((index * 29) % 180) - 90}px`,
        "--confetti-spin": `${index % 2 ? 720 : -540}deg`,
      } as CSSProperties} />)}
    </div>
    <aside className="result-side-panel" aria-label="Match summary and actions">
    <Star className="result-celebration-star" fill="currentColor" strokeWidth={1.2} aria-hidden="true" />
    <p className="review-note">{match.debug ? "DEBUG MATCH COMPLETE · TEST RESULT" : "MATCH COMPLETE"}</p>
    <h1 id="result-title">{labels[match.result]}</h1>
    <p>You vs. <strong>{match.opponent}</strong> ? {match.elo} ELO</p>
    <p className="result-reason">{match.reason}</p>
    <div className="review-controls"><button onClick={onReview}>Analyze & replay</button><button onClick={onHome}>Back to home</button></div>
    </aside>
    <div className="result-position-panel">
    {match.result === "win" && <section className="result-rematch" aria-label={`${match.opponent} wants a rematch`}>
      {angryPortrait ? <img className="result-boss-angry" src={angryPortrait} alt={`${match.opponent} looking angry`} />
        : <span className="result-boss-angry result-boss-fallback" role="img" aria-label={`${match.opponent} looking angry`}>{"\uD83D\uDE21"}</span>}
      <div className="result-rematch-speech">
        <strong>{match.opponent}</strong>
        <blockquote>{bossRematchPlea(match.opponent)}</blockquote>
      </div>
    </section>}
    {match.result === "loss" && <section className="result-taunt" aria-label={`${match.opponent} celebrates victory`}>
      {happyPortrait && <img className="result-boss-happy" src={happyPortrait} alt={`${match.opponent} celebrating victory`} />}
      <div className="result-rematch-speech">
        <strong>{match.opponent}</strong>
        <blockquote>{bossVictoryTaunt(match.opponent)}</blockquote>
      </div>
    </section>}
    <FinalPositionBoard key={match.id} pgn={match.pgn} color={match.color} theme={theme} light={light} dark={dark} />
    <dl className="result-stats">
      <div><dt>Your pieces</dt><dd>{match.color === "w" ? "White" : "Black"}</dd></div>
      <div><dt>Moves played</dt><dd>{moves.length} plies</dd></div>
      <div><dt>Captures</dt><dd>{moves.filter((move) => move.captured).length}</dd></div>
      <div><dt>Final move</dt><dd>{moves.at(-1)?.san ?? "None"}</dd></div>
    </dl>
    <p className="review-note">{new Date(match.startedAt).toLocaleString()}</p>
    </div>
  </section>;
}
