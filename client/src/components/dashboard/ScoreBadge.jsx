import { scoreTone } from '../../utils/format';
export default function ScoreBadge({ score }) {
  if (score === undefined || score === null) return <span className="muted">—</span>;
  return <span className={`score score--${scoreTone(score)}`} title="Resume match score">{score}%</span>;
}
