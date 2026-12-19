import { Link } from 'react-router-dom';
import { MapPin, Clock, IndianRupee, Wallet } from 'lucide-react';
import Badge from './Badge';
import { cap, formatExperience, formatSalary, timeAgo } from '../../utils/format';
import './JobCard.css';

export default function JobCard({ job, to, fit }) {
  return (
    <Link to={to} className="job-card">
      <div className="job-card__top">
        <div>
          <h3>{job.title}</h3>
          <p className="muted">{job.companyName}</p>
        </div>
        {fit !== undefined && fit > 0 && <Badge tone="success">{fit}% skill fit</Badge>}
      </div>
      <ul className="job-card__meta">
        <li><MapPin size={14} aria-hidden />{job.location} · {cap(job.workMode)}</li>
        <li><Clock size={14} aria-hidden />{formatExperience(job.minExperience, job.maxExperience)}</li>
        <li><IndianRupee size={14} aria-hidden />{formatSalary(job.salaryMin, job.salaryMax)}</li>
        {job.applicationFee > 0 && <li><Wallet size={14} aria-hidden />Application fee ₹{job.applicationFee}</li>}
      </ul>
      <div className="chips">
        {(job.requiredSkills || []).slice(0, 5).map((s) => <span key={s} className="chip">{s}</span>)}
      </div>
      <p className="job-card__time small muted">Posted {timeAgo(job.createdAt)}</p>
    </Link>
  );
}
