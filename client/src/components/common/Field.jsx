import { useId } from 'react';
import './Field.css';

// Label + control + error/hint. `as` can be 'input' | 'textarea' | 'select'.
export default function Field({ label, error, hint, as = 'input', children, className = '', ...rest }) {
  const id = useId();
  const Control = as;
  return (
    <div className={`field ${error ? 'field--error' : ''} ${className}`.trim()}>
      {label && <label htmlFor={id} className="field__label">{label}</label>}
      <Control id={id} className="field__control" aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...rest}>
        {children}
      </Control>
      {error ? <p id={`${id}-e`} className="field__error" role="alert">{error}</p>
        : hint && <p className="field__hint">{hint}</p>}
    </div>
  );
}
