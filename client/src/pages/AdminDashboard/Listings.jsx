// Every listing with its seller and the day it was last confirmed as available, for the admin
// dashboard (GET /api/admin/listings). First tab: homes whose seller was asked and did not answer.
import { Link } from "react-router-dom";
import { ADMIN_LISTING_FILTER } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import { RowsSkeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Table from "../../components/Table.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { getAllListings } from "../../services/admin.service.js";
import { dayAgo, momentDay } from "../../utils/dates.js";
import { listingStatus } from "../../utils/statusLabels.js";

const TABS = [
  { value: ADMIN_LISTING_FILTER.UNCONFIRMED, label: "Not confirmed" },
  { value: ADMIN_LISTING_FILTER.OFF_MARKET, label: "Paused or closed" },
  { value: ADMIN_LISTING_FILTER.ALL, label: "All" },
];

const EMPTY = {
  [ADMIN_LISTING_FILTER.UNCONFIRMED]: {
    title: "All homes are confirmed",
    text: "Homes appear here when the seller has not confirmed them for 25 days.",
  },
  [ADMIN_LISTING_FILTER.OFF_MARKET]: {
    title: "No home is paused, sold or rented",
    text: "Homes that the seller has removed from search appear here.",
  },
  [ADMIN_LISTING_FILTER.ALL]: { title: "There are no listings yet" },
};

const COLUMNS = [
  {
    label: "Home",
    main: true,
    cell: (listing) => (
      <>
        <Link to={buildRoute(ROUTES.LISTING, { id: listing.id })} className="link">
          {listing.title}
        </Link>
        <span className="block text-sm font-normal text-muted">{listing.district}</span>
      </>
    ),
  },
  {
    label: "Seller",
    cell: (listing) => (
      <span className="min-w-0">
        {listing.sellerFullName}
        <span className="block break-words text-muted">
          {listing.sellerPhone ?? listing.sellerEmail}
        </span>
      </span>
    ),
  },
  {
    label: "Status",
    cell: (listing) => {
      const { label, tone } = listingStatus(listing);
      return <Badge tone={tone}>{label}</Badge>;
    },
  },
  {
    label: "Last confirmed",
    cell: (listing) =>
      listing.isSample ? (
        <span className="text-muted">Not asked</span>
      ) : listing.lastConfirmedAt ? (
        <span className="first-letter:uppercase">
          {dayAgo(listing.lastConfirmedAt)}
          <span className="block text-muted">
            {listing.lastReminderAt
              ? `Last reminder ${momentDay(listing.lastReminderAt)}`
              : momentDay(listing.lastConfirmedAt)}
          </span>
        </span>
      ) : (
        <span className="text-muted">Not published yet</span>
      ),
  },
];

export default function Listings({ tab, onTab }) {
  usePageTitle("Listings");
  const filter = TABS.some((item) => item.value === tab) ? tab : TABS[0].value;
  const listings = useLoad(() => getAllListings(filter), filter);

  return (
    <>
      <PageHeader
        title="Listings"
        text="Sellers confirm each home about once a month. Homes that are not confirmed for 35 days are removed from search automatically."
      />
      <Tabs id="all-listings" label="Listings" value={filter} onChange={onTab} items={TABS} />
      <div {...tabPanel("all-listings", filter)} className="mt-5">
        <LoadState
          of={listings}
          errorTitle="The listings could not be loaded"
          waiting={<RowsSkeleton rows={6} />}
          empty={<EmptyState icon="home" {...EMPTY[filter]} />}
        >
          {(items) => (
            <div className="card overflow-hidden p-0">
              <Table caption="Listings" columns={COLUMNS} rows={items} />
            </div>
          )}
        </LoadState>
      </div>
    </>
  );
}
