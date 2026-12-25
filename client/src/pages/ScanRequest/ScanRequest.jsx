// Screen:    ScanRequest
// URL:       ROUTES.SCAN_REQUEST  ("/sell/scan-request"), and ?view=requests for Requests.jsx
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 11 Seller Scan Request
// Job:       A seller lists a property in three steps: its details, photos, and the day on which
//            our team can come and scan it. Sellers only (App.jsx).
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import ScanVisitForm from "../../components/ScanVisitForm.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { createListing } from "../../services/listings.service.js";
import PhotosStep from "./PhotosStep.jsx";
import PropertyForm from "./PropertyForm.jsx";
import Requests from "./Requests.jsx";

const STEPS = [
  { label: "Details", title: "Property details" },
  { label: "Photos", title: "Photos" },
  { label: "Scan visit", title: "Scan visit" },
];
const DONE = STEPS.length;

// The three steps in a dark room: beside the form on wide screens, else in a row above it
function Steps({ step }) {
  return (
    <div className="room rounded-card! p-4 sm:p-5 xl:sticky xl:top-under-header xl:order-last xl:rounded-hero! xl:p-7">
      <ol className="flex gap-2 xl:flex-col xl:gap-8">
        {STEPS.map(({ label }, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`relative flex flex-1 items-center gap-3 max-sm:flex-col max-sm:gap-2 max-sm:text-sm xl:text-lg xl:not-first:before:absolute xl:not-first:before:bottom-full xl:not-first:before:left-5 xl:not-first:before:mb-1.5 xl:not-first:before:h-5 xl:not-first:before:w-px ${
              i <= step ? "xl:not-first:before:bg-brass" : "xl:not-first:before:bg-white/25"
            } ${i === step ? "font-semibold" : "text-white/75"}`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold tabular-nums ${
                i === step
                  ? "bg-brass text-void"
                  : i < step
                    ? "bg-white/15 text-brass"
                    : "ring-1 ring-white/35"
              }`}
            >
              {i < step ? <Icon name="check" className="h-5 w-5" /> : i + 1}
            </span>
            {label}
            {i < step && <span className="sr-only">(done)</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function ListProperty() {
  usePageTitle("List your property");
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [listing, setListing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const titleRef = useRef(null);

  // The next step starts at the top, and screen readers read out its title
  useEffect(() => {
    if (step === 0 || step === DONE) return; // ResultCard does the same by itself
    window.scrollTo(0, 0);
    titleRef.current.focus({ preventScroll: true });
  }, [step]);

  // Creates the listing as a draft
  async function handleProperty(fields) {
    setBusy(true);
    setError("");
    try {
      setListing(await createListing(fields));
      setStep(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (step === DONE) {
    return (
      <main className="max-w-3xl">
        <ResultCard
          icon="check"
          tone="success"
          title="Scan visit requested"
          text={`Our team will call you to agree on the time. ${listing.title} goes live with its 3D tour after the scan.`}
          actions={
            <>
              <Button to={ROUTES.MY_LISTINGS}>Go to My listings</Button>
              <Button to={buildRoute(ROUTES.LISTING, { id: listing.id })} variant="secondary">
                See the listing
              </Button>
            </>
          }
        />
      </main>
    );
  }

  return (
    <main>
      <PageHeader
        title="List your property"
        text="Listing is free for owners. Your property stays a draft until our team has scanned it."
      />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_17rem] xl:gap-5">
        <Steps step={step} />
        <section className="rounded-hero bg-surface p-4 shadow-soft ring-1 ring-ink/5 sm:p-8">
          <h2 ref={titleRef} tabIndex={-1} className="section-title mb-6 outline-none">
            {STEPS[step].title}
          </h2>
          {step === 0 && <PropertyForm onSubmit={handleProperty} busy={busy} error={error} />}
          {step === 1 && <PhotosStep listing={listing} onDone={() => setStep(2)} />}
          {step === 2 && (
            <ScanVisitForm
              listing={listing}
              cancelLabel="Do this later"
              onCancel={() => navigate(ROUTES.MY_LISTINGS)}
              onRequested={() => setStep(DONE)}
            />
          )}
        </section>
      </div>
    </main>
  );
}

export default function ScanRequest() {
  const [params] = useSearchParams();
  return params.get("view") === "requests" ? <Requests /> : <ListProperty />;
}
