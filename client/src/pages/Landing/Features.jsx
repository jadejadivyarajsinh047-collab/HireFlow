import { Gauge, KanbanSquare, Timer, ClipboardCheck, CalendarClock, LineChart } from 'lucide-react';
import './Features.css';

const features = [
  { icon: Gauge, title: 'Explainable resume matching', text: 'Scores come from extracted skills, experience and education, never a black box.' },
  { icon: KanbanSquare, title: 'Kanban hiring pipeline', text: 'Move applicants between stages, add notes and act on many candidates at once.' },
  { icon: Timer, title: 'Proctored aptitude tests', text: 'Server-timed tests with auto-save, negative marking and tab-switch detection.' },
  { icon: ClipboardCheck, title: 'Private test results', text: 'Candidates submit the test and recruiters review the scores before deciding who moves on.' },
  { icon: CalendarClock, title: 'Interview scheduling', text: 'Schedule rounds, share meeting links and collect structured feedback.' },
  { icon: LineChart, title: 'Hiring analytics', text: 'Track funnel conversion, average scores and time-to-hire.' },
];

export default function Features() {
  return (
    <section id="features" className="features">
      <div className="container">
        <header className="features__head">
          <h2>Everything a hiring team needs</h2>
          <p>One platform for candidates, recruiters and administrators.</p>
        </header>
        <div className="features__grid">
          {features.map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <span className="features__icon"><Icon size={20} aria-hidden /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
