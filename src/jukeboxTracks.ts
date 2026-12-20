export type MusicTrack = "home" | "roster" | "freestyle" | "online" | "lessons" | "openings" | "gambits";
export type OutcomeTrack = "win" | "loss" | "online-win" | "online-loss";

export const JUKEBOX_TRACKS = [
  { id: "open-window", title: "Open Window", scene: "home" },
  { id: "late-morning", title: "Late Morning", scene: "home" },
  { id: "cedar-room", title: "Cedar Room", scene: "roster" },
  { id: "changing-light", title: "Changing Light", scene: "freestyle" },
  { id: "a-table-by-the-window", title: "A Table by the Window", scene: "online" },
  { id: "pencil-marks", title: "Pencil Marks", scene: "lessons" },
  { id: "first-light", title: "First Light", scene: "openings" },
  { id: "under-the-linden", title: "Under the Linden", scene: "gambits" },
] as const;

export const OUTCOME_TRACKS: Record<OutcomeTrack, { id: string; title: string }> = {
  win: { id: "a-quiet-toast", title: "A Quiet Toast" },
  loss: { id: "another-morning", title: "Another Morning" },
  "online-win": { id: "a-small-celebration", title: "A Small Celebration" },
  "online-loss": { id: "turning-the-page", title: "Turning the Page" },
};

export const musicSource = (id: string) => `/music/jukebox/${id}.mp3`;
