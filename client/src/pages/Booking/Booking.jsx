// Screen:    Booking
// URL:       ROUTES.BOOKING  ("/listings/:id/book")
// Owner:     M3  (see docs/TEAM.md)
// Wireframe: 9 Book / Request Viewing
// Job:       Pick a date for a viewing or a short stay. Calls BOOKINGS.CREATE.
//
// Sale or rent listing -> a viewing on one date, in the morning, around midday or in the afternoon.
// Short stay listing   -> a stay from check-in to check-out.
import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  BOOKING_KIND,
  LISTING_STATUS,
  LISTING_TYPE,
  VIEWING_HOURS,
  VIEWING_TIME,
} from "@realestate/shared";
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

const TIMES = [
  { value: VIEWING_TIME.MORNING, label: "Morning", hours: "8 to 11 am" },
  { value: VIEWING_TIME.MIDDAY, label: "Midday", hours: "11 am to 2 pm" },
  { value: VIEWING_TIME.AFTERNOON, label: "Afternoon", hours: "2 to 5 pm" },
];
// Is this part of today over already?
const isOver = (time) => new Date().getHours() >= VIEWING_HOURS[time][1];

// Days and times are tiles to press
const TILE =
  "rounded-card border border-control bg-surface px-2 py-3 leading-none transition hover:border-text hover:shadow-soft aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-ink disabled:pointer-events-none disabled:opacity-45";

function FieldError({ children }) {
  return (
    <p role="alert" className="mt-2 flex items-start gap-2 text-sm text-danger">
      <Icon name="alert" className="mt-0.5 h-4 w-4" /> {children}
    </p>
  );
}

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
          You can still send your request. The seller will check the dates.
        </Notice>
      )}
      <StayCalendar
        blocked={availability.data?.blocked ?? []}
        checkIn={form.date || null}
        checkOut={form.checkOut || null}
        maxDate={maxDate}
        onChange={onChange}
      />
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

// The next days as tiles to press. Any other day: the field below them, which always has the choice.
function NextDays({ from, value, onChange }) {
  return (
    <div role="group" aria-labelledby="next-days">
      <p id="next-days" className="label">
        Day of the viewing
      </p>
      <div className="scroll-row -m-0.5 flex gap-2 overflow-x-auto p-0.5">
        {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((iso) => {
          const { weekday, day, month } = dayParts(iso);
          return (
            <button
              key={iso}
              type="button"
              aria-pressed={value === iso}
              aria-label={shortDate(iso, true)}
              onClick={() => onChange(iso)}
              className={`flex min-w-17 flex-1 flex-col items-center gap-1 ${TILE}`}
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

function TimeOfDay({ value, onChange, isToday, error }) {
  return (
    // focusFirstError() jumps here when the time is missing
    <div
      role="group"
      aria-labelledby="viewing-time"
      tabIndex={-1}
      aria-invalid={error ? true : undefined}
      className="outline-none"
    >
      <p id="viewing-time" className="label">
        Time of the viewing
      </p>
      <div className="grid grid-cols-3 gap-2">
        {TIMES.map((time) => (
          <button
            key={time.value}
            type="button"
            aria-pressed={value === time.value}
            disabled={isToday && isOver(time.value)}
            onClick={() => onChange(time.value)}
            className={`flex min-h-18 flex-col items-center justify-center gap-2 ${TILE}`}
          >
            <span className="text-lg font-semibold tracking-tight max-sm:text-base">
              {time.label}
            </span>
            <span className="text-sm">{time.hours}</span>
          </button>
        ))}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

function BookingForm({ listing, onBooked }) {
  const { user, ready, waiting } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ date: "", viewingTime: "", checkOut: "", message: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const isStay = listing.type === LISTING_TYPE.SHORT_STAY;
  const today = localToday();
  // In the evening nobody can visit a home today any more
  const firstDay = TIMES.every(({ value }) => isOver(value)) ? addDays(today, 1) : today;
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

  // Today some times may be over: a time that no longer fits is taken out again
  function chooseDay(date) {
    const over = date === today && form.viewingTime && isOver(form.viewingTime);
    setForm({ ...form, date, viewingTime: over ? "" : form.viewingTime });
    setErrors((e) => ({ ...e, date: undefined }));
  }

  function validate() {
    const found = {};
    if (!form.date) found.date = isStay ? "Choose your check-in date" : "Choose a day";
    else if (form.date < today) found.date = "This day has already passed";
    else if (isStay && !form.checkOut) found.date = "Choose your check-out date";
    else if (!isStay && form.date < firstDay) found.date = "Choose a day from tomorrow on";
    if (!isStay && !form.viewingTime) found.viewingTime = "Choose a time";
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
        ...(isStay ? { checkOut: form.checkOut } : { viewingTime: form.viewingTime }),
        message: form.message.trim() || null,
      });
      onBooked(booking);
    } catch (err) {
      if (err.status === 401) return goToLogin();
      if (err.status === 409 && isStay) {
        // Someone else got these nights first: show the fresh calendar and ask again
        setErrors({
          form: `${err.message}. The calendar has been updated. Please choose other dates.`,
        });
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
      {ready && !waiting && !user && (
        <Notice
          title="Log in to send your request"
          action={
            <Button size="sm" variant="secondary" {...loginLink}>
              Log in
            </Button>
          }
        >
          You will return to this page afterwards.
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
          <NextDays from={firstDay} value={form.date} onChange={chooseDay} />
          <Input
            label="Another day"
            name="date"
            type="date"
            min={firstDay}
            value={form.date}
            onChange={(e) => chooseDay(e.target.value)}
            error={errors.date}
            className="sm:max-w-64"
          />
          <TimeOfDay
            value={form.viewingTime}
            isToday={form.date === today}
            error={errors.viewingTime}
            onChange={(viewingTime) => {
              setForm({ ...form, viewingTime });
              setErrors((e) => ({ ...e, viewingTime: undefined }));
            }}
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
          isStay ? "Number of guests and your arrival time" : "Number of visitors, or a question"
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
            ? "No payment is due now. Once the seller confirms, you can pay with Khalti or eSewa."
            : "Viewings are free. The seller will confirm or decline your request."}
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
          text="The listing may have been removed, or the link may be incorrect."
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
          title="This home is not accepting bookings at the moment"
          text="The listing explains why. You can explore other homes in the meantime."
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
          text="The seller will respond to your request. We will notify you as soon as they reply."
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
            ? "Choose your dates. The seller will confirm them before you pay."
            : "Choose a day and time for your visit. The seller will confirm it."
        }
      />
      <div className="grid gap-4 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-6">
        <BookingForm listing={listing} onBooked={setBooking} />
        <HomeSummary listing={listing} />
      </div>
    </main>
  );
}
