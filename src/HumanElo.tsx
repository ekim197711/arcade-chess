export function HumanElo({ userId, rating }: { userId?: string; rating: number | null }) {
  return <span className="hud-player-elo" title="Your internal online rating from games against human players">
    HUMAN ELO <strong>{userId ? rating ?? "—" : "Sign in"}</strong>
  </span>;
}
