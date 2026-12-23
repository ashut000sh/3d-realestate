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
import { RowsSkeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Photo from "../../components/Photo.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getMyBookings, updateBookingStatus } from "../../services/bookings.service.js";
import { bookingWords } from "../../utils/bookingWords.js";
import { localToday } from "../../utils/dates.js";
import { formatPrice } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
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
  const cover = mediaUrl(listing.coverImageUrl);

  return (
    <li className="card flex flex-col gap-4 sm:flex-row sm:gap-6">
      <div className="aspect-3/2 shrink-0 self-start overflow-hidden rounded-md bg-subtle max-sm:w-full sm:w-52">
        {cover ? (
          <Photo src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center text-muted">
            <Icon name="image" className="h-6 w-6" />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <h2 className="text-lg font-semibold">
            <Link
              to={buildRoute(ROUTES.LISTING, { id: booking.listingId })}
              className="underline-offset-4 hover:text-primary hover:underline"
            >
              {listing.title}
            </Link>
          </h2>
          <BookingStatus booking={booking} />
        </div>
        <p className="mt-1 text-muted">{listing.district}</p>
        <p className="mt-3 font-medium">{when}</p>
        <p className="text-muted">
          {what}
          {typeof booking.totalPrice === "number" && `, ${formatPrice(booking.totalPrice)}`}
        </p>
        {booking.message && <p className="mt-3 text-muted">Your message: “{booking.message}”</p>}
        {canCancel(booking) && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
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
          <div className="grid gap-4">
            <RowsSkeleton rows={1} picture />
            <RowsSkeleton rows={1} picture />
          </div>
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
