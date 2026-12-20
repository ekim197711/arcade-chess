import type { MoveAnalysis } from "./bot";

export const RATINGS = [
  { key: "best", label: "Best", icon: "★", threshold: 0 },
  { key: "excellent", label: "Excellent", icon: "!", threshold: 1 },
  { key: "good", label: "Good", icon: "✓", threshold: 20 },
  { key: "inaccuracy", label: "Inaccuracy", icon: "?!", threshold: 50 },
  { key: "mistake", label: "Mistake", icon: "?", threshold: 100 },
  { key: "blunder", label: "Blunder", icon: "??", threshold: 200 },
] as const;

export function moveRating(analysis: Pick<MoveAnalysis, "loss" | "matches">) {
  if (analysis.matches) return RATINGS[0];
  return RATINGS.reduce<(typeof RATINGS)[number]>((best, grade) => analysis.loss >= grade.threshold ? grade : best, RATINGS[0]);
}

export function lossLabel(a: MoveAnalysis) {
  if (a.matches) return "Top engine choice";
  if (Math.abs(a.evaluationBefore) >= 100000) return "Missed checkmate";
  if (Math.abs(a.evaluationAfter) >= 100000) return "Allowed checkmate";
  return "Estimated loss of " + (a.loss / 100).toFixed(2) + " pawns";
}
