import './PlatformStats.css';

// Product facts (not usage claims): these describe what the platform does.
const stats = [
  { value: '3', label: 'Role-based workspaces' },
  { value: '6', label: 'Pipeline stages, tracked live' },
  { value: '0–100', label: 'Explainable match score' },
  { value: '3', label: 'Aptitude sections, auto-scored' },
];

export default function PlatformStats() {
  return (
    <section className="pstats" aria-label="Platform at a glance">
      <div className="container pstats__grid">
        {stats.map((s) => (
          <div key={s.label} className="pstats__item">
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
