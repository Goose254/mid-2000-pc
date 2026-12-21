import React from 'react';

interface ErrorBoundaryProps {
  /** Affiché à la place du contenu en panne (rien par défaut). */
  fallback?: React.ReactNode;
  /** Appelé une fois, quand le contenu tombe en panne. */
  onError?: () => void;
  children: React.ReactNode;
}

/**
 * Isole une partie de l'interface : si son rendu lève une erreur, seule cette
 * partie est remplacée. Sans elle, React retire tout l'écran.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error(error, info.componentStack);
    this.props.onError?.();
  }

  render() {
    return this.state.hasError ? (this.props.fallback ?? null) : this.props.children;
  }
}
