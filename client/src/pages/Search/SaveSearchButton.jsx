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
import { Checkbox } from "../../components/Choice.jsx";
import Dialog, { DialogActions } from "../../components/Dialog.jsx";
import Icon from "../../components/Icon.jsx";
import Input from "../../components/Input.jsx";
import Notice from "../../components/Notice.jsx";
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
        <Icon name="check" className="h-5 w-5 text-success" /> Search saved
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
        <Icon name="bell" /> Save search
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
  const [errors, setErrors] = useState({}); // { name, form }
  const [busy, setBusy] = useState(false);
  const { title, details } = describeSearch(filters);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim()) return setErrors({ name: "Enter a name for this search" });
    setBusy(true);
    setErrors({});
    try {
      await createSavedSearch({ name: name.trim(), filters, alerts });
      toast(
        alerts
          ? "Search saved. We will notify you when a new home matches."
          : "Search saved. You can find it under Saved homes.",
      );
      onSaved();
    } catch (err) {
      setErrors({ form: err.message });
      setBusy(false);
    }
  }

  return (
    <Dialog title="Save this search" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="rounded-md bg-background p-4">
          <p className="font-medium">{title}</p>
          {details.length > 0 && <p className="mt-1 text-muted">{details.join(", ")}</p>}
        </div>
        <Input
          label="Name of the search"
          name="name"
          value={name}
          maxLength={SAVED_SEARCHES.NAME_MAX_LENGTH}
          onChange={(e) => {
            setName(e.target.value);
            setErrors({});
          }}
          error={errors.name}
        />
        <Checkbox
          name="alerts"
          label="Notify me about new homes"
          hint="A notification when a new home matches, and an email if your email notifications are on."
          checked={alerts}
          onChange={(e) => setAlerts(e.target.checked)}
        />
        {errors.form && <Notice tone="danger">{errors.form}</Notice>}
        <DialogActions>
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Save search
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
