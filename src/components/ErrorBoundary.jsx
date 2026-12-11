import React from "react";
import { Container, Button } from "react-bootstrap";
import { FiAlertTriangle, FiRefreshCw, FiHome } from "react-icons/fi";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error("Application ErrorBoundary caught an error:", error, errorInfo);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false });
    const base = import.meta.env.BASE_URL || "/";
    window.location.assign(base);
  };

  render() {
    if (this.state.hasError) {
      return (
        <Container className="py-5 mt-5" style={{ maxWidth: "600px" }}>
          <div
            className="p-4 p-md-5 text-center rounded-4"
            style={{
              background: "var(--card-bg)",
              border: "1px solid var(--card-border)",
              color: "var(--text-color)",
            }}
            role="alert"
          >
            <FiAlertTriangle size={40} className="text-warning mb-3" />
            <h1 className="h4 fw-bold mb-2">Something went wrong</h1>
            <p className="text-muted small mb-4">
              An unexpected error occurred while rendering this view. Please reload the page or return to the home page.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <Button variant="primary" size="sm" onClick={this.handleReload}>
                <FiRefreshCw className="me-1" /> Reload Page
              </Button>
              <Button variant="outline-secondary" size="sm" onClick={this.handleGoHome}>
                <FiHome className="me-1" /> Return Home
              </Button>
            </div>
          </div>
        </Container>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;