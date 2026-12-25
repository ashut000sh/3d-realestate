// Screen:    Booking
// URL:       ROUTES.BOOKING  ("/listings/:id/book")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 9 Book / Request Viewing
// Job:       Pick a date for a viewing or a short stay. Calls BOOKINGS.CREATE.
//
// Sale or rent listing -> a viewing on one date.
// Short stay listing   -> a stay from check-in to check-out.
import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { BOOKING_KIND, LISTING_STATUS, LISTING_TYPE } from "@realestate/shared";
import BookingFacts from "../../components/BookingFacts.jsx";
import Button from "../../components/Button.jsx";
import { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import Input, { Textarea } from "../../components/Input.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import Notice from "../../components/Notice.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import StayCalendar from "../../components/StayCalendar.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { createBooking, getAvailability } from "../../services/bookings.service.js";
import { getListing } from "../../services/listings.service.js";
import { bookLabel } from "../../utils/bookLabel.js";
import {
  addDays,
  addMonths,
  dayParts,
  localToday,
  nightsBetween,
  shortDate,
} from "../../utils/dates.js";
import { focusFirstError } from "../../utils/focusFirstError.js";
import { formatPrice } from "../../utils/formatPrice.js";
import HomeSummary from "./HomeSummary.jsx";

const MAX_MESSAGE_LENGTH = 1000;

// The calendar with the days that are taken. While it loads, a grey block in its place.
function StayDates({ availability, form, maxDate, onChange, error }) {
  if (availability.loading) {
    return (
      <div role="status">
        <span className="sr-only">Loading the calendar</span>
        <Skeleton className="h-96" />
      </div>
    );
  }
  return (
    // focusFirstError() jumps here when a date is missing
    <div
      role="group"
      aria-label="Your dates"
      tabIndex={-1}
      aria-invalid={error ? true : undefined}
      className="outline-none"
    >
      {availability.error && (
        <Notice tone="warning" title="The booked days could not be loaded" className="mb-4">
          You can still send your request. The seller checks the dates.
        </Notice>
      )}
      <StayCalendar
        blocked={availability.data?.blocked ?? []}
        checkIn={form.date || null}
        checkOut={form.checkOut || null}
        maxDate={maxDate}
        onChange={onChange}
      />
      {error && (
        <p role="alert" className="mt-2 flex items-start gap-2 text-sm text-danger">
          <Icon name="alert" className="mt-0.5 h-4 w-4" /> {error}
        </p>
      )}
    </div>
  );
}

// The next days as tiles to press. Any other day: the field below them, which always has the choice.
function NextDays({ today, value, onChange }) {
  return (
    <div role="group" aria-labelledby="next-days">
      <p id="next-days" className="label">
        Day of the viewing
      </p>
      <div className="scroll-row -m-0.5 flex gap-2 overflow-x-auto p-0.5">
        {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((iso) => {
          const { weekday, day, month } = dayParts(iso);
          return (
            <button
              key={iso}
              type="button"
              aria-pressed={value === iso}
              aria-label={shortDate(iso, true)}
              onClick={() => onChange(iso)}
              className="flex min-w-17 flex-1 flex-col items-center gap-1 rounded-card border border-control bg-surface px-2 py-3 leading-none transition hover:border-text hover:shadow-soft aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-ink"
            >
              <span className="text-sm">{weekday}</span>
              <span className="text-2xl font-semibold tracking-tight tabular-nums">{day}</span>
              <span className="text-sm">{month}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BookingForm({ listing, onBooked }) {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ date: "", checkOut: "", message: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const isStay = listing.type === LISTING_TYPE.SHORT_STAY;
  const today = localToday();
  const maxDate = addMonths(today, 12); // the most the API gives in one request
  const availability = useLoad(() =>
    isStay
      ? getAvailability(listing.id, { from: today, to: maxDate })
      : Promise.resolve({ blocked: [] }),
  );
  const nights = form.date && form.checkOut ? nightsBetween(form.date, form.checkOut) : 0;

  // After the login you come back to this page
  const loginLink = { to: ROUTES.LOGIN, state: { from: location.pathname } };
  const goToLogin = () => navigate(loginLink.to, { state: loginLink.state });

  function validate() {
    const found = {};
    if (!form.date) found.date = isStay ? "Choose your check-in date" : "Choose a day";
    else if (form.date < today) found.date = "This day has already passed";
    else if (isStay && !form.checkOut) found.date = "Choose your check-out date";
    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const element = event.currentTarget;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(element);
    if (!user) return goToLogin();

    setSubmitting(true);
    try {
      const booking = await createBooking({
        listingId: listing.id,
        kind: isStay ? BOOKING_KIND.STAY : BOOKING_KIND.VIEWING,
        date: form.date,
        ...(isStay ? { checkOut: form.checkOut } : {}),
        message: form.message.trim() || null,
      });
      onBooked(booking);
    } catch (err) {
      if (err.status === 401) return goToLogin();
      if (err.status === 409 && isStay) {
        // Someone else got these nights first: show the fresh calendar and ask again
        setErrors({ form: `${err.message}. The calendar is up to date now: choose other dates.` });
        setForm((f) => ({ ...f, date: "", checkOut: "" }));
        availability.reload();
      } else setErrors({ form: err.message });
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-8 rounded-hero bg-surface p-5 shadow-soft ring-1 ring-ink/5 sm:p-8"
    >
      {ready && !user && (
        <Notice
          title="Log in to send your request"
          action={
            <Button size="sm" variant="secondary" {...loginLink}>
              Log in
            </Button>
          }
        >
          You come back to this page afterwards.
        </Notice>
      )}

      {isStay ? (
        <StayDates
          availability={availability}
          form={form}
          maxDate={maxDate}
          error={errors.date}
          onChange={({ checkIn, checkOut }) => {
            setForm((f) => ({ ...f, date: checkIn ?? "", checkOut: checkOut ?? "" }));
            setErrors((e) => ({ ...e, date: undefined }));
          }}
        />
      ) : (
        <div className="space-y-5">
          <NextDays
            today={today}
            value={form.date}
            onChange={(date) => {
              setForm({ ...form, date });
              setErrors((e) => ({ ...e, date: undefined }));
            }}
          />
          <Input
            label="Another day"
            name="date"
            type="date"
            min={today}
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            error={errors.date}
            className="sm:max-w-64"
          />
        </div>
      )}

      <Textarea
        label="Message to the seller"
        optional
        name="message"
        rows={4}
        maxLength={MAX_MESSAGE_LENGTH}
        placeholder={
          isStay ? "How many guests, and when you arrive" : "The time of day that suits you best"
        }
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        hint={
          form.message
            ? `${form.message.length} of ${MAX_MESSAGE_LENGTH} characters`
            : `Up to ${MAX_MESSAGE_LENGTH} characters`
        }
      />

      {nights > 0 && (
        <div className="flex animate-rise flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-card bg-void p-5 text-white sm:px-6">
          <p>
            <span className="font-semibold">
              Total for {nights} {nights === 1 ? "night" : "nights"}
            </span>
            <span className="block text-sm text-white/75">
              {formatPrice(listing.price, listing.type)}
            </span>
          </p>
          <p className="text-3xl font-semibold tracking-tight text-brass tabular-nums">
            {formatPrice(Number(listing.price) * nights)}
          </p>
        </div>
      )}

      {errors.form && <Notice tone="danger">{errors.form}</Notice>}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button
          type="submit"
          variant="sun"
          size="lg"
          loading={submitting}
          className="max-sm:w-full"
        >
          Send request
        </Button>
        <p className="min-w-0 flex-1 basis-64 text-sm text-muted">
          {isStay
            ? "You pay nothing now. Once the seller confirms, you pay with Khalti or eSewa."
            : "A viewing is free. The seller confirms or declines your request."}
        </p>
      </div>
    </form>
  );
}

export default function Booking() {
  const { id } = useParams();
  const [attempt, setAttempt] = useState(0); // "Try again" adds one
  // The status is needed too (404 or something else), so an error is kept as data here
  const { data } = useLoad(
    () =>
      getListing(id).then(
        (listing) => ({ listing }),
        (error) => ({ error }),
      ),
    `${id}-${attempt}`,
  );
  const [booking, setBooking] = useState(null); // set after a successful request
  const listing = data?.listing;
  usePageTitle(listing ? `${bookLabel(listing)}: ${listing.title}` : "Booking");

  if (!data) {
    return (
      <main className="page">
        <Skeleton className="h-10 w-64" />
        <div className="mt-8 grid gap-4 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-6">
          <Skeleton className="h-120 rounded-hero" />
          <Skeleton className="h-28 rounded-card max-lg:order-first lg:h-96 lg:rounded-hero" />
        </div>
      </main>
    );
  }
  if (data.error?.status === 404) {
    return (
      <main className="page">
        <ResultCard
          icon="home"
          title="This home was not found"
          text="The listing may have been removed, or the link may be wrong."
          actions={<Button to={ROUTES.SEARCH}>Explore other homes</Button>}
        />
      </main>
    );
  }
  if (data.error) {
    return (
      <main className="page">
        <ErrorState
          title="This home could not be loaded"
          text={data.error.message}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </main>
    );
  }

  const listingUrl = buildRoute(ROUTES.LISTING, { id: listing.id });
  // Paused, sold, or not confirmed for a long time: the listing page says which
  if (listing.status !== LISTING_STATUS.LIVE) {
    return (
      <main className="page">
        <ResultCard
          icon="calendar"
          title="This home takes no bookings at the moment"
          text="Its listing says why. You can look at other homes in the meantime."
          actions={
            <>
              <Button to={ROUTES.SEARCH}>Explore other homes</Button>
              <Button to={listingUrl} variant="secondary">
                Back to the listing
              </Button>
            </>
          }
        />
      </main>
    );
  }
  if (booking) {
    return (
      <main className="page">
        <ResultCard
          icon="check"
          tone="success"
          title="Request sent"
          text="The seller answers next. We tell you as soon as there is an answer."
          actions={
            <>
              <Button to={ROUTES.MY_BOOKINGS}>Go to My bookings</Button>
              <Button to={listingUrl} variant="secondary">
                Back to the listing
              </Button>
            </>
          }
        >
          <BookingFacts booking={booking} />
        </ResultCard>
      </main>
    );
  }

  return (
    <main className="page">
      <PageHeader
        back={{ to: listingUrl, label: "Back to the listing" }}
        title={bookLabel(listing)}
        text={
          listing.type === LISTING_TYPE.SHORT_STAY
            ? "Choose your dates. The seller confirms them before you pay."
            : "Choose a day to visit. The seller confirms it."
        }
      />
      <div className="grid gap-4 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-6">
        <BookingForm listing={listing} onBooked={setBooking} />
        <HomeSummary listing={listing} />
      </div>
    </main>
  );
}
