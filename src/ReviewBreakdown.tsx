import type { MoveAnalysis } from "./bot";
import type { Move } from "./chess";
import { RATINGS, moveRating } from "./moveRating";

type Props = {
  moves: Move[];
  analyses: Record<number, MoveAnalysis>;
  ply: number;
  select: (ply: number) => void;
};

export function AdvantageChart({ moves, analyses, ply, select }: Props) {
  return <div className="advantage-chart" role="group" aria-label="White above center, Black below">
        {moves.map((move, i) => {
          const a = analyses[i];
          const height = a ? 49 * Math.tanh(a.evaluationAfter / 500) : 0;
          const label = `${i + 1} · ${move.color === "w" ? "White" : "Black"} ${move.san} · ${a ? moveRating(a).label : "Unrated"}`;
          return <button key={i} disabled={!a} title={label} aria-label={label} aria-current={i+1===ply}
            onClick={() => select(i+1)}>
            {a && <span style={{top: (50-Math.max(0,height))+"%",height: Math.max(1,Math.abs(height))+"%",background:height>=0?"#faf9ed":"#172538"}}/>}
          </button>;
        })}
      </div>;
}

export function ReviewBreakdown({ moves, analyses, ply, select }: Props) {
  const sides = ["w", "b"] as const;
  const groups = RATINGS.map(grade => sides.map(side => moves.flatMap((move, i) =>
    move.color === side && analyses[i] && moveRating(analyses[i]) === grade ? [i + 1] : [])));
  return <div className="review-breakdown">
    <section>
      <h4>Move quality</h4>
      <table>
        <thead><tr><th>Grade</th><th>White</th><th>Black</th></tr></thead>
        <tbody>{RATINGS.map((grade, i) => <tr key={grade.key}>
          <th scope="row"><span className={"move-rating rating-" + grade.key}><b aria-hidden="true">{grade.icon}</b>{grade.label}</span></th>
          {groups[i].map((indices, side) => <td key={side}>{indices.length ?
            <button onClick={() => select(indices.find(index => index > ply) ?? indices[0])}
              aria-label={`${side ? "Black" : "White"} · ${grade.label} · ${indices.length} · View next`}>{indices.length} ›</button>
            : "—"}</td>)}
        </tr>)}</tbody>
      </table>
    </section>
    <section>
      <h4>Advantage by move</h4>
      <AdvantageChart moves={moves} analyses={analyses} ply={ply} select={select} />
      <p>White above the line, Black below. Select a bar to replay a move or a count to cycle through that grade.</p>
    </section>
  </div>;
}
