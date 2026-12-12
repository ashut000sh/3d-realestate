// "Save search" on the Search page: keeps the current filters on the Saved page and,
// if alerts are on, tells the user (bell + email) when a new home matches.
// <SaveSearchButton filters={filters} />   filters: the Search page's URL filters ("" = not set)
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  SAVED_SEARCHES,
  hasSearchFilters,
  readSearchFilters,
  searchFiltersToQuery,
} from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Dialog from "../../components/Dialog.jsx";
import Icon from "../../components/Icon.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { useToast } from "../../hooks/useToast.jsx";
import { createSavedSearch, getSavedSearches } from "../../services/savedSearches.service.js";
import { describeSearch, suggestSearchName } from "../../utils/describeSearch.js";

export default function SaveSearchButton({ filters }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // The searches this user already saved, as query text (null = not loaded yet)
  const [savedKeys, setSavedKeys] = useState(null);
  const [open, setOpen] = useState(false);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    getSavedSearches()
      .then(
        (items) =>
          !cancelled && setSavedKeys(new Set(items.map((s) => searchFiltersToQuery(s.filters)))),
      )
      .catch(() => !cancelled && setSavedKeys(new Set()));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const { filters: clean, error } = readSearchFilters(filters);
  if (error || !hasSearchFilters(clean)) return null; // nothing to save yet

  const key = searchFiltersToQuery(clean);
  if (user && savedKeys?.has(key)) {
    return (
      <Button to={ROUTES.SAVED} variant="secondary" size="sm">
        <Icon name="check" className="h-4 w-4 text-success" /> Search saved
      </Button>
    );
  }

  function handleClick() {
    if (!user) {
      navigate(ROUTES.LOGIN, { state: { from: location.pathname + location.search } });
    } else {
      setOpen(true);
    }
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={handleClick} disabled={user && !savedKeys}>
        <Icon name="bell" className="h-4 w-4" /> Save search
      </Button>
      {open && (
        <SaveSearchDialog
          filters={clean}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setSavedKeys((prev) => new Set(prev).add(key));
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function SaveSearchDialog({ filters, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(() => suggestSearchName(filters));
  const [alerts, setAlerts] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { title, details } = describeSearch(filters);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim()) return setError("Give the search a name");
    setBusy(true);
    setError("");
    try {
      await createSavedSearch({ name: name.trim(), filters, alerts });
      toast(
        alerts
          ? "Search saved. We'll let you know when a new home matches."
          : "Search saved. Find it on your Saved page.",
      );
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Save this search" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="rounded-xl bg-sand/60 px-4 py-3 text-sm">
          <p className="font-semibold text-ink">{title}</p>
          {details.length > 0 && <p className="mt-1 text-muted">{details.join(" · ")}</p>}
        </div>

        <label className="block">
          <span className="text-sm font-semibold text-ink">Name</span>
          <input
            name="name"
            value={name}
            maxLength={SAVED_SEARCHES.NAME_MAX_LENGTH}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border px-4 py-3 text-sm hover:bg-sand/60">
          <input
            type="checkbox"
            name="alerts"
            checked={alerts}
            onChange={(e) => setAlerts(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
          />
          <span>
            <span className="font-semibold text-ink">Tell me about new homes</span>
            <span className="mt-0.5 block text-muted">
              A notification (and an email, if your email notifications are on) when a new home that
              matches goes live.
            </span>
          </span>
        </label>

        {error && (
          <p
            className="flex items-center gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"
            role="alert"
          >
            <Icon name="alert" className="h-4 w-4 shrink-0" /> {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            <Icon name="check" className="h-4 w-4" /> Save search
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
