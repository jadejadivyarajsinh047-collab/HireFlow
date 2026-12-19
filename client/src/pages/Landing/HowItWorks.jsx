import { FileUp, ScanSearch, ListChecks, BadgeCheck } from 'lucide-react';
import './HowItWorks.css';

const steps = [
  { icon: FileUp, title: 'Upload your resume', text: 'Candidates upload a PDF or DOCX. Skills, education and experience are extracted automatically.' },
  { icon: ScanSearch, title: 'Get matched', text: 'Each application is scored against the job with a breakdown of matched and missing skills.' },
  { icon: ListChecks, title: 'Clear the rounds', text: 'Aptitude test, technical and HR interviews, each visible to both sides.' },
  { icon: BadgeCheck, title: 'Receive a decision', text: 'Recruiters record feedback and ratings, then make the final call.' },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="how">
      <div className="container">
        <header className="how__head">
          <h2>How it works</h2>
          <p>Four steps from application to offer.</p>
        </header>
        <ol className="how__steps">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title}>
              <span className="how__num">{String(i + 1).padStart(2, '0')}</span>
              <Icon size={22} aria-hidden />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
