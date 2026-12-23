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
import { localToday } from "../../utils/dates.js";
import { formatPrice } from "../../utils/formatPrice.js";
import PayDialog from "./PayDialog.jsx";

const canCancel = ({ status }) =>
  status === BOOKING_STATUS.REQUESTED || status === BOOKING_STATUS.CONFIRMED;
const mustPay = ({ status, paymentStatus }) =>
  status === BOOKING_STATUS.CONFIRMED && paymentStatus === PAYMENT_STATUS.UNPAID;
// Still open and not over yet. Everything else is in the other tab.
const isUpcoming = (booking) =>
  canCancel(booking) && (booking.checkOut ?? booking.date) >= localToday();

function BookingRow({ booking, onCancel, onPay }) {
  const { listing } = booking;
  const { what, when } = bookingWords(booking);
  const link = buildRoute(ROUTES.LISTING, { id: booking.listingId });

  return (
    <li className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-5 py-8 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-x-8 xl:grid-cols-[15rem_minmax(0,1fr)_auto]">
      <RowPhoto listing={listing} to={link} className="max-sm:aspect-4/5" />
      <div className="min-w-0">
        <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
          <Link to={link} className="underline-offset-4 hover:text-primary hover:underline">
            {listing.title}
          </Link>
        </h2>
        <p className="mt-1 text-muted">{listing.district}</p>
        <p className="mt-3 font-medium sm:mt-4 sm:text-lg">{when}</p>
        <p className="text-muted">
          {what}
          {typeof booking.totalPrice === "number" && `, ${formatPrice(booking.totalPrice)}`}
        </p>
        {booking.message && (
          <p className="mt-4 text-muted max-sm:hidden">Your message: “{booking.message}”</p>
        )}
      </div>
      {/* Phones: under the photo, over the whole width */}
      {booking.message && (
        <p className="col-span-full text-muted sm:hidden">Your message: “{booking.message}”</p>
      )}
      <div className="flex items-center justify-between gap-4 max-xl:flex-wrap max-sm:col-span-full max-xl:sm:col-start-2 xl:flex-col xl:items-end">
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
      text={`The seller will be told.${paid ? ` We send your ${formatPrice(booking.totalPrice)} back to you.` : ""}`}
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
        text="Viewings and stays you asked for. The seller confirms each one."
      />
      <LoadState
        of={bookings}
        errorTitle="Your bookings could not be loaded"
        waiting={
          <>
            {/* The line of the tabs */}
            <div className="flex h-12 items-center gap-8 border-b border-border">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
            <RowsSkeleton rows={2} picture />
          </>
        }
        empty={
          <EmptyState
            icon="calendar"
            title="You have no bookings yet"
            text="Book a viewing or a short stay on the page of any home."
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
              <div {...tabPanel("bookings", tab)}>
                {lists[tab].length > 0 ? (
                  <ul className="divide-y divide-border">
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
                    title="Nothing is coming up"
                    text="Book a viewing or a short stay on the page of any home."
                    action={<Button to={ROUTES.SEARCH}>Explore homes</Button>}
                  />
                ) : (
                  <EmptyState
                    icon="calendar"
                    title="No past bookings"
                    text="Bookings that are over, declined or cancelled show here."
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
            toast("Booking cancelled. The seller has been told.");
          }}
        />
      )}
      {paying && <PayDialog booking={paying} onClose={() => setPaying(null)} />}
    </main>
  );
}
