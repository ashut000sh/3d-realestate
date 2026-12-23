// One of the seller's listings: what it is, its numbers of the last 30 days, what can be done.
// stats: ListingStats, or null while they load (statsFailed: they will not come).
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SCAN_STATUS, formatAreaShort } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import Notice from "../../components/Notice.jsx";
import Photo from "../../components/Photo.jsx";
import { ROUTES, buildRoute, withView } from "../../constants/routes.js";
import { getListing, uploadListingImages } from "../../services/listings.service.js";
import { LISTING_TYPE_LABEL, formatPrice } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { MAX_PHOTOS, PHOTO_TYPES, photoProblem } from "../../utils/photoFiles.js";
import { LISTING_STATUS_META } from "../../utils/statusLabels.js";
import { totalBookings } from "./totalBookings.js";

// While one of these runs, the seller can't ask for another scan
const OPEN_SCAN = [SCAN_STATUS.PENDING, SCAN_STATUS.SCHEDULED, SCAN_STATUS.SCANNED];
const SCAN_TEXT = {
  [SCAN_STATUS.PENDING]: "Scan requested, our team will call you",
  [SCAN_STATUS.SCHEDULED]: "Scan visit booked",
  [SCAN_STATUS.SCANNED]: "Scanned, the 3D tour is being made",
  [SCAN_STATUS.CANCELLED]: "The last scan request was cancelled",
};

function Fact({ icon, children }) {
  return (
    <li className="flex items-center gap-2">
      <Icon name={icon} className="h-4 w-4 text-muted" />
      {children}
    </li>
  );
}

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
      <p className="text-sm font-medium">Last {windowDays} days</p>
      <dl className="mt-1 grid max-w-md grid-cols-4 gap-3">
        {items.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-xs text-muted sm:text-sm">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">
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
  onPhotosAdded,
}) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(""); // "edit" | "photos"
  const [error, setError] = useState("");
  const link = buildRoute(ROUTES.LISTING, { id: item.id });
  const cover = mediaUrl(item.coverImageUrl);
  const status = LISTING_STATUS_META[item.status];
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
    <li className="card">
      <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
        <div className="aspect-3/2 shrink-0 self-start overflow-hidden rounded-md bg-subtle max-sm:w-full sm:w-52">
          {cover ? (
            <Photo src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted">
              <Icon name="image" className="h-6 w-6" /> No photos yet
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-lg font-semibold">
              <Link to={link} className="underline-offset-4 hover:text-primary hover:underline">
                {item.title}
              </Link>
            </h2>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <p className="text-muted">
            {LISTING_TYPE_LABEL[item.type]} in {item.district}
          </p>
          <p className="mt-1 font-semibold tabular-nums">{formatPrice(item.price, item.type)}</p>
          <ul className="mt-2 mb-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Fact icon="area">{formatAreaShort(item.areaSqft, item.district)}</Fact>
            <Fact icon="image">
              {item.imagesCount} {item.imagesCount === 1 ? "photo" : "photos"}
            </Fact>
            {item.hasTour ? (
              <Fact icon="cube">3D tour</Fact>
            ) : (
              item.scanStatus && <Fact icon="scan">{SCAN_TEXT[item.scanStatus]}</Fact>
            )}
          </ul>
          <Numbers stats={stats} failed={statsFailed} windowDays={windowDays} />
        </div>
      </div>

      {item.pendingBookings > 0 && (
        <Notice
          tone="warning"
          className="mt-4"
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
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
        {canRequestScan && (
          <Button size="sm" onClick={() => onScan(item)}>
            Request a 3D scan
          </Button>
        )}
        <Button size="sm" variant="secondary" onClick={handleEdit} loading={busy === "edit"}>
          Edit details
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept={PHOTO_TYPES}
          multiple
          hidden
          aria-label={`Photos of ${item.title}`}
          onChange={handlePhotos}
        />
        <Button
          size="sm"
          variant="secondary"
          onClick={() => fileRef.current.click()}
          loading={busy === "photos"}
          disabled={item.imagesCount >= MAX_PHOTOS}
          title={
            item.imagesCount >= MAX_PHOTOS ? `This listing has ${MAX_PHOTOS} photos` : undefined
          }
        >
          {busy === "photos" ? "Adding photos" : "Add photos"}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => onStats(item)} disabled={!stats}>
          Statistics
        </Button>
      </div>
    </li>
  );
}
