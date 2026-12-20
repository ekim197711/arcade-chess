import { OPENING_CATALOG } from "./openingCatalog.ts";
import examples from "./openingExamples.json" with { type: "json" };
import { OPENING_GUIDES } from "./openingGuides.ts";
import { OPENING_LINES } from "./openingLines.ts";

const aliases: Record<string, string[]> = {
  sicilian: ["Najdorf", "Sicilian Najdorf"],
  french: ["Winawer"],
  "ruy-lopez": ["Spanish Opening", "Morphy Defence"],
  "queens-gambit": ["QGD"],
  italian: ["Giuoco Piano"],
  scandinavian: ["Centre Counter", "Center Counter"],
  "kings-indian": ["KID", "Sämisch"],
};

// Project the archive at build time. Only the chosen score and source are needed
// for play, but keep all previous game IDs to recognise completed lessons.
const originalLessons = OPENING_CATALOG.map(({ id, name, level, legacy }) => {
  const guide = OPENING_GUIDES[id];
  const games = examples[id as keyof typeof examples];
  const game = games.find(item => item.id === guide.gameId);
  if (!game) throw new Error(`Missing practice game for ${name}`);
  const gameIds = games.map(item => item.id);
  if (legacy) gameIds.push(legacy);

  return {
    id, name, level, legacy, gameIds, guide, aliases: aliases[id] ?? [],
    source: {
      white: game.white, black: game.black, title: game.eventName,
      url: game.source, moves: game.pgn,
    },
  };
});

export type OpeningLesson = typeof originalLessons[number];

const levels = ["Easy", "Medium", "Hard"];
export const OPENING_COURSE: OpeningLesson[] = [
  ...originalLessons,
  ...OPENING_LINES.map(line => ({
    ...line, aliases: line.aliases ?? [], legacy: undefined, gameIds: [line.guide.gameId],
  })),
].sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level) || a.name.localeCompare(b.name, "en"));
