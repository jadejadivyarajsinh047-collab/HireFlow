import { Check, X } from 'lucide-react';
import './AIMatching.css';

// Illustrative example of the breakdown recruiters see (sample data, same weights as the server engine).
const breakdown = [
  { label: 'Required skills', weight: 50, earned: 40 },
  { label: 'Preferred skills', weight: 15, earned: 9 },
  { label: 'Experience fit', weight: 20, earned: 20 },
  { label: 'Education', weight: 10, earned: 10 },
  { label: 'Profile completeness', weight: 5, earned: 4 },
];
const matched = ['React', 'JavaScript', 'REST APIs', 'Git'];
const missing = ['TypeScript'];

export default function AIMatching() {
  const total = breakdown.reduce((s, b) => s + b.earned, 0);
  return (
    <section id="ai-matching" className="aim">
      <div className="container aim__grid">
        <div>
          <h2>Match scores you can explain to a candidate</h2>
          <p className="aim__lead">
            Every score is calculated from what is actually in the resume: skills found, years of experience and education,
            compared against the job’s requirements. Each point is accounted for.
          </p>
          <ul className="aim__list">
            <li>PDF and DOCX parsing with structured output</li>
            <li>Matched and missing skills per applicant</li>
            <li>Duplicate resume detection</li>
            <li>Tailored interview questions from skill gaps</li>
          </ul>
        </div>
        <div className="aim__card" aria-label="Example score breakdown (sample data)">
          <div className="aim__card-head">
            <div><small>Example match</small><strong>{total}<span>/100</span></strong></div>
            <em>Sample data</em>
          </div>
          {breakdown.map((b) => (
            <div key={b.label} className="aim__row">
              <div className="aim__row-top"><span>{b.label}</span><b>{b.earned}/{b.weight}</b></div>
              <div className="aim__bar"><span style={{ width: `${(b.earned / b.weight) * 100}%` }} /></div>
            </div>
          ))}
          <div className="aim__chips">
            {matched.map((m) => <span key={m} className="aim__chip aim__chip--ok"><Check size={12} aria-hidden />{m}</span>)}
            {missing.map((m) => <span key={m} className="aim__chip aim__chip--miss"><X size={12} aria-hidden />{m}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
