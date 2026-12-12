// Listing reports for the admin dashboard: buyers' "Report this listing" (API.REPORTS).
// Open tab: oldest first, with Dismiss and Hide listing. Resolved tab: what was decided.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { REPORT_REASON_LABEL, REPORT_STATUS } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getReports, resolveReport } from "../../services/reports.service.js";

const TABS = [
  { key: "open", label: "Open" },
  { key: "resolved", label: "Resolved" },
];

const when = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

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
      <div className="space-y-5">
        <div className="rounded-2xl bg-sand/60 p-4">
          <p className="font-semibold text-ink">{report.listing.title}</p>
          <p className="text-sm text-muted">by {report.listing.sellerFullName}</p>
        </div>
        <ul className="space-y-2 text-sm text-text/85">
          <li className="flex items-start gap-2">
            <Icon name="check" className="mt-0.5 h-4 w-4 text-success" /> Buyers can't see or book
            it any more (it becomes archived).
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check" className="mt-0.5 h-4 w-4 text-success" /> The seller gets a
            notification with the reason.
          </li>
          <li className="flex items-start gap-2">
            <Icon name="check" className="mt-0.5 h-4 w-4 text-success" />
            {others > 0
              ? `This report and ${others} other open report${others === 1 ? "" : "s"} on it are closed, and the people who sent them are thanked.`
              : "This report is closed and the person who sent it is thanked."}
          </li>
        </ul>
        {error && (
          <p
            className="flex items-center gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            <Icon name="alert" className="h-4 w-4" /> {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirm} loading={busy}>
            Yes, hide listing
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

// onChanged(): something was resolved (the dashboard can refresh its numbers)
export default function Reports({ onChanged }) {
  const [tab, setTab] = useState("open");
  const [state, setState] = useState({ tab: null, items: null, error: "" });
  const [hiding, setHiding] = useState(null); // report in the confirm dialog
  const [busyId, setBusyId] = useState(null);
  const toast = useToast();

  useEffect(() => {
    let cancelled = false;
    getReports(tab)
      .then((items) => !cancelled && setState({ tab, items, error: "" }))
      .catch((err) => !cancelled && setState({ tab, items: null, error: err.message }));
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const fresh = state.tab === tab;

  // Drop closed reports from the Open tab
  function removeClosed(listingId, reportId, wholeListing) {
    setState((s) => ({
      ...s,
      items: (s.items ?? [])
        .filter((r) => (wholeListing ? r.listing.id !== listingId : r.id !== reportId))
        .map((r) =>
          r.listing.id === listingId
            ? { ...r, openReportsOnListing: Math.max(0, r.openReportsOnListing - 1) }
            : r,
        ),
    }));
    onChanged?.();
  }

  async function handleDismiss(report) {
    setBusyId(report.id);
    try {
      await resolveReport(report.id, "dismiss");
      removeClosed(report.listing.id, report.id, false);
      toast("Report dismissed. The listing stays up");
    } catch (err) {
      toast(err.message, { tone: "error" });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="card overflow-hidden p-0">
      <div className="flex flex-wrap gap-1 border-b border-border px-4 pt-3" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 px-3 pb-3 text-sm font-semibold transition ${
              tab === t.key
                ? "border-primary text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
            {t.key === "open" && fresh && tab === "open" && state.items?.length > 0 && (
              <span className="ml-1.5 rounded-full bg-danger px-1.5 text-xs text-white">
                {state.items.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {!fresh ? (
        <div className="space-y-2 p-5">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : state.error ? (
        <p className="p-5 text-sm text-danger">{state.error}</p>
      ) : state.items.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={tab === "open" ? "check" : "flag"}
            title={tab === "open" ? "No open reports" : "No resolved reports yet"}
            text={
              tab === "open"
                ? "When buyers report a listing, it shows up here."
                : "Reports you dismiss or act on are kept here."
            }
          />
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {state.items.map((report) => (
            <li key={report.id} className="flex flex-wrap items-start gap-4 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
                <Icon name="flag" className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1 basis-64">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={buildRoute(ROUTES.LISTING, { id: report.listing.id })}
                    className="font-semibold text-ink hover:text-primary hover:underline"
                  >
                    {report.listing.title}
                  </Link>
                  {report.status === REPORT_STATUS.OPEN && report.openReportsOnListing > 1 && (
                    <Badge tone="danger">{report.openReportsOnListing} open reports</Badge>
                  )}
                  {report.status === REPORT_STATUS.ACTIONED && (
                    <Badge tone="danger" dot>
                      Listing hidden
                    </Badge>
                  )}
                  {report.status === REPORT_STATUS.DISMISSED && (
                    <Badge tone="neutral" dot>
                      Dismissed
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-sm font-medium text-text">
                  {REPORT_REASON_LABEL[report.reason] ?? report.reason}
                </p>
                {report.details && (
                  <p className="mt-1 text-sm whitespace-pre-line text-muted">“{report.details}”</p>
                )}
                <p className="mt-2 text-xs text-muted">
                  Reported by {report.reporter.fullName} ({report.reporter.email}) on{" "}
                  {when(report.createdAt)} · Seller: {report.listing.sellerFullName}
                  {report.resolvedAt &&
                    ` · Handled ${when(report.resolvedAt)}${report.resolvedBy ? ` by ${report.resolvedBy}` : ""}`}
                </p>
              </div>
              {report.status === REPORT_STATUS.OPEN && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleDismiss(report)}
                    loading={busyId === report.id}
                  >
                    Dismiss
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setHiding(report)}
                    disabled={busyId === report.id}
                  >
                    Hide listing
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {hiding && (
        <HideDialog
          report={hiding}
          onClose={() => setHiding(null)}
          onDone={(result) => {
            removeClosed(hiding.listing.id, hiding.id, true);
            toast(
              `Listing hidden. ${result.closed} report${result.closed === 1 ? "" : "s"} closed`,
            );
            setHiding(null);
          }}
        />
      )}
    </div>
  );
}
