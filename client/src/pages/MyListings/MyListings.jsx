// Screen:    MyListings
// URL:       ROUTES.MY_LISTINGS  ("/sell/listings")
// Job:       A seller's own listings in every status: edit details, add photos, request a 3D scan,
//            and see how each one is doing. Sellers only (App.jsx).
import { useState } from "react";
import { LISTING_STATUS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import { RowsSkeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import ScanVisitForm from "../../components/ScanVisitForm.jsx";
import Stats from "../../components/Stats.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getMyListings } from "../../services/listings.service.js";
import { getMyListingStats } from "../../services/stats.service.js";
import EditListingDialog from "./EditListingDialog.jsx";
import ListingRow from "./ListingRow.jsx";
import StatsDialog from "./StatsDialog.jsx";

const TABS = [
  { value: "all", label: "All" },
  { value: LISTING_STATUS.LIVE, label: "Live" },
  { value: LISTING_STATUS.AWAITING_SCAN, label: "Waiting for scan" },
  { value: LISTING_STATUS.DRAFT, label: "Drafts" },
];

const withStatus = (items, status) =>
  status === "all" ? items : items.filter((item) => item.status === status);
const sum = (items, key) => items.reduce((total, item) => total + item[key], 0);

export default function MyListings() {
  usePageTitle("My listings");
  const toast = useToast();
  const listings = useLoad(getMyListings);
  // The numbers load on their own, so that a slow count never holds up the listings
  const stats = useLoad(getMyListingStats);
  const [tab, setTab] = useState("all");
  const [dialog, setDialog] = useState(null); // { name: "edit" | "scan" | "stats", listing }

  const statsOf = (id) => stats.data?.items.find((item) => item.listingId === id) ?? null;
  const close = () => setDialog(null);

  function handleSaved(message) {
    close();
    toast(message);
    listings.reload();
  }

  return (
    <main>
      <PageHeader
        title="My listings"
        text="Edit details, add photos and ask our team for a 3D scan."
        actions={
          listings.data?.length > 0 && (
            <Button to={ROUTES.SCAN_REQUEST}>
              <Icon name="plus" className="h-5 w-5" /> List another property
            </Button>
          )
        }
      />
      <LoadState
        of={listings}
        errorTitle="Your listings could not be loaded"
        waiting={
          <div className="grid gap-6">
            <RowsSkeleton rows={1} />
            <RowsSkeleton rows={1} picture />
            <RowsSkeleton rows={1} picture />
          </div>
        }
        empty={
          <EmptyState
            icon="home"
            title="You have no listings yet"
            text="Add your first property. Our team then visits, scans it and makes a 3D tour."
            action={<Button to={ROUTES.SCAN_REQUEST}>List your property</Button>}
          />
        }
      >
        {(items) => {
          const shown = withStatus(items, tab);
          return (
            <>
              <Stats
                items={[
                  { label: "Listings", value: items.length },
                  { label: "Live", value: withStatus(items, LISTING_STATUS.LIVE).length },
                  { label: "Times saved", value: sum(items, "saves") },
                  { label: "Bookings to answer", value: sum(items, "pendingBookings") },
                ]}
              />
              <Tabs
                id="listings"
                label="Status"
                value={tab}
                onChange={setTab}
                items={TABS.map((t) => ({ ...t, count: withStatus(items, t.value).length }))}
                className="mt-6"
              />
              <div {...tabPanel("listings", tab)} className="mt-6">
                {shown.length === 0 ? (
                  <EmptyState icon="home" title="No listing has this status now" />
                ) : (
                  <ul className="grid gap-4">
                    {shown.map((item) => (
                      <ListingRow
                        key={item.id}
                        item={item}
                        stats={statsOf(item.id)}
                        statsFailed={!stats.loading && !statsOf(item.id)}
                        windowDays={stats.data?.windowDays ?? 30}
                        onEdit={(listing) => setDialog({ name: "edit", listing })}
                        onScan={(listing) => setDialog({ name: "scan", listing })}
                        onStats={(listing) => setDialog({ name: "stats", listing })}
                        onPhotosAdded={(count) =>
                          handleSaved(count === 1 ? "1 photo added." : `${count} photos added.`)
                        }
                      />
                    ))}
                  </ul>
                )}
              </div>
            </>
          );
        }}
      </LoadState>

      {dialog?.name === "edit" && (
        <EditListingDialog
          listing={dialog.listing}
          onClose={close}
          onSaved={() => handleSaved("Changes saved.")}
        />
      )}
      {dialog?.name === "scan" && (
        <Dialog title="Request a 3D scan" onClose={close}>
          <ScanVisitForm
            listing={dialog.listing}
            cancelLabel="Go back"
            onCancel={close}
            onRequested={() => handleSaved("Scan requested. Our team will call you.")}
          />
        </Dialog>
      )}
      {dialog?.name === "stats" && (
        <StatsDialog
          stats={statsOf(dialog.listing.id)}
          days={stats.data.days}
          windowDays={stats.data.windowDays}
          onClose={close}
        />
      )}
    </main>
  );
}
