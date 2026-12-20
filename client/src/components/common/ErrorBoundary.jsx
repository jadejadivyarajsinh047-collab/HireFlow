import { Component } from 'react';

// Stops a crash in one page from leaving a blank white screen, and says what went wrong.
// If a page file failed to load because a new version was deployed meanwhile, it reloads once by itself.
const isChunkError = (e) => /dynamically imported module|Importing a module script failed|Loading chunk|Minified React error #306/i.test(`${e?.message || e}`);

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) { return { error }; }

  componentDidCatch(error) {
    console.error('Page crashed:', error);
    try {
      if (isChunkError(error) && !sessionStorage.getItem('hf_reloaded')) {
        sessionStorage.setItem('hf_reloaded', '1');
        window.location.reload();
      }
    } catch { /* storage blocked: just show the message */ }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', fontFamily: 'Inter, Arial, sans-serif' }}>
        <div style={{ maxWidth: 440 }}>
          <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>This page could not load</h1>
          <p style={{ color: '#5b6770', margin: '0 0 16px' }}>Reload to get the latest version. If it keeps happening, send this message to support:</p>
          <code style={{ display: 'block', background: '#f1f4f6', padding: 10, borderRadius: 6, fontSize: 12, wordBreak: 'break-word', margin: '0 0 16px' }}>{String(this.state.error?.message || this.state.error).slice(0, 300)}</code>
          <button onClick={() => { try { sessionStorage.removeItem('hf_reloaded'); } catch { /* ignore */ } window.location.href = '/'; }}
            style={{ padding: '10px 18px', borderRadius: 6, border: 0, background: '#16A37B', color: '#fff', cursor: 'pointer' }}>Go to home</button>
        </div>
      </div>
    );
  }
}
