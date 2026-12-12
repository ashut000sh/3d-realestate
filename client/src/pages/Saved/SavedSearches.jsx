// "Saved searches" on the Saved page: open one, turn its new-home alerts on or off, delete it.
// Searches are saved with "Save search" on the Search page (SaveSearchButton.jsx).
import { useEffect, useState } from "react";
import { searchFiltersToQuery } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useToast } from "../../hooks/useToast.jsx";
import {
  deleteSavedSearch,
  getSavedSearches,
  updateSavedSearch,
} from "../../services/savedSearches.service.js";
import { describeSearch } from "../../utils/describeSearch.js";

export default function SavedSearches() {
  const toast = useToast();
  const [result, setResult] = useState({ items: null, error: "" });
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getSavedSearches()
      .then((items) => !cancelled && setResult({ items, error: "" }))
      .catch((err) => !cancelled && setResult({ items: [], error: err.message }));
    return () => {
      cancelled = true;
    };
  }, []);

  const replace = (updated) =>
    setResult((prev) => ({
      ...prev,
      items: prev.items.map((s) => (s.id === updated.id ? updated : s)),
    }));

  async function toggleAlerts(search) {
    setBusyId(search.id);
    try {
      replace(await updateSavedSearch(search.id, { alerts: !search.alerts }));
      toast(search.alerts ? "Alerts off for this search" : "We'll tell you about new homes");
    } catch (err) {
      toast(err.message, { tone: "error" });
    } finally {
      setBusyId(null);
    }
  }

  async function remove(search) {
    setBusyId(search.id);
    try {
      await deleteSavedSearch(search.id);
      setResult((prev) => ({ ...prev, items: prev.items.filter((s) => s.id !== search.id) }));
      toast("Saved search deleted");
    } catch (err) {
      toast(err.message, { tone: "error" });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4" aria-labelledby="saved-searches-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="saved-searches-title" className="display text-2xl text-ink">
          Saved searches
        </h2>
        {result.items?.length > 0 && (
          <p className="text-sm text-muted">
            {result.items.length} {result.items.length === 1 ? "search" : "searches"}
          </p>
        )}
      </div>

      {result.error ? (
        <p
          className="flex items-center gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"
          role="alert"
        >
          <Icon name="alert" className="h-4 w-4 shrink-0" /> Couldn't load your saved searches:{" "}
          {result.error}
        </p>
      ) : result.items === null ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
        </div>
      ) : result.items.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface px-5 py-4 ring-1 ring-border">
          <p className="text-sm text-muted">
            Looking for something specific? Choose filters on the Search page and tap{" "}
            <strong className="text-ink">Save search</strong>. We'll tell you when a new home
            matches.
          </p>
          <Button to={ROUTES.SEARCH} variant="secondary" size="sm">
            <Icon name="search" className="h-4 w-4" /> Search homes
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {result.items.map((search) => (
            <SavedSearchCard
              key={search.id}
              search={search}
              busy={busyId === search.id}
              onToggleAlerts={() => toggleAlerts(search)}
              onDelete={() => remove(search)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function SavedSearchCard({ search, busy, onToggleAlerts, onDelete }) {
  const { title, details } = describeSearch(search.filters);
  const link = `${ROUTES.SEARCH}?${searchFiltersToQuery(search.filters)}`;

  return (
    <li className="flex flex-col gap-4 rounded-2xl bg-surface p-5 ring-1 ring-border">
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink" title={search.name}>
          {search.name}
        </p>
        <p className="mt-1 text-sm text-muted">
          {[title, ...details].filter((part) => part !== search.name).join(" · ")}
        </p>
        <p className="mt-2 text-sm">
          <span className="font-semibold text-ink">{search.matches}</span>{" "}
          <span className="text-muted">{search.matches === 1 ? "home" : "homes"} now</span>
        </p>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Button to={link} size="sm">
          View homes <Icon name="arrowRight" className="h-4 w-4" />
        </Button>
        <button
          type="button"
          onClick={onToggleAlerts}
          disabled={busy}
          aria-pressed={search.alerts}
          title={
            search.alerts
              ? "You get a notification when a new home matches. Click to turn off."
              : "Click to get a notification when a new home matches."
          }
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold ring-1 transition disabled:opacity-50 ${
            search.alerts
              ? "bg-primary-soft/60 text-primary ring-primary/30"
              : "text-muted ring-border hover:bg-sand/60"
          }`}
        >
          <Icon name="bell" className="h-4 w-4" /> {search.alerts ? "Alerts on" : "Alerts off"}
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          aria-label={`Delete saved search ${search.name}`}
          className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-danger-soft hover:text-danger disabled:opacity-50"
        >
          <Icon name="trash" className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}
