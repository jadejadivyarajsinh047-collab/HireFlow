import { STAGE_LABEL } from '../../utils/format';
import { pipelineOf } from '../../utils/cutoff';

// Candidate-facing progress: Applied → (the rounds this job uses) → Selected.
// A rejected candidate sees the step where the process stopped.
export default function PipelineSteps({ job, stage, history = [] }) {
  const flow = ['applied', ...pipelineOf(job), 'selected'];
  const rejected = stage === 'rejected';
  let at = stage;
  if (rejected) at = [...history].reverse().find((h) => h.stage !== 'rejected')?.stage;
  const idx = Math.max(0, flow.indexOf(at));
  return (
    <ol className="steps" aria-label="Hiring progress">
      {flow.map((s, i) => {
        const state = rejected && i === idx ? 'is-rejected' : stage === 'selected' || i < idx ? 'is-done' : i === idx ? 'is-current' : '';
        return (
          <li key={s} className={`steps__item ${state}`}>
            <span className="steps__dot" aria-hidden>{state === 'is-done' ? '✓' : state === 'is-rejected' ? '✕' : i + 1}</span>{STAGE_LABEL[s]}
          </li>
        );
      })}
    </ol>
  );
}
