// Safety net: if any screen crashes while drawing, show a message with a way out
// instead of a blank white page. App.jsx gives it key={pathname}, so moving to another page
// starts fresh. The error itself goes to the browser console for whoever is debugging.
import { Component } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../constants/routes.js";
import Button from "./Button.jsx";
import Logo from "./Logo.jsx";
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
      <>
        {/* The navigation is gone too: only the way home */}
        <header className="border-b border-border bg-surface">
          <div className="wrap flex h-header items-center">
            <Link to={ROUTES.HOME} aria-label="Aawas home" className="flex h-11 items-center">
              <Logo />
            </Link>
          </div>
        </header>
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
      </>
    );
  }
}
