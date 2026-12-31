// One of the seller's listings: what it is, its numbers of the last 30 days, what can be done.
// stats: ListingStats, or null while they load (statsFailed: they will not come).
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AVAILABILITY_ANSWER,
  LISTING_STATUS,
  MARKET_STATUSES,
  SCAN_STATUS,
  formatAreaShort,
} from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import Notice from "../../components/Notice.jsx";
import RowPhoto from "../../components/RowPhoto.jsx";
import { ROUTES, buildRoute, withView } from "../../constants/routes.js";
import { getListing, uploadListingImages } from "../../services/listings.service.js";
import { answerAvailability } from "../../services/still-available.service.js";
import { dayAgo } from "../../utils/dates.js";
import { LISTING_TYPE_LABEL, formatPrice } from "../../utils/formatPrice.js";
import { MAX_PHOTOS, PHOTO_TYPES, photoProblem } from "../../utils/photoFiles.js";
import { listingStatus } from "../../utils/statusLabels.js";
import AvailabilityNotice from "./AvailabilityNotice.jsx";
import { totalBookings } from "./totalBookings.js";

// While one of these runs, the seller can't ask for another scan
const OPEN_SCAN = [SCAN_STATUS.PENDING, SCAN_STATUS.SCHEDULED, SCAN_STATUS.SCANNED];
const SCAN_TEXT = {
  [SCAN_STATUS.PENDING]: "Scan requested, our team will call you",
  [SCAN_STATUS.SCHEDULED]: "Scan visit booked",
  [SCAN_STATUS.SCANNED]: "Scanned, the 3D tour is being created",
  [SCAN_STATUS.CANCELLED]: "The last scan request was cancelled",
};

// What can be done with a listing, each with its picture. On phones two in a row.
const ACTION = {
  size: "sm",
  variant: "quiet",
  className: "bg-background px-3.5 text-text! max-sm:last:odd:col-span-2",
};

function Fact({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} className="h-4 w-4 text-muted" />
      {children}
    </li>
  );
}

