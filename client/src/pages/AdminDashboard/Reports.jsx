// Listings that people reported ("Report this listing"), for the admin dashboard (API.REPORTS).
// To check: oldest first, keep the listing or hide it. Handled: what was decided.
import { useState } from "react";
import { Link } from "react-router-dom";
import { REPORT_REASON_LABEL, REPORT_STATUS } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import Dialog, { DialogActions } from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import Notice from "../../components/Notice.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getReports, resolveReport } from "../../services/reports.service.js";
import { momentDay } from "../../utils/dates.js";

const TABS = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Closed" },
];

const RESULT = {
  [REPORT_STATUS.ACTIONED]: { label: "Listing hidden", tone: "danger" },
  [REPORT_STATUS.DISMISSED]: { label: "Listing kept", tone: "neutral" },
};

const howMany = (count) => `${count} ${count === 1 ? "report" : "reports"}`;

function HideDialog({ report, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const others = report.openReportsOnListing - 1;

  async function handleConfirm() {
    setBusy(true);
    setError("");
    try {
      onDone(await resolveReport(report.id, "hide"));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Hide this listing?" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <p className="font-semibold">{report.listing.title}</p>
          <p className="text-muted">Listed by {report.listing.sellerFullName}</p>
        </div>
        <ul className="list-disc space-y-1 pl-5">
          <li>It can no longer be found or booked, and it will be archived.</li>
          <li>The seller is informed of the reason.</li>
          <li>
            {others > 0
              ? `All ${others + 1} open reports about it will be closed, and the people who sent them will be notified.`
              : "The report will be closed, and the person who sent it will be notified."}
          </li>
        </ul>
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
      <DialogActions>
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Go back
        </Button>
        <Button variant="danger" onClick={handleConfirm} loading={busy}>
          Hide listing
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function Report({ report, busy, onKeep, onHide }) {
  const { listing, reporter } = report;
  const open = report.status === REPORT_STATUS.OPEN;
  const result = RESULT[report.status];

  return (
    <li className="rounded-card bg-surface p-4 shadow-soft ring-1 ring-ink/5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight">
            {REPORT_REASON_LABEL[report.reason] ?? report.reason}
          </h2>
          <p>
            <Link to={buildRoute(ROUTES.LISTING, { id: listing.id })} className="link">
              {listing.title}
            </Link>{" "}
            <span className="text-muted">listed by {listing.sellerFullName}</span>
          </p>
        </div>
        {open && report.openReportsOnListing > 1 && (
          <Badge tone="danger">{howMany(report.openReportsOnListing)} about this listing</Badge>
        )}
        {result && <Badge tone={result.tone}>{result.label}</Badge>}
      </div>
      {report.details && (
        <p className="mt-4 rounded-photo bg-background p-4 whitespace-pre-line">
          “{report.details}”
        </p>
      )}
      <p className="mt-4 text-sm text-muted">
        Sent by {reporter.fullName} ({reporter.email}) on {momentDay(report.createdAt)}.
        {report.resolvedAt &&
          ` Handled on ${momentDay(report.resolvedAt)}${report.resolvedBy ? ` by ${report.resolvedBy}` : ""}.`}
      </p>
      {open && (
        <div className="mt-5 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={onKeep} loading={busy}>
            Keep the listing
          </Button>
          <Button size="sm" variant="danger" onClick={onHide} disabled={busy}>
            Hide the listing
          </Button>
        </div>
      )}
    </li>
  );
}

export default function Reports({ tab, onTab }) {
  usePageTitle("Reports");
  const toast = useToast();
  const status = tab === "resolved" ? "resolved" : "open";
  const reports = useLoad(() => getReports(status), status);
  const [hiding, setHiding] = useState(null); // the report in the dialog
  const [busyId, setBusyId] = useState(null);

  // Keeping closes one report, hiding closes all that are open on the listing
  async function handleKeep(report) {
    setBusyId(report.id);
    try {
      await resolveReport(report.id, "dismiss");
      reports.setData((items) =>
        items
          .filter((r) => r.id !== report.id)
          .map((r) =>
            r.listing.id === report.listing.id
              ? { ...r, openReportsOnListing: r.openReportsOnListing - 1 }
              : r,
          ),
      );
      toast("Report closed. The listing stays on the site.");
    } catch (err) {
      toast(err.message, { tone: "error" });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Reports"
        text="Listings reported as incorrect, no longer available or fraudulent."
      />
      <Tabs id="reports" label="Reports" value={status} onChange={onTab} items={TABS} />
      <div {...tabPanel("reports", status)} className="mt-5">
        <LoadState
          of={reports}
          errorTitle="The reports could not be loaded"
          waiting={<Skeleton className="h-52 rounded-card" />}
          empty={
            <EmptyState
              icon="flag"
              title={status === "open" ? "No open reports" : "No closed reports yet"}
              text={
                status === "open"
                  ? "Reported listings will appear here."
                  : "Your decisions about reports are kept here."
              }
            />
          }
        >
          {(items) => (
            <ul className="space-y-4">
              {items.map((report) => (
                <Report
                  key={report.id}
                  report={report}
                  busy={busyId === report.id}
                  onKeep={() => handleKeep(report)}
                  onHide={() => setHiding(report)}
                />
              ))}
            </ul>
          )}
        </LoadState>
      </div>
      {hiding && (
        <HideDialog
          report={hiding}
          onClose={() => setHiding(null)}
          onDone={({ closed }) => {
            reports.setData((items) => items.filter((r) => r.listing.id !== hiding.listing.id));
            toast(`Listing hidden, ${howMany(closed)} closed.`);
            setHiding(null);
          }}
        />
      )}
    </>
  );
}
