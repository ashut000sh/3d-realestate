// What other people and our team want from the seller: booking requests on their homes, with
// Confirm and Decline, and the scan visits they asked for. Owner: M3.
import { useState } from "react";
import { Link } from "react-router-dom";
import { BOOKING_STATUS } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import BookingStatus from "../../components/BookingStatus.jsx";
import BookingWhen from "../../components/BookingWhen.jsx";
import Button from "../../components/Button.jsx";
import { ConfirmDialog } from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import { RowsSkeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import Notice from "../../components/Notice.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Panel from "../../components/Panel.jsx";
import Table from "../../components/Table.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getMyBookings, updateBookingStatus } from "../../services/bookings.service.js";
import { getMyScanRequests } from "../../services/scans.service.js";
import { momentTime, prettyDay } from "../../utils/dates.js";
import { formatPrice } from "../../utils/formatPrice.js";
import { SCAN_STATUS_META } from "../../utils/statusLabels.js";

const { REQUESTED, CONFIRMED, DECLINED } = BOOKING_STATUS;

const homeColumn = (title) => ({
  label: "Home",
  main: true,
  cell: (row) => (
    <Link to={buildRoute(ROUTES.LISTING, { id: row.listingId })} className="link">
      {title(row)}
    </Link>
  ),
});

const SCAN_COLUMNS = [
  homeColumn((scan) => scan.listingTitle),
  {
    label: "Day you asked for",
    cell: (scan) => (scan.preferredDate ? prettyDay(scan.preferredDate) : "Any day"),
  },
  {
    label: "Visit",
    cell: (scan) =>
      scan.scheduledFor ? (
        momentTime(scan.scheduledFor)
      ) : (
        <span className="text-muted">Not booked yet</span>
      ),
  },
  {
    label: "Status",
    cell: ({ status }) => (
      <Badge tone={SCAN_STATUS_META[status].tone}>{SCAN_STATUS_META[status].label}</Badge>
    ),
  },
];

export default function Requests() {
  usePageTitle("Requests");
  const toast = useToast();
  const bookings = useLoad(() => getMyBookings("seller"));
  const scans = useLoad(getMyScanRequests);
  const [declining, setDeclining] = useState(null); // the booking in the dialog
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function answer(booking, status) {
    setBusyId(booking.id);
    setError("");
    try {
      const updated = await updateBookingStatus(booking.id, status);
      bookings.setData((items) => items.map((b) => (b.id === updated.id ? updated : b)));
      setDeclining(null);
      toast(
        `${status === CONFIRMED ? "Booking confirmed" : "Request declined"}. ${booking.userFullName} has been told.`,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const bookingColumns = [
    homeColumn((booking) => booking.listing.title),
    {
      label: "Guest",
      cell: (booking) => (
        <span>
          {booking.userFullName}
          {booking.message && <span className="block text-muted">“{booking.message}”</span>}
        </span>
      ),
    },
    {
      label: "When",
      cell: (booking) => <BookingWhen booking={booking} />,
    },
    {
      label: "Price",
      align: "right",
      cell: (booking) =>
        typeof booking.totalPrice === "number" ? formatPrice(booking.totalPrice) : "Free",
    },
    {
      label: "Status",
      cell: (booking) => (
        <div className="flex flex-col items-start gap-2 max-md:items-end">
          <BookingStatus booking={booking} forHost />
          {booking.status === REQUESTED && (
            <span className="flex gap-2">
              <Button
                size="sm"
                onClick={() => answer(booking, CONFIRMED)}
                loading={busyId === booking.id && !declining}
              >
                Confirm
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busyId === booking.id}
                onClick={() => {
                  setError("");
                  setDeclining(booking);
                }}
              >
                Decline
              </Button>
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <main>
      <PageHeader
        title="Requests"
        text="People who want to visit or stay in your homes, and the scan visits you asked for."
      />
      <div className="grid gap-12 lg:gap-16">
        <Panel title="Booking requests" flush>
          <LoadState
            of={bookings}
            plain
            errorTitle="The booking requests could not be loaded"
            waiting={<RowsSkeleton plain rows={3} />}
            empty={
              <EmptyState
                plain
                icon="calendar"
                title="No booking requests yet"
                text="When someone asks to see or to stay in one of your homes, you answer here."
              />
            }
          >
            {(items) => (
              <>
                {error && !declining && (
                  <Notice tone="danger" className="m-4 sm:mx-6">
                    {error}
                  </Notice>
                )}
                <Table
                  caption="Booking requests"
                  columns={bookingColumns}
                  // Those that wait for an answer come first
                  rows={items.toSorted(
                    (a, b) => (b.status === REQUESTED) - (a.status === REQUESTED),
                  )}
                />
              </>
            )}
          </LoadState>
        </Panel>
        <Panel title="Scan visits" flush>
          <LoadState
            of={scans}
            plain
            errorTitle="The scan visits could not be loaded"
            waiting={<RowsSkeleton plain rows={3} />}
            empty={
              <EmptyState
                plain
                icon="scan"
                title="No scan visits yet"
                text="Ask for one when you list a property, or in My listings."
                action={
                  <Button to={ROUTES.MY_LISTINGS} variant="secondary">
                    Open My listings
                  </Button>
                }
              />
            }
          >
            {(items) => <Table caption="Scan visits" columns={SCAN_COLUMNS} rows={items} />}
          </LoadState>
        </Panel>
      </div>
      {declining && (
        <ConfirmDialog
          title="Decline this request?"
          text={`${declining.userFullName} will be told. You cannot change your answer afterwards.`}
          confirmLabel="Decline"
          danger
          busy={busyId === declining.id}
          error={error}
          onConfirm={() => answer(declining, DECLINED)}
          onClose={() => setDeclining(null)}
        />
      )}
    </main>
  );
}
