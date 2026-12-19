import './PageLoader.css';

export default function PageLoader({ label = 'Loading' }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="page-loader__bar" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
