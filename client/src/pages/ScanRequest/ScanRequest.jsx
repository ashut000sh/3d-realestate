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

function Steps({ step }) {
  return (
    <ol className="mb-8 flex gap-2 sm:gap-4">
      {STEPS.map(({ label }, i) => (
        <li
          key={label}
          aria-current={i === step ? "step" : undefined}
          className={`flex flex-1 items-center gap-2 border-t-2 pt-3 text-sm ${
            i <= step ? "border-primary" : "border-border"
          } ${i === step ? "font-semibold" : "text-muted"}`}
        >
          {i < step ? (
            <Icon name="check" className="h-4 w-4 text-primary" />
          ) : (
            <span className="tabular-nums">{i + 1}.</span>
          )}
          {label}
          {i < step && <span className="sr-only">(done)</span>}
        </li>
      ))}
    </ol>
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
    <main className="max-w-3xl">
      <PageHeader
        title="List your property"
        text="Listing is free for owners. Your property stays a draft until our team has scanned it."
      />
      <Steps step={step} />
      <section className="card">
        <h2 ref={titleRef} tabIndex={-1} className="section-title mb-4 outline-none">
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
    </main>
  );
}

export default function ScanRequest() {
  const [params] = useSearchParams();
  return params.get("view") === "requests" ? <Requests /> : <ListProperty />;
}
