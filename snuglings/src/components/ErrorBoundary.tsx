import { Component, type ReactNode } from 'react';
import { Button } from './ui';

/** If a screen ever fails, the save is safe and there is a way back. */
export class ErrorBoundary extends Component<{ children: ReactNode; onReset: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() {
    if (!this.state.failed) return this.props.children;
    return <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center"><h1 className="text-3xl">Something tipped over</h1><p className="font-semibold text-ink-soft">Your companions are safe and your game is saved.</p><Button tone="coral" big onClick={() => { this.props.onReset(); this.setState({ failed: false }); }}>Go home</Button></div>;
  }
}
