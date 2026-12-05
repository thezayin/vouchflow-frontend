import React from "react";
import { telemetryReporter } from "@vouchflow/core-data";

interface GlobalErrorBoundaryProps {
  children: React.ReactNode;
}

interface GlobalErrorBoundaryState {
  hasError: boolean;
}

export class GlobalErrorBoundary extends React.Component<
  GlobalErrorBoundaryProps,
  GlobalErrorBoundaryState
> {
  constructor(props: GlobalErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): GlobalErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    telemetryReporter.captureException(error, {
      boundary: "GlobalErrorBoundary",
      componentStack: info.componentStack ?? "",
    });
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: "24px",
            background: "var(--vf-canvas)",
            color: "var(--vf-text)",
          }}
        >
          <div
            style={{
              maxWidth: "460px",
              padding: "28px",
              borderRadius: "20px",
              background: "var(--vf-surface)",
              border: "1px solid var(--vf-border-subtle)",
            }}
          >
            <h1 style={{ margin: "0 0 8px", fontSize: "20px", fontWeight: 600 }}>
              Something went wrong
            </h1>
            <p
              style={{
                margin: "0 0 18px",
                fontSize: "14px",
                color: "var(--vf-text-muted-surface)",
              }}
            >
              An unexpected UI error occurred and a sanitized diagnostic report was logged.
            </p>
            <button
              type="button"
              className="vf-btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload workspace
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
