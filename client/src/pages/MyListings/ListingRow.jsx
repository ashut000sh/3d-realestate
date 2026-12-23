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
  [SCAN_STATUS.SCANNED]: "Scanned, the 3D tour is being made",
  [SCAN_STATUS.CANCELLED]: "The last scan request was cancelled",
};

// What can be done with a listing: green words. On phones they share one frame, two in a row.
const ACTION = {
  size: "sm",
  variant: "link",
  className:
    "px-3 max-sm:rounded-none max-sm:bg-surface max-sm:-outline-offset-2 max-sm:last:odd:col-span-2",
};
// Messages start below the words, not below the photo. Phones have no room for that.
const BELOW = "col-span-full mt-6 sm:col-start-2";

function Fact({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} className="h-4 w-4 text-muted" />
      {children}
    </li>
  );
}

// On wide screens a list beside the home, else four columns below it
function Numbers({ stats, failed, windowDays }) {
  if (failed) {
    return <p className="text-sm text-muted">The numbers of this listing could not be loaded.</p>;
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
      <p className="text-sm text-muted">Last {windowDays} days</p>
      <dl className="mt-2 grid grid-cols-4 gap-x-3 xl:grid-cols-1 xl:border-t xl:border-border">
        {items.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end xl:flex-row xl:items-center xl:justify-between xl:border-b xl:border-border xl:py-1.5"
          >
            <dt className="text-xs text-muted sm:text-sm">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums xl:text-base">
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
    <li className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 py-8 sm:grid-cols-[13rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-8 xl:grid-cols-[15rem_minmax(0,1fr)_12rem]">
      <RowPhoto listing={item} to={link} className="max-sm:aspect-4/5 sm:row-span-2" />
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-x-4 gap-y-2 max-sm:flex-col-reverse">
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
            <Link to={link} className="underline-offset-4 hover:text-primary hover:underline">
              {item.title}
            </Link>
          </h2>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <p className="mt-1 text-muted">
          {LISTING_TYPE_LABEL[item.type]} in {item.district}
        </p>
        <p className="mt-2 text-lg font-semibold tabular-nums sm:mt-3">
          {formatPrice(item.price, item.type)}
        </p>
      </div>
      <div className="min-w-0 max-sm:col-span-full max-sm:mt-5 sm:col-start-2">
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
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
        <div className="mt-3 flex flex-wrap items-center gap-2">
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
              Show it in the search again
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
          <div
            className={`flex flex-wrap max-sm:mt-1 max-sm:grid max-sm:w-full max-sm:grid-cols-2 max-sm:gap-px max-sm:overflow-hidden max-sm:rounded-md max-sm:border max-sm:border-border max-sm:bg-border ${canRequestScan || takenOff ? "" : "sm:-ml-3"}`}
          >
            <Button {...ACTION} onClick={handleEdit} loading={busy === "edit"}>
              Edit details
            </Button>
            <Button
              {...ACTION}
              onClick={() => fileRef.current.click()}
              loading={busy === "photos"}
              disabled={item.imagesCount >= MAX_PHOTOS}
              title={
                item.imagesCount >= MAX_PHOTOS ? `This listing has ${MAX_PHOTOS} photos` : undefined
              }
            >
              {busy === "photos" ? "Adding photos" : "Add photos"}
            </Button>
            <Button {...ACTION} onClick={() => onStats(item)} disabled={!stats}>
              Statistics
            </Button>
            {onMarket && (
              <Button {...ACTION} onClick={() => onAvailability(item)}>
                Availability
              </Button>
            )}
          </div>
        </div>
      </div>
      <div className="max-xl:col-span-full max-xl:mt-3 max-xl:sm:col-span-1 max-xl:sm:col-start-2 xl:col-start-3 xl:row-span-2 xl:row-start-1">
        <Numbers stats={stats} failed={statsFailed} windowDays={windowDays} />
      </div>

      <AvailabilityNotice item={item} busy={busy} onAnswer={handleAnswer} className={BELOW} />
      {item.pendingBookings > 0 && (
        <Notice
          tone="warning"
          className={BELOW}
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
            ? "1 booking request is waiting for your answer."
            : `${item.pendingBookings} booking requests are waiting for your answer.`}
        </Notice>
      )}
      {error && (
        <Notice tone="danger" className={BELOW}>
          {error}
        </Notice>
      )}
    </li>
  );
}
