// Safety net: if any screen crashes while drawing, show a message with a way out
// instead of a blank white page. App.jsx gives it key={pathname}, so moving to another page
// starts fresh. The error itself goes to the browser console for whoever is debugging.
import { Component } from "react";
import { ROUTES } from "../constants/routes.js";
import Button from "./Button.jsx";
import ResultCard from "./ResultCard.jsx";

export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error("Screen crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="page">
        <ResultCard
          icon="alert"
          tone="danger"
          title="This page could not be shown"
          text="Something went wrong on our side. Please try again or go to the home page."
          actions={
            <>
              <Button onClick={() => window.location.reload()}>Try again</Button>
              <Button to={ROUTES.HOME} variant="secondary">
                Go to the home page
              </Button>
            </>
          }
        />
      </main>
    );
  }
}
