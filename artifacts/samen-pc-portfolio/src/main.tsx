import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/base.css';
import './styles/shell.css';
import './styles/apps.css';

/** If the portfolio itself crashes, at least it crashes in character. */
class Crash extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="bsod" onClick={() => location.reload()}><pre>{'SAMEN-PC has run into a real problem. This one is not a joke.\n\nClick anywhere to restart. If it keeps happening, please write to\nahmadsamenpc@gmail.com and say what you clicked.'}</pre></main>;
  }
}

createRoot(document.getElementById('root')!).render(<StrictMode><Crash><App /></Crash></StrictMode>);
