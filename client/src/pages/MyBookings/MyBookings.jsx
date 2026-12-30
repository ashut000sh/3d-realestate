// Screen:    MyBookings
// URL:       ROUTES.MY_BOOKINGS  ("/bookings")
// Job:       The viewings and stays I booked: upcoming and past, with their status, and cancel.
//            Confirmed stays are paid here (Khalti or eSewa, see PayDialog). Logged-in users only.
import { useState } from "react";
import { Link } from "react-router-dom";
import { BOOKING_KIND, BOOKING_STATUS, PAYMENT_STATUS } from "@realestate/shared";
import BookingStatus from "../../components/BookingStatus.jsx";
import Button from "../../components/Button.jsx";
import { ConfirmDialog } from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import { RowsSkeleton, Skeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import RowPhoto from "../../components/RowPhoto.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getMyBookings, updateBookingStatus } from "../../services/bookings.service.js";
import { bookingWords } from "../../utils/bookingWords.js";
import { dayMonth, localToday } from "../../utils/dates.js";
import { formatPrice } from "../../utils/formatPrice.js";
import PayDialog from "./PayDialog.jsx";

const canCancel = ({ status }) =>
  status === BOOKING_STATUS.REQUESTED || status === BOOKING_STATUS.CONFIRMED;
const mustPay = ({ status, paymentStatus }) =>
  status === BOOKING_STATUS.CONFIRMED && paymentStatus === PAYMENT_STATUS.UNPAID;
// Still open and not over yet. Everything else is in the other tab.
const isUpcoming = (booking) =>
  canCancel(booking) && (booking.checkOut ?? booking.date) >= localToday();

// The first day, large, as on a calendar. The dates stand in words beside the photo.
function DayLeaf({ day }) {
  const [number, month] = dayMonth(day).split(" ");
  return (
    <span
      aria-hidden="true"
      className="absolute top-2.5 left-2.5 flex w-14 flex-col items-center rounded-photo bg-surface pt-1.5 pb-2 leading-none shadow-raise"
    >
      <span className="text-sm font-semibold text-brick">{month}</span>
      <span className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{number}</span>
    </span>
  );
}

function BookingRow({ booking, onCancel, onPay }) {
  const { listing } = booking;
  const { what, when } = bookingWords(booking);
  const link = buildRoute(ROUTES.LISTING, { id: booking.listingId });

  return (
    <li className="grid gap-x-6 gap-y-4 rounded-card bg-surface p-1.5 shadow-soft ring-1 ring-ink/5 transition-shadow hover:shadow-raise max-sm:pb-5 sm:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)_auto]">
      <div className="relative sm:row-span-2 xl:row-span-1">
        <RowPhoto
          listing={listing}
          to={link}
          className="h-full w-full max-sm:aspect-2/1 sm:aspect-auto"
        />
        <DayLeaf day={booking.date} />
      </div>
      <div className="min-w-0 max-sm:px-3.5 sm:pt-4 max-xl:pr-4 xl:py-5">
        <h2 className="text-xl font-semibold tracking-tight">
          <Link to={link} className="underline-offset-4 hover:text-primary hover:underline">
            {listing.title}
          </Link>
        </h2>
        <p className="mt-1 flex items-center gap-1.5 text-muted">
          <Icon name="pin" className="h-4 w-4" /> {listing.district}
        </p>
        <p className="mt-4 text-lg font-semibold">{when}</p>
        <p className="text-muted">
          {what}
          {typeof booking.totalPrice === "number" && `, ${formatPrice(booking.totalPrice)}`}
        </p>
        {booking.message && (
          <p className="mt-4 w-fit rounded-photo bg-background px-4 py-3">
            <span className="text-muted">Your message:</span> “{booking.message}”
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-4 max-xl:flex-wrap max-sm:px-3.5 max-xl:sm:col-start-2 max-xl:sm:pr-4 max-xl:sm:pb-4 xl:flex-col xl:items-end xl:py-5 xl:pr-5">
        <BookingStatus booking={booking} />
        {canCancel(booking) && (
          <div className="flex flex-wrap gap-2 xl:flex-col xl:items-end">
            {mustPay(booking) && (
              <Button size="sm" onClick={() => onPay(booking)}>
                Pay {formatPrice(booking.totalPrice)}
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => onCancel(booking)}>
              Cancel booking
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

function CancelDialog({ booking, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const paid = booking.paymentStatus === PAYMENT_STATUS.PAID;

  async function handleConfirm() {
    setBusy(true);
    setError("");
    try {
      onDone(await updateBookingStatus(booking.id, BOOKING_STATUS.CANCELLED));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      title={booking.kind === BOOKING_KIND.STAY ? "Cancel this stay?" : "Cancel this viewing?"}
      text={`The seller will be notified.${paid ? ` We send your ${formatPrice(booking.totalPrice)} back to you.` : ""}`}
      confirmLabel="Cancel booking"
      cancelLabel="Keep booking"
      danger
      busy={busy}
      error={error}
      onConfirm={handleConfirm}
      onClose={onClose}
    />
  );
}

export default function MyBookings() {
  usePageTitle("My bookings");
  const toast = useToast();
  const bookings = useLoad(() => getMyBookings());
  const [tab, setTab] = useState("upcoming");
  const [cancelling, setCancelling] = useState(null); // the booking in the dialog
  const [paying, setPaying] = useState(null);

  return (
    <main>
      <PageHeader
        title="My bookings"
        text="Your viewings and stays. The seller confirms each request."
      />
      <LoadState
        of={bookings}
        errorTitle="Your bookings could not be loaded"
        waiting={
          <>
            {/* The line of the tabs */}
            <Skeleton className="mb-6 h-13 w-80 max-w-full" />
            <RowsSkeleton rows={2} picture />
          </>
        }
        empty={
          <EmptyState
            icon="calendar"
            title="No bookings yet"
            text="You can book a viewing or a short stay on the page of any home."
            action={<Button to={ROUTES.SEARCH}>Explore homes</Button>}
          />
        }
      >
        {(items) => {
          const lists = {
            upcoming: items
              .filter(isUpcoming)
              .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id), // soonest first
            past: items.filter((booking) => !isUpcoming(booking)),
          };
          return (
            <>
              <Tabs
                id="bookings"
                label="Bookings"
                value={tab}
                onChange={setTab}
                items={[
                  { value: "upcoming", label: "Upcoming", count: lists.upcoming.length },
                  { value: "past", label: "Past and cancelled", count: lists.past.length },
                ]}
              />
              <div {...tabPanel("bookings", tab)} className="mt-6">
                {lists[tab].length > 0 ? (
                  <ul className="grid gap-4">
                    {lists[tab].map((booking) => (
                      <BookingRow
                        key={booking.id}
                        booking={booking}
                        onCancel={setCancelling}
                        onPay={setPaying}
                      />
                    ))}
                  </ul>
                ) : tab === "upcoming" ? (
                  <EmptyState
                    icon="calendar"
                    title="No upcoming bookings"
                    text="You can book a viewing or a short stay on the page of any home."
                    action={<Button to={ROUTES.SEARCH}>Explore homes</Button>}
                  />
                ) : (
                  <EmptyState
                    icon="calendar"
                    title="No past bookings"
                    text="Completed, declined and cancelled bookings appear here."
                  />
                )}
              </div>
            </>
          );
        }}
      </LoadState>
      {cancelling && (
        <CancelDialog
          booking={cancelling}
          onClose={() => setCancelling(null)}
          onDone={(updated) => {
            bookings.setData((items) =>
              items.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)),
            );
            setCancelling(null);
            toast("Booking cancelled. The seller has been notified.");
          }}
        />
      )}
      {paying && <PayDialog booking={paying} onClose={() => setPaying(null)} />}
    </main>
  );
}
