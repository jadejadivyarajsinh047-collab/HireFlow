import './Card.css';
export default function Card({ title, action, children, className = '', padded = true }) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || action) && (
        <div className="card__head"><h2>{title}</h2>{action}</div>
      )}
      <div className={padded ? 'card__body' : ''}>{children}</div>
    </section>
  );
}
