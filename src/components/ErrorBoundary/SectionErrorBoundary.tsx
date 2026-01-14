import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AlertTriangle, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  sectionName?: string;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  retryable?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  retryCount: number;
  showDetails: boolean;
}

const MAX_RETRIES = 3;

export class SectionErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    retryCount: 0,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    
    console.error(`[SectionError: ${this.props.sectionName || 'Unknown'}]`, error, errorInfo);
    
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
    
    // Auto-retry logic
    if (this.props.retryable !== false && this.state.retryCount < MAX_RETRIES) {
      setTimeout(() => {
        this.handleRetry();
      }, 1000 * (this.state.retryCount + 1)); // Exponential backoff
    }
  }

  private handleRetry = () => {
    this.setState(prev => ({
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: prev.retryCount + 1,
    }));
  };

  private toggleDetails = () => {
    this.setState(prev => ({ showDetails: !prev.showDetails }));
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { error, errorInfo, retryCount, showDetails } = this.state;
      const { sectionName, retryable = true } = this.props;

      return (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm text-destructive">
                  {sectionName ? `Error in ${sectionName}` : 'Something went wrong'}
                </h4>
                <p className="text-xs text-muted-foreground mt-1">
                  {error?.message || 'An unexpected error occurred'}
                </p>
                
                {retryable && retryCount < MAX_RETRIES && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Auto-retrying... ({retryCount + 1}/{MAX_RETRIES})
                  </p>
                )}

                <div className="flex items-center gap-2 mt-3">
                  {retryable && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={this.handleRetry}
                      className="h-7 text-xs gap-1.5"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Retry
                    </Button>
                  )}
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={this.toggleDetails}
                    className="h-7 text-xs gap-1.5"
                  >
                    {showDetails ? (
                      <>
                        <ChevronUp className="w-3 h-3" />
                        Hide Details
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3 h-3" />
                        Show Details
                      </>
                    )}
                  </Button>
                </div>

                {showDetails && errorInfo && (
                  <pre className="mt-3 p-2 bg-muted rounded text-[10px] overflow-auto max-h-32 font-mono">
                    {errorInfo.componentStack}
                  </pre>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

// Static displayName for debugging
(SectionErrorBoundary as React.ComponentType).displayName = 'SectionErrorBoundary';
