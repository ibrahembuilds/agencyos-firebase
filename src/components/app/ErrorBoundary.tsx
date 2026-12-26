import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FullPageMessage } from "./FullPageMessage";

/** Replaces a blank page when something unexpected breaks while drawing the app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <FullPageMessage title="Something went wrong">
        <p className="text-muted-foreground">
          Reloading usually fixes this. If it keeps happening, open the browser console and report
          the error it shows.
        </p>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </FullPageMessage>
    );
  }
}
