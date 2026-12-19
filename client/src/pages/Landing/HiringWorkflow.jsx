import './HiringWorkflow.css';

const stages = [
  { name: 'Applied', note: 'Resume and fee (if any) received' },
  { name: 'Resume Screening', note: 'Match score reviewed' },
  { name: 'Aptitude Test', note: 'Timed, auto-scored' },
  { name: 'Technical', note: 'Interview with feedback' },
  { name: 'HR', note: 'Culture and offer discussion' },
  { name: 'Selected / Rejected', note: 'Final decision, notified' },
];

export default function HiringWorkflow() {
  return (
    <section id="workflow" className="flow">
      <div className="container">
        <header className="flow__head">
          <h2>One pipeline, always visible</h2>
          <p>Candidates see exactly where they stand. Recruiters move people forward with a click.</p>
        </header>
        <ol className="flow__track">
          {stages.map((s, i) => (
            <li key={s.name}>
              <span className="flow__dot">{i + 1}</span>
              <h3>{s.name}</h3>
              <p>{s.note}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