// On wide screens a block beside the home, else four columns below it
function Numbers({ stats, failed, windowDays }) {
  if (failed) {
    return (
      <p className="text-sm text-muted">The statistics of this listing could not be loaded.</p>
    );
  }
  const numbers = stats?.last30Days;
  const items = [
    ["Page views", numbers?.pageViews],
    ["Tours", numbers?.tourOpens],
    ["Saved", numbers?.saves],
    ["Bookings", numbers && totalBookings(numbers)],
  ];
  return (
    <div>
      <p className="text-sm font-medium">Last {windowDays} days</p>
      <dl className="mt-2 grid grid-cols-4 gap-x-3 gap-y-4 xl:mt-4 xl:grid-cols-2">
        {items.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-xs text-muted sm:text-sm">{label}</dt>
            <dd className="text-xl font-semibold tracking-tight tabular-nums xl:text-2xl">
              {value ?? <Skeleton className="my-1 h-5 w-8" />}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function ListingRow({
  item,
  stats,
  statsFailed,
  windowDays,
  onEdit,
  onScan,
  onStats,
  onAvailability,
  onAnswered,
  onPhotosAdded,
}) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(""); // "edit" | "photos" | an AVAILABILITY_ANSWER
  const [error, setError] = useState("");
  const link = buildRoute(ROUTES.LISTING, { id: item.id });
  const status = listingStatus(item);
  const onMarket = MARKET_STATUSES.includes(item.status);
  const takenOff = [LISTING_STATUS.PAUSED, LISTING_STATUS.CLOSED].includes(item.status);
  const canRequestScan = !item.hasTour && !OPEN_SCAN.includes(item.scanStatus);

  async function run(what, action) {
    setBusy(what);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  // The form needs the address and description too, which this list doesn't have
  const handleEdit = () => run("edit", async () => onEdit(await getListing(item.id)));

  const handleAnswer = (answer) =>
    run(answer, async () => {
      await answerAvailability(item.id, answer);
      onAnswered(item, answer);
    });

  function handlePhotos(event) {
    const files = [...event.target.files];
    event.target.value = ""; // so that the same files can be chosen again
    if (files.length === 0) return;
    const problem = photoProblem(files, MAX_PHOTOS - item.imagesCount);
    if (problem) return setError(problem);
    run("photos", async () => {
      await uploadListingImages(item.id, files);
      onPhotosAdded(files.length);
    });
  }

  return (
    <li className="rounded-card bg-surface p-1.5 shadow-soft ring-1 ring-ink/5 transition-shadow hover:shadow-raise">
      <div className="grid sm:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_13rem]">
        <RowPhoto
          listing={item}
          to={link}
          className="h-full min-h-48 w-full max-sm:aspect-2/1 max-sm:min-h-0 sm:aspect-auto"
        />
        <div className="flex min-w-0 flex-col p-3 pt-4 sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-x-4 gap-y-2">
            <h2 className="text-lg font-semibold tracking-tight text-pretty sm:text-xl">
              <Link to={link} className="underline-offset-4 hover:text-primary hover:underline">
                {item.title}
              </Link>
            </h2>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <p className="mt-1 text-muted">
            {LISTING_TYPE_LABEL[item.type]} in {item.district}
          </p>
          <p className="mt-2 text-xl font-semibold tracking-tight tabular-nums">
            {formatPrice(item.price, item.type)}
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <Fact icon="area">{formatAreaShort(item.areaSqft, item.district)}</Fact>
            <Fact icon="image">
              {item.imagesCount} {item.imagesCount === 1 ? "photo" : "photos"}
            </Fact>
            {item.hasTour ? (
              <Fact icon="cube">3D tour</Fact>
            ) : (
              item.scanStatus && <Fact icon="scan">{SCAN_TEXT[item.scanStatus]}</Fact>
            )}
            {item.status === LISTING_STATUS.LIVE && item.lastConfirmedAt && (
              <Fact icon="check">Confirmed {dayAgo(item.lastConfirmedAt)}</Fact>
            )}
          </ul>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
            {canRequestScan && (
              <Button size="sm" onClick={() => onScan(item)}>
                Request a 3D scan
              </Button>
            )}
            {takenOff && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => handleAnswer(AVAILABILITY_ANSWER.AVAILABLE)}
                loading={busy === AVAILABILITY_ANSWER.AVAILABLE}
              >
                Show in search again
              </Button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept={PHOTO_TYPES}
              multiple
              hidden
              aria-label={`Photos of ${item.title}`}
              onChange={handlePhotos}
            />
            <div className="flex flex-wrap gap-2 max-sm:grid max-sm:w-full max-sm:grid-cols-2">
              <Button {...ACTION} onClick={handleEdit} loading={busy === "edit"}>
                <Icon name="pencil" className="h-4 w-4 text-primary" /> Edit details
              </Button>
              <Button
                {...ACTION}
                onClick={() => fileRef.current.click()}
                loading={busy === "photos"}
                disabled={item.imagesCount >= MAX_PHOTOS}
                title={
                  item.imagesCount >= MAX_PHOTOS
                    ? `This listing has ${MAX_PHOTOS} photos`
                    : undefined
                }
              >
                <Icon name="camera" className="h-4 w-4 text-primary" />
                {busy === "photos" ? "Adding photos" : "Add photos"}
              </Button>
              <Button {...ACTION} onClick={() => onStats(item)} disabled={!stats}>
                <Icon name="chart" className="h-4 w-4 text-primary" /> Statistics
              </Button>
              {onMarket && (
                <Button {...ACTION} onClick={() => onAvailability(item)}>
                  <Icon name="clock" className="h-4 w-4 text-primary" /> Availability
                </Button>
              )}
            </div>
          </div>
        </div>
        <div className="rounded-photo bg-background p-4 max-xl:col-span-full max-xl:mt-1.5 xl:p-5">
          <Numbers stats={stats} failed={statsFailed} windowDays={windowDays} />
        </div>
      </div>

      <AvailabilityNotice item={item} busy={busy} onAnswer={handleAnswer} className="mt-1.5" />
      {item.pendingBookings > 0 && (
        <Notice
          tone="warning"
          className="mt-1.5"
          action={
            <Button
              size="sm"
              variant="secondary"
              to={withView(ROUTES.SCAN_REQUEST, "requests")}
              aria-label={`Answer the booking requests for ${item.title}`}
            >
              Answer
            </Button>
          }
        >
          {item.pendingBookings === 1
            ? "1 booking request is waiting for your response."
            : `${item.pendingBookings} booking requests are waiting for your response.`}
        </Notice>
      )}
      {error && (
        <Notice tone="danger" className="mt-1.5">
          {error}
        </Notice>
      )}
    </li>
  );
}
