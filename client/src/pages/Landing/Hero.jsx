import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import Button from '../../components/common/Button';
import './Hero.css';

const rows = [
  { name: 'Aarav Mehta', role: 'Frontend Engineer', score: 91, stage: 'Technical' },
  { name: 'Diya Nair', role: 'Frontend Engineer', score: 84, stage: 'Aptitude' },
  { name: 'Kabir Shah', role: 'Frontend Engineer', score: 72, stage: 'Screening' },
];

export default function Hero() {
  return (
    <section className="hero">
      <div className="container hero__grid">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <span className="hero__eyebrow">AI-assisted hiring, end to end</span>
          <h1>Recruit Smarter. Hire Better. Move Faster.</h1>
          <p className="hero__sub">
            An intelligent hiring platform that connects exceptional talent with ambitious companies through AI-powered recruitment.
          </p>
          <div className="hero__cta">
            <Button to="/register?role=candidate" size="lg" variant="accent" icon={ArrowRight}>Find Your Next Opportunity</Button>
            <Button to="/register?role=recruiter" size="lg" variant="outline">Start Hiring</Button>
          </div>
          <ul className="hero__checks">
            <li><CheckCircle2 size={16} aria-hidden /> Explainable match scores</li>
            <li><CheckCircle2 size={16} aria-hidden /> Built-in aptitude tests</li>
          </ul>
        </motion.div>

        <motion.div className="hero__panel" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} aria-label="Product preview (sample data)">
          <div className="hero__panel-head">
            <strong>Applicants</strong>
            <span>Sample data</span>
          </div>
          <table>
            <thead><tr><th>Candidate</th><th>Match</th><th>Stage</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name}>
                  <td><b>{r.name}</b><small>{r.role}</small></td>
                  <td>
                    <div className="hero__score"><span style={{ width: `${r.score}%` }} /></div>
                    <small>{r.score}/100</small>
                  </td>
                  <td><em>{r.stage}</em></td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>
    </section>
  );
}
