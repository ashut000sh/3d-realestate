// Every booking on the site, for the admin dashboard (GET /api/admin/bookings). Owner: M1.
// A paid stay that was cancelled: the admin sends the money back in Khalti or eSewa, then marks it.
import { useState } from "react";
import { Link } from "react-router-dom";
import { BOOKING_STATUS, PAYMENT_STATUS } from "@realestate/shared";
import BookingStatus from "../../components/BookingStatus.jsx";
import BookingWhen from "../../components/BookingWhen.jsx";
import Button from "../../components/Button.jsx";
import { ConfirmDialog } from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import { RowsSkeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Table from "../../components/Table.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getAllBookings } from "../../services/admin.service.js";
import { markRefunded } from "../../services/payments.service.js";
import { formatPrice } from "../../utils/formatPrice.js";

const TABS = [
  { value: "all", label: "All" },
  { value: BOOKING_STATUS.REQUESTED, label: "Waiting" },
  { value: BOOKING_STATUS.CONFIRMED, label: "Confirmed" },
  { value: BOOKING_STATUS.DECLINED, label: "Declined" },
  { value: BOOKING_STATUS.CANCELLED, label: "Cancelled" },
];

function RefundDialog({ booking, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    setBusy(true);
    setError("");
    try {
      onDone(await markRefunded(booking.id));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      title="Mark as refunded?"
      text={`Only continue once you have returned ${formatPrice(booking.totalPrice)} to ${booking.userFullName} through Khalti or eSewa. ${booking.userFullName} will be notified that the refund is on its way.`}
      confirmLabel="Mark as refunded"
      busy={busy}
      error={error}
      onConfirm={handleConfirm}
      onClose={onClose}
    />
  );
}

export default function AllBookings({ tab, onTab }) {
  usePageTitle("All bookings");
  const toast = useToast();
  const status = TABS.some((item) => item.value === tab) ? tab : "all";
  const bookings = useLoad(() => getAllBookings(status === "all" ? undefined : status), status);
  const [refunding, setRefunding] = useState(null); // the booking in the dialog

  const columns = [
    {
      label: "Home",
      main: true,
      cell: (booking) => (
        <>
          <Link to={buildRoute(ROUTES.LISTING, { id: booking.listingId })} className="link">
            {booking.listing.title}
          </Link>
          <span className="block text-sm font-normal text-muted">{booking.listing.district}</span>
        </>
      ),
    },
    {
      label: "Guest",
      cell: (booking) => (
        <span>
          {booking.userFullName}
          <span className="block text-muted">Seller: {booking.sellerFullName}</span>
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
          <BookingStatus booking={booking} />
          {booking.paymentStatus === PAYMENT_STATUS.REFUND_DUE && (
            <Button size="sm" variant="secondary" onClick={() => setRefunding(booking)}>
              Mark as refunded
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="All bookings" text="All viewings and stays, newest first." />
      <Tabs id="bookings" label="Status" value={status} onChange={onTab} items={TABS} />
      <div {...tabPanel("bookings", status)} className="mt-5">
        <LoadState
          of={bookings}
          errorTitle="The bookings could not be loaded"
          waiting={<RowsSkeleton rows={6} />}
          empty={
            <EmptyState
              icon="calendar"
              title="No bookings in this group"
              text={
                status === "all"
                  ? "Viewings and stays will appear here once someone books."
                  : "There are no bookings with this status."
              }
            />
          }
        >
          {(items) => (
            <div className="card overflow-hidden p-0">
              <Table caption="Bookings" columns={columns} rows={items} />
            </div>
          )}
        </LoadState>
      </div>
      {refunding && (
        <RefundDialog
          booking={refunding}
          onClose={() => setRefunding(null)}
          onDone={(updated) => {
            bookings.setData((items) =>
              items.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)),
            );
            toast(`Marked as refunded. ${refunding.userFullName} has been notified.`);
            setRefunding(null);
          }}
        />
      )}
    </>
  );
}
