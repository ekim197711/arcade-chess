import { useState, useMemo } from "react";
import { Chess, type Color, type Move } from "./chess";

export function useBoardView(side: Color) {
  const [flipped, setFlipped] = useState(false);
  const view: Color = flipped ? (side === "w" ? "b" : "w") : side;
  const flip = <button type="button" className="flip-board" aria-pressed={flipped}
    onClick={() => setFlipped(value => !value)}>Flip board</button>;
  return { view, flip };
}

export function useLiveHistory(id: string | undefined, moves: Move[], clear: () => void) {
  const [cursor, setCursor] = useState<{id?: string; ply: number} | null>(null);
  if (cursor && (id !== cursor.id || cursor.ply >= moves.length)) setCursor(null);
  const ply = cursor && cursor.id === id && cursor.ply < moves.length ? cursor.ply : moves.length;
  const fen = ply === moves.length ? undefined : moves[ply]?.before;
  const past = useMemo(() => fen ? new Chess(fen) : null, [fen]);
  function seek(next: number) {
    clear();
    setCursor(next === moves.length ? null : {id, ply: next});
  }
  const controls = <div className="live-history">
    <button disabled={!ply} onClick={() => seek(0)}>Start</button>
    <button disabled={!ply} onClick={() => seek(ply - 1)}>Back</button>
    <button disabled={!past} onClick={() => seek(ply + 1)}>Next</button>
    <button disabled={!past} onClick={() => seek(moves.length)}>Live</button>
    {past && <strong role="status">Viewing {ply} of {moves.length} · Play continues</strong>}
  </div>;
  return {past, ply, seek, controls, lastMove: moves[ply - 1]};
}
