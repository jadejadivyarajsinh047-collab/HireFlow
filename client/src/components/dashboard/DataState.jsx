import { Loader2 } from 'lucide-react';
import FormAlert from '../common/FormAlert';
import './DataState.css';

// Renders a loading spinner or error in place of children.
export default function DataState({ loading, error, children }) {
  if (loading) return <div className="data-state"><Loader2 className="data-state__spin" size={22} aria-label="Loading" /></div>;
  if (error) return <FormAlert type="error">{error}</FormAlert>;
  return children;
}
