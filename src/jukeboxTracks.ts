export type MusicTrack = "home" | "roster" | "battle";
export const JUKEBOX_TRACKS = [
  { id: "blue-hour", title: "Blue Hour", scene: "home" },
  { id: "velvet-evening", title: "Velvet Evening", scene: "home" },
  { id: "slow-orbit", title: "Slow Orbit", scene: "roster" },
  { id: "quiet-tides", title: "Quiet Tides", scene: "roster" },
  { id: "night-drift", title: "Night Drift", scene: "battle" },
  { id: "soft-focus", title: "Soft Focus", scene: "battle" },
] as const;

export const musicSource = (id: string) => `/music/jukebox/${id}.mp3`;
