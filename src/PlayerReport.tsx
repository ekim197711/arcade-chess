import { useId, useRef, useState } from "react";
import { completedHumanOpponent, gamePlayer, type OnlineGame } from "./onlineChess";
import { PlayerName } from "./PlayerIdentity";
import { supabase } from "./supabase";

export const reportReasons = {
  abuse: "Harassment or abusive chat",
  "inappropriate-alias": "Inappropriate username alias",
  "unfair-play": "Suspected unfair play",
  other: "Other conduct",
};

export function PlayerReport({ game, userId }: { game: OnlineGame; userId: string }) {
  const side = completedHumanOpponent(game, userId);
  return side ? <ReportPlayer matchId={game.id} player={gamePlayer(game, side)} /> : null;
}

export function ReportPlayer({ matchId, player }: { matchId: string; player: ReturnType<typeof gamePlayer> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (!supabase || busy || !reason || sent) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.rpc("report_online_player", { p_game: matchId, p_reason: reason });
      if (error) throw error;
      setSent(true);
      dialog.current?.close();
    } catch {
      setError("Your report could not be sent. Please try again.");
    } finally { setBusy(false); }
  }

  return <>
    {sent ? <span role="status">Report sent</span> : <button type="button" onClick={() => dialog.current?.showModal()}>Report player</button>}
    <dialog ref={dialog} className="report-player-dialog" aria-labelledby={title}
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <form onSubmit={event => { event.preventDefault(); void submit(); }}>
        <h2 id={title}>Report <PlayerName {...player} /></h2>
        <p>Moderators can review your report and the match you played.</p>
        <label>Reason<select required value={reason} disabled={busy} onChange={event => setReason(event.target.value)}>
          <option value="">Choose a reason</option>
          {Object.entries(reportReasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        {error && <p role="alert">{error}</p>}
        <div className="report-player-actions">
          <button type="submit" disabled={busy || !reason}>{busy ? "Sending…" : "Send report"}</button>
          <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
        </div>
      </form>
    </dialog>
  </>;
}
