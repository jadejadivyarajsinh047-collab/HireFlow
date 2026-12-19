import './StatCard.css';
export default function StatCard({ label, value, icon: Icon, hint }) {
  return (
    <div className="stat-card">
      {Icon && <span className="stat-card__icon"><Icon size={18} aria-hidden /></span>}
      <div>
        <p className="stat-card__value">{value}</p>
        <p className="stat-card__label">{label}</p>
        {hint && <p className="stat-card__hint">{hint}</p>}
      </div>
    </div>
  );
}
