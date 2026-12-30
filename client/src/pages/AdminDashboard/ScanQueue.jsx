// Scan requests from sellers, for the admin dashboard: one card per request, with what its status
// allows next (the rules come from the scans API):
//   requested     -> book a visit, or cancel
//   visit booked  -> upload the tour, mark as scanned, change the date, or cancel
//   scanned       -> upload the tour (that publishes the listing), or cancel
//   published     -> add a second file for the time of day, if the light is painted into the scan
//   cancelled     -> nothing more to do
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SCAN_STATUS } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import Dialog, { ConfirmDialog, DialogActions } from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import Input from "../../components/Input.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import Notice from "../../components/Notice.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import {
  getScanQueue,
  updateScanStatus,
  uploadLitTour,
  uploadTour,
} from "../../services/admin.service.js";
import { momentDay, momentInput, momentTime, prettyDay } from "../../utils/dates.js";
import { SCAN_STATUS_META } from "../../utils/statusLabels.js";

const { PENDING, SCHEDULED, SCANNED, PUBLISHED, CANCELLED } = SCAN_STATUS;
const TABS = [PENDING, SCHEDULED, SCANNED, PUBLISHED, CANCELLED].map((status) => ({
  value: status,
  label: SCAN_STATUS_META[status].label,
}));

// Same limit as the server (server/src/modules/scans/scans.upload.js, MAX_TOUR_MB)
const MAX_TOUR_MB = 50;

// What the date box starts with: the visit as it is booked now, else 10:00 on the day asked for
function firstTime({ scheduledFor, preferredDate }) {
  if (scheduledFor) return momentInput(scheduledFor);
  return preferredDate ? `${preferredDate}T10:00` : "";
}

