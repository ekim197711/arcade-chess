import { useEffect, useState } from "react";
import { completedHumanOpponent, type MatchParticipants, type OnlineGame } from "./onlineChess";
import { PagedItems } from "./PagedItems";
import { PlayerAvatar, PlayerName } from "./PlayerIdentity";
import { ReportPlayer } from "./PlayerReport";
import type { PlayerAvatarId } from "./playerIdentityRules";
import { supabase } from "./supabase";
import "./historyPage.css";

type HistoryPlayer = { name: string; nationality: string | null; avatar: PlayerAvatarId | null; rating: number };
type HistoryGame = HistoryPlayer & Pick<OnlineGame, "id" | "created_at" | "minutes" | "mode" | "ply_count" | "rated"> & {
  side: "w" | "b"; result: NonNullable<OnlineGame["result"]>; other_rating: number; delta: number;
};
type HistoryPage = { player: HistoryPlayer; games: HistoryGame[]; next_before: string | null };

export function OpponentHistoryLink({ game, userId }: { game: MatchParticipants; userId?: string }) {
  return completedHumanOpponent(game, userId) ? <a href={`#history/opponent/${game.id}`}>Opponent history</a> : null;
}

export function OpponentHistory({ matchId }: { matchId: string }) {
  const [history, setHistory] = useState<HistoryPage | null>(null);
  const [request, setRequest] = useState<{ before: string | null; focus: number }>({ before: null, focus: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"denied" | "network" | null>(null);
  const [focusIndex, setFocusIndex] = useState(0);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const { data, error } = await client.rpc("online_opponent_history", { p_game: matchId, p_before: request.before })
          .abortSignal(controller.signal);
        if (controller.signal.aborted) return;
        if (error || !data) {
          if (error?.code === "42501") {
            setHistory(null);
            setError("denied");
            return;
          }
          throw error;
        }
        const page = data as HistoryPage;
        setHistory(previous => request.before && previous ? { ...page, games: [...previous.games, ...page.games] } : page);
        setFocusIndex(request.focus);
      } catch {
        if (!controller.signal.aborted) setError("network");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [matchId, request]);

  function loadPage(before: string | null) {
    setLoading(true);
    setError(null);
    setRequest({ before, focus: before ? history?.games.length ?? 0 : 0 });
  }

  return <section className="game-review history-page opponent-history" aria-labelledby="opponent-history-title">
    <header className="opponent-history-heading">
      <h1 id="opponent-history-title">Opponent history</h1>
      <div className="opponent-history-actions">
        <a href="#history/human">Back to your games</a>
        {history && <ReportPlayer matchId={matchId} player={history.player} />}
      </div>
    </header>
    {history && <>
      <div className="opponent-history-profile">
        <PlayerAvatar {...history.player} />
        <div><h2><PlayerName name={history.player.name} nationality={history.player.nationality} /></h2>
          <span>{history.player.rating} current Elo</span></div>
      </div>
      <p className="review-note">Replay completed games to compare moves and recorded times. Moderators review fair-play reports.</p>
      <PagedItems pageSize={4} mobilePageSize={3} shortPageSize={2} focusIndex={focusIndex} label="Opponent games">
        {history.games.map(game => {
          const outcome = game.result === "1/2-1/2" ? "draw" : game.result === (game.side === "w" ? "1-0" : "0-1") ? "win" : "loss";
          return <div key={game.id} className="history-item">
            <span><strong>vs. <PlayerName {...game} /></strong>
              <small>{new Date(game.created_at).toLocaleDateString()} · {game.mode === "freestyle" ? "Chess960" : "Standard"} · {game.minutes}+0 · {game.rated ? "Rated" : "Unrated"} · {game.ply_count} plies</small>
              <small>Played {game.side === "w" ? "White" : "Black"} · {game.rating} Elo{game.rated && ` (${game.delta >= 0 ? "+" : ""}${game.delta})`} · vs. {game.other_rating} Elo</small>
            </span>
            <span className={`match-outcome outcome-${outcome}`}>{outcome === "win" ? "Won" : outcome === "loss" ? "Lost" : "Draw"}</span>
            <div className="history-actions"><a href={`#online/review/${game.id}/opponent/${matchId}/${game.side}`}>Replay &amp; analyze</a></div>
          </div>;
        })}
      </PagedItems>
      {!history.games.length && <p>No completed human games yet.</p>}
    </>}
    {loading && <p role="status">Loading games…</p>}
    {error && <p role="alert">{error === "denied" ? "Opponent history is available to players who completed a human match together." : "Could not load opponent history. Please try again."}</p>}
    {error === "network"
      ? <button type="button" onClick={() => loadPage(request.before)}>Retry</button>
      : history?.next_before && <button className="history-load-older" type="button" disabled={loading}
        onClick={() => loadPage(history.next_before)}>{loading ? "Loading…" : "Load older games"}</button>}
  </section>;
}
