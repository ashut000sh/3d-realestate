// "Saved searches" on the Saved page: open one, turn its alerts for new homes on or off, delete it.
// Searches are saved with "Save search" on the Search page (SaveSearchButton.jsx).
import { useState } from "react";
import { Link } from "react-router-dom";
import { searchFiltersToQuery } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import { Switch } from "../../components/Choice.jsx";
import { ConfirmDialog } from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import { RowsSkeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import Panel from "../../components/Panel.jsx";
import Table from "../../components/Table.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { useToast } from "../../hooks/useToast.jsx";
import {
  deleteSavedSearch,
  getSavedSearches,
  updateSavedSearch,
} from "../../services/savedSearches.service.js";
import { describeSearch } from "../../utils/describeSearch.js";

function DeleteDialog({ search, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    setBusy(true);
    setError("");
    try {
      await deleteSavedSearch(search.id);
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      title="Delete this saved search?"
      text={`“${search.name}” goes away, and you get no more alerts for it.`}
      confirmLabel="Delete"
      danger
      busy={busy}
      error={error}
      onConfirm={handleConfirm}
      onClose={onClose}
    />
  );
}

export default function SavedSearches() {
  const toast = useToast();
  const searches = useLoad(getSavedSearches);
  const [busyId, setBusyId] = useState(null);
  const [deleting, setDeleting] = useState(null); // the search in the dialog

  async function toggleAlerts(search) {
    setBusyId(search.id);
    try {
      const updated = await updateSavedSearch(search.id, { alerts: !search.alerts });
      searches.setData((items) => items.map((s) => (s.id === updated.id ? updated : s)));
      toast(updated.alerts ? "We will tell you about new homes." : "Alerts are off.");
    } catch (err) {
      toast(err.message, { tone: "error" });
    } finally {
      setBusyId(null);
    }
  }

  const columns = [
    {
      label: "Search",
      main: true,
      cell: (search) => {
        const { title, details } = describeSearch(search.filters);
        const words = [title, ...details].filter((part) => part !== search.name).join(", ");
        return (
          <>
            <Link
              to={`${ROUTES.SEARCH}?${searchFiltersToQuery(search.filters)}`}
              className="link break-words"
            >
              {search.name}
            </Link>
            <span className="block text-sm font-normal text-muted">{words}</span>
          </>
        );
      },
    },
    { label: "Homes now", align: "right", cell: (search) => search.matches },
    {
      label: "Alerts for new homes",
      cell: (search) => (
        <Switch
          hideLabel
          label={`Alerts for ${search.name}`}
          checked={search.alerts}
          onChange={() => toggleAlerts(search)}
          disabled={busyId === search.id}
        />
      ),
    },
    {
      label: "Delete",
      hideLabel: true,
      cell: (search) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setDeleting(search)}
          aria-label={`Delete the search ${search.name}`}
          className="max-md:ml-auto"
        >
          Delete
        </Button>
      ),
    },
  ];

  return (
    <Panel title="Saved searches" flush className="mt-8">
      <LoadState
        of={searches}
        plain
        errorTitle="Your saved searches could not be loaded"
        waiting={<RowsSkeleton plain rows={2} />}
        empty={
          <EmptyState
            plain
            icon="search"
            title="You have not saved a search yet"
            text="Choose filters in Explore and press “Save search”. We can tell you when a new home matches."
          />
        }
      >
        {(items) => <Table caption="Saved searches" columns={columns} rows={items} />}
      </LoadState>
      {deleting && (
        <DeleteDialog
          search={deleting}
          onClose={() => setDeleting(null)}
          onDone={() => {
            searches.setData((items) => items.filter((s) => s.id !== deleting.id));
            setDeleting(null);
            toast("Saved search deleted.");
          }}
        />
      )}
    </Panel>
  );
}
