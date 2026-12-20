export type MusicTrack = "home" | "roster" | "freestyle" | "online" | "openings" | "gambits";
export type OutcomeTrack = "win" | "loss" | "online-win" | "online-loss";

export const JUKEBOX_TRACKS = [
  { id: "extra-credit", title: "Extra Credit", scene: "home" },
  { id: "bonus-round", title: "Bonus Round", scene: "home" },
  { id: "boss-at-the-door", title: "Boss at the Door", scene: "roster" },
  { id: "shuffle-the-deck", title: "Shuffle the Deck", scene: "freestyle" },
  { id: "ready-player-two", title: "Ready Player Two", scene: "online" },
  { id: "first-move-mambo", title: "First Move Mambo", scene: "openings" },
  { id: "gambit-stomp", title: "Gambit Stomp", scene: "gambits" },
] as const;

export const OUTCOME_TRACKS: Record<OutcomeTrack, { id: string; title: string }> = {
  win: { id: "crown-the-champion", title: "Crown the Champion" },
  loss: { id: "back-for-another", title: "Back for Another" },
  "online-win": { id: "arena-victory", title: "Arena Victory" },
  "online-loss": { id: "reset-and-reload", title: "Reset and Reload" },
};

export const musicSource = (id: string) => `/music/jukebox/${id}.mp3`;
