import { Component, type ReactNode } from "react";
import { clearSession } from "../api/session";
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <section role="alert" className="p-6">
        <h1>Something went wrong</h1>
        <p>Your session can be reset safely.</p>
        <button
          onClick={() => {
            clearSession();
            window.location.assign("/");
          }}
        >
          Return to sign in
        </button>
      </section>
    ) : (
      this.props.children
    );
  }
}
