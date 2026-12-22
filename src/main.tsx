import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installDebugDiagnostics } from './debugDiagnostics';

const diagnostics = installDebugDiagnostics();

type BoundaryProps = {
  children: React.ReactNode;
};

type BoundaryState = {
  failed: boolean;
};

class GameErrorBoundary extends React.Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    diagnostics.reportReactError(error, info.componentStack || undefined);
  }

  render() {
    if (this.state.failed) {
      return (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 2147483646,
          background: '#171717',
          color: '#fff',
          padding: 24,
          fontFamily: 'sans-serif',
          direction: 'rtl',
          textAlign: 'center'
        }}>
          <h2>حدث خطأ أثناء عرض اللعبة</h2>
          <p>تم حفظ تفاصيل الخطأ في لوحة التشخيص التي تظهر تلقائياً.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <GameErrorBoundary>
    <App />
  </GameErrorBoundary>
);
