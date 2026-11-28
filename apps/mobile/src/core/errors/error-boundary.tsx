import React from 'react';
import { ErrorState } from '@/components/feedback/ErrorState';
import { sentryReporter } from '@/core/monitoring/sentry';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    sentryReporter.captureError(error, { componentStack: info.componentStack });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return <ErrorState onRetry={this.handleReset} />;
    }
    return this.props.children;
  }
}
