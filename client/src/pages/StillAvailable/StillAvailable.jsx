// Screen:    StillAvailable
// URL:       ROUTES.STILL_AVAILABLE  ("/still-available?answer=available#<token>")
// Job:       The page behind the buttons of a reminder email. A seller confirms here that a home is
//            still available, sold or paused. No login: the token says which home it is about.
//            Opening the page changes nothing, because email programs open links to scan them.
import { useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { AVAILABILITY_ANSWER, LISTING_STATUS } from "@realestate/shared";
import AvailabilityChoice from "../../components/AvailabilityChoice.jsx";
import Button from "../../components/Button.jsx";
import Loader from "../../components/Loader.jsx";
import Notice from "../../components/Notice.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import {
  answerAvailabilityLink,
  checkAvailabilityLink,
} from "../../services/still-available.service.js";
import { answerSaved } from "../../utils/availability.js";

const ANSWERS = Object.values(AVAILABILITY_ANSWER);
const myListings = <Button to={ROUTES.MY_LISTINGS}>Go to My listings</Button>;

// The link was used, is too old or is not complete (410, 400), or the server did not answer
function LinkProblem({ error, onRetry }) {
  if (error.status === 410 || error.status === 400) {
    return (
      <ResultCard
        icon="clock"
        title={error.message}
        text="Each link works once and for 14 days. You can always change your listing in My listings."
        actions={myListings}
      />
    );
  }
  return (
    <ResultCard
      icon="alert"
      tone="danger"
      title="This page could not be loaded"
      text={error.message}
      actions={<Button onClick={onRetry}>Try again</Button>}
    />
  );
}

export default function StillAvailable() {
  usePageTitle("Is this home still available?");
  const token = useLocation().hash.slice(1);
  const [params] = useSearchParams();
  // The button that was pressed in the email is chosen already
  const pressed = params.get("answer");
  const [answer, setAnswer] = useState(ANSWERS.includes(pressed) ? pressed : ANSWERS[0]);
  const [attempt, setAttempt] = useState(0); // "Try again" adds one
  const link = useLoad(
    () =>
      checkAvailabilityLink(token).then(
        (listing) => ({ listing }),
        (error) => ({ error }),
      ),
    `${token}-${attempt}`,
  );
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null); // the error of the last try

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await answerAvailabilityLink(token, answer);
      setSaved(true);
    } catch (error) {
      setProblem(error);
    } finally {
      setBusy(false);
    }
  }

  if (!link.data) return <Loader label="Opening your link" fullScreen />;
  const { listing, error } = link.data;
  if (error || problem?.status === 410) {
    return (
      <main className="page">
        <LinkProblem error={error ?? problem} onRetry={() => setAttempt((n) => n + 1)} />
      </main>
    );
  }
  if (saved) {
    const { title, text } = answerSaved(answer, listing.type);
    return (
      <main className="page">
        <ResultCard
          icon="check"
          tone="success"
          title={title}
          text={text}
          actions={
            <>
              <Button to={buildRoute(ROUTES.LISTING, { id: listing.id })}>View the listing</Button>
              <Button to={ROUTES.MY_LISTINGS} variant="secondary">
                Go to My listings
              </Button>
            </>
          }
        >
          <p className="font-semibold">{listing.title}</p>
        </ResultCard>
      </main>
    );
  }

  return (
    <main className="page">
      <form
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-2xl rounded-hero bg-surface p-5 shadow-soft ring-1 ring-ink/5 sm:p-10"
      >
        <h1 className="page-title-sm">Is this home still available?</h1>
        <p className="mt-4 text-lg font-semibold">{listing.title}</p>
        <p className="mt-1 text-muted">
          {listing.status === LISTING_STATUS.LIVE
            ? "It is currently shown in search. Nothing changes until you confirm your answer."
            : "It is currently not shown in search. Nothing changes until you confirm your answer."}
        </p>
        <div className="mt-8">
          <AvailabilityChoice type={listing.type} value={answer} onChange={setAnswer} />
        </div>
        {problem && (
          <Notice tone="danger" className="mt-6">
            {problem.message}
          </Notice>
        )}
        <Button type="submit" size="lg" loading={busy} className="mt-8 max-sm:w-full">
          Confirm answer
        </Button>
      </form>
    </main>
  );
}