function VisitDialog({ request, busy, error, onSave, onClose }) {
  const [when, setWhen] = useState(() => firstTime(request));
  const [missing, setMissing] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    if (!when) return setMissing(true);
    onSave(new Date(when).toISOString()); // the admin's own time zone -> a moment
  }

  return (
    <Dialog title="Book the scan visit" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p>
          Call {request.sellerFullName} first to arrange a time. They will be notified when you
          save.
        </p>
        <Input
          label="Date and time of the visit"
          name="visit"
          type="datetime-local"
          value={when}
          onChange={(event) => {
            setWhen(event.target.value);
            setMissing(false);
          }}
          hint={
            request.preferredDate && `The seller requested ${prettyDay(request.preferredDate)}.`
          }
          error={missing && "Choose a date and time"}
        />
        {error && <Notice tone="danger">{error}</Notice>}
        <DialogActions>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Go back
          </Button>
          <Button type="submit" loading={busy}>
            Save the visit
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function Fact({ label, className, children }) {
  return (
    <div className={className}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}

function ScanCard({ request, onChanged }) {
  const { status } = request;
  const [dialog, setDialog] = useState(null); // "visit" | "cancel"
  const [busy, setBusy] = useState(""); // the status it is changing to, "upload" or "lit"
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const meta = SCAN_STATUS_META[status];

  const open = (name) => () => {
    setError("");
    setDialog(name);
  };

  async function change(next, message, scheduledFor) {
    setBusy(next);
    setError("");
    try {
      const updated = await updateScanStatus(request.id, next, scheduledFor);
      setDialog(null);
      onChanged(updated, message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  // The chosen file: a new tour, or the second file of the tour that is published
  async function handleFile(event) {
    const file = event.target.files[0];
    event.target.value = ""; // so that the same file can be chosen again
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".glb")) return setError("Choose a .glb file.");
    if (file.size > MAX_TOUR_MB * 1024 * 1024)
      return setError(`This file is larger than ${MAX_TOUR_MB} MB.`);
    const lit = status === PUBLISHED;
    setBusy(lit ? "lit" : "upload");
    setError("");
    try {
      if (lit) {
        await uploadLitTour(request.id, file);
        onChanged(request, "The tour can now show sun and shadows at every time of day.");
        return;
      }
      const tourUrl = await uploadTour(request.id, file);
      onChanged(
        { ...request, status: PUBLISHED, tourUrl },
        "The listing is live with its 3D tour.",
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <li className="rounded-card bg-surface p-4 shadow-soft ring-1 ring-ink/5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight">
            <Link
              to={buildRoute(ROUTES.LISTING, { id: request.listingId })}
              className="underline-offset-4 hover:text-primary hover:underline"
            >
              {request.listingTitle}
            </Link>
          </h2>
          <p className="mt-1 text-muted">
            Request {request.id}, sent on {momentDay(request.createdAt)}
          </p>
        </div>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 rounded-photo bg-background p-4 sm:grid-cols-3 sm:gap-x-8 sm:p-5">
        <Fact label="Seller">{request.sellerFullName}</Fact>
        <Fact label="Day requested by the seller">
          {request.preferredDate ? prettyDay(request.preferredDate) : "Any day"}
        </Fact>
        <Fact label="Visit">
          {request.scheduledFor ? momentTime(request.scheduledFor) : "Not booked yet"}
        </Fact>
        {request.notes && (
          <Fact label="Notes from the seller" className="col-span-full">
            {request.notes}
          </Fact>
        )}
      </dl>

      {error && !dialog && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}

      {status !== CANCELLED && (
        <div className="mt-5 flex flex-wrap gap-2">
          {status === PENDING && (
            <Button size="sm" onClick={open("visit")}>
              Book a visit
            </Button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".glb,model/gltf-binary"
            aria-label="3D tour file"
            hidden
            onChange={handleFile}
          />
          {(status === SCHEDULED || status === SCANNED) && (
            <Button
              size="sm"
              loading={busy === "upload"}
              onClick={() => fileRef.current.click()}
              title={`A .glb file up to ${MAX_TOUR_MB} MB`}
            >
              {busy === "upload" ? "Uploading the tour" : "Upload the tour and publish"}
            </Button>
          )}
          {status === SCHEDULED && (
            <>
              <Button
                size="sm"
                variant="secondary"
                loading={busy === SCANNED}
                onClick={() => change(SCANNED, "Marked as scanned.")}
              >
                Mark as scanned
              </Button>
              <Button size="sm" variant="secondary" onClick={open("visit")}>
                Change the visit
              </Button>
            </>
          )}
          {status === PUBLISHED ? (
            <>
              <Button
                size="sm"
                variant="secondary"
                to={buildRoute(ROUTES.TOUR, { id: request.listingId })}
              >
                <Icon name="cube" className="h-5 w-5" /> Open the 3D tour
              </Button>
              <Button
                size="sm"
                variant="ghost"
                loading={busy === "lit"}
                onClick={() => fileRef.current.click()}
                title={`The same model without painted light, a .glb file up to ${MAX_TOUR_MB} MB`}
              >
                {busy === "lit" ? "Uploading the file" : "Add a file for the time of day"}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="ghost" onClick={open("cancel")}>
              Cancel request
            </Button>
          )}
        </div>
      )}

      {dialog === "visit" && (
        <VisitDialog
          request={request}
          busy={busy === SCHEDULED}
          error={error}
          onSave={(moment) =>
            change(SCHEDULED, "Visit saved. The seller has been notified.", moment)
          }
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "cancel" && (
        <ConfirmDialog
          title="Cancel this scan request?"
          text={`${request.sellerFullName} will be notified. A listing that was waiting for this scan becomes a draft again.`}
          confirmLabel="Cancel request"
          danger
          busy={busy === CANCELLED}
          error={error}
          onConfirm={() => change(CANCELLED, "Request cancelled. The seller has been notified.")}
          onClose={() => setDialog(null)}
        />
      )}
    </li>
  );
}

export default function ScanQueue({ tab, onTab }) {
  usePageTitle("Scan requests");
  const toast = useToast();
  const status = TABS.some((item) => item.value === tab) ? tab : PENDING;
  const queue = useLoad(() => getScanQueue(status), status);

  // A request that moved on leaves this tab
  function handleChanged(updated, message) {
    queue.setData((list) =>
      list
        .map((r) => (r.id === updated.id ? { ...r, ...updated } : r))
        .filter((r) => r.status === status),
    );
    toast(message);
  }

  return (
    <>
      <PageHeader
        title="Scan requests"
        text="Sellers who requested a visit and a scan of their home, oldest first."
      />
      <Tabs id="scans" label="Status" value={status} onChange={onTab} items={TABS} />
      <div {...tabPanel("scans", status)} className="mt-5">
        <LoadState
          of={queue}
          errorTitle="The scan requests could not be loaded"
          waiting={
            <div className="grid gap-4">
              <Skeleton className="h-64 rounded-card" />
              <Skeleton className="h-64 rounded-card" />
            </div>
          }
          empty={
            <EmptyState
              icon="scan"
              title="No requests in this group"
              text={`There are no scan requests with the status “${SCAN_STATUS_META[status].label}”.`}
            />
          }
        >
          {(items) => (
            <ul className="space-y-4">
              {items.map((request) => (
                <ScanCard key={request.id} request={request} onChanged={handleChanged} />
              ))}
            </ul>
          )}
        </LoadState>
      </div>
    </>
  );
}
