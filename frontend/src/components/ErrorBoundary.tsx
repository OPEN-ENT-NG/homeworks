import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import i18n from '../i18n';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div style={{ padding: '2rem' }}>
            <p>{i18n.t('homeworks.error.unexpected', { ns: 'homeworks' })}</p>
            <a href="/homeworks">
              {i18n.t('homeworks.error.back', { ns: 'homeworks' })}
            </a>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
