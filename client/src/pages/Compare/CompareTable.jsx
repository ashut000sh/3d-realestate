// The comparison: one column per home, one row per fact. On phones the name of each fact stands on
// its own line above the values, so that three homes still fit side by side.
import { Link } from "react-router-dom";
import { LIMITS, formatAreaShort } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { LISTING_TYPE_LABEL, priceParts } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { NOT_PROVIDED, propertyFacts } from "../../utils/propertyFacts.js";

const quiet = (words) => <span className="font-normal text-muted">{words}</span>;
const show = (value) => value ?? quiet(NOT_PROVIDED);

function TourCell({ home }) {
  if (!home.tourUrl) return quiet("Not yet");
  return (
    <>
      <Link to={buildRoute(ROUTES.TOUR, { id: home.id })} className="link">
        Open tour
      </Link>
      {home.sampleTour && <span className="block text-sm">{quiet("Sample tour")}</span>}
      {home.tourVerified && (
        <span className="block text-sm font-normal text-success">Verified tour</span>
      )}
    </>
  );
}

// Road, water, facing, age and parking: the same words as on the Listing page
const FACT_ROWS = propertyFacts({}).map(({ key, label }) => ({
  label,
  cell: (home) => propertyFacts(home).find((fact) => fact.key === key).value ?? quiet(NOT_PROVIDED),
}));

// On phones the second half of a long value stands on its own line: "4,050 sq ft" over "11.8 aana"
function PriceCell({ home }) {
  const { amount, period } = priceParts(home.price, home.type);
  return (
    <>
      {amount}
      {period && <span className="font-normal text-muted max-md:block">{period}</span>}
    </>
  );
}

function AreaCell({ home }) {
  const [sqft, local] = formatAreaShort(home.areaSqft, home.district).split(" · ");
  return (
    <>
      {sqft}
      {local && (
        <span className="max-md:block max-md:font-normal max-md:text-muted">
          <span className="max-md:hidden"> · </span>
          {local}
        </span>
      )}
    </>
  );
}

const ROWS = [
  { label: "Price", cell: (home) => <PriceCell home={home} /> },
  { label: "Type", cell: (home) => LISTING_TYPE_LABEL[home.type] ?? home.type },
  { label: "District", cell: (home) => home.district },
  { label: "Bedrooms", cell: (home) => show(home.bedrooms) },
  { label: "Bathrooms", cell: (home) => show(home.bathrooms) },
  { label: "Area", cell: (home) => <AreaCell home={home} /> },
  { label: "Floors", cell: (home) => show(home.floors) },
  ...FACT_ROWS,
  {
    label: "Source of these facts",
    cell: (home) => quiet(home.sampleFacts ? "Sample facts" : "The seller"),
  },
  { label: "3D tour", cell: (home) => <TourCell home={home} /> },
  {
    label: "Seller",
    cell: (home) =>
      home.sellerVerified ? <span className="text-success">Verified</span> : quiet("Not verified"),
  },
];

// On phones a row is a grid with one column per home, but two at least: a single photo across the
// whole screen would push the facts out of sight.
const ROW =
  "max-md:grid max-md:grid-cols-[repeat(var(--columns),minmax(0,1fr))] max-md:gap-x-3 max-md:gap-y-1.5 max-md:py-4";
const CELL = "max-md:block md:pl-8";

function HomeHeading({ home, small, onRemove }) {
  return (
    <div className="flex h-full flex-col items-start">
      {/* The title is the link, and its click area covers the photo too */}
      <div className="relative w-full">
        <Photo
          src={mediaUrl(home.images?.[0])}
          className="aspect-3/2 w-full rounded-md object-cover"
        />
        <Link
          to={buildRoute(ROUTES.LISTING, { id: home.id })}
          className={`mt-4 block text-lg leading-snug font-semibold tracking-tight wrap-anywhere underline-offset-4 after:absolute after:inset-0 hover:underline ${
            small ? "max-md:text-xs" : "max-md:text-sm"
          }`}
        >
          {home.title}
        </Link>
      </div>
      <div className="mt-auto pt-2">
        <Button
          size="sm"
          variant="quiet"
          className="-ml-3 px-3"
          onClick={() => onRemove(home)}
          aria-label={`Remove ${home.title}`}
        >
          <Icon name="x" className="h-4 w-4" /> Remove
        </Button>
      </div>
    </div>
  );
}

function AddHome() {
  return (
    <Link
      to={ROUTES.SEARCH}
      className="flex aspect-3/2 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-control font-medium transition-colors hover:border-primary hover:text-primary max-md:text-sm"
    >
      <Icon name="plus" className="h-6 w-6" />
      Add a home
    </Link>
  );
}

export default function CompareTable({ homes, onRemove }) {
  const free = LIMITS.MAX_COMPARE - homes.length;
  return (
    <div>
      {/* The roles keep it a table for screen readers although CSS turns it into blocks on phones */}
      <table
        role="table"
        style={{ "--columns": Math.max(2, homes.length) }}
        className="w-full table-fixed text-left tabular-nums max-md:block"
      >
        <caption className="sr-only">Compared homes</caption>
        <thead role="rowgroup" className="max-md:block">
          <tr role="row" className={ROW}>
            <td role="cell" className="w-32 max-md:hidden lg:w-44" />
            {homes.map((home) => (
              <th
                key={home.id}
                role="columnheader"
                scope="col"
                // h-px lets the box inside be as high as the row, so the buttons stand in one line
                className={`h-px font-normal md:pb-8 max-md:h-auto ${CELL}`}
              >
                <HomeHeading home={home} small={homes.length > 2} onRemove={onRemove} />
              </th>
            ))}
            {/* The free places stay empty, so a home is always the same size */}
            {Array.from({ length: free }, (_, i) => (
              <td
                key={i}
                role="cell"
                className={`align-top md:pb-8 md:pl-8 ${
                  i === 0 && homes.length === 1 ? "max-md:block" : "max-md:hidden"
                }`}
              >
                {i === 0 && <AddHome />}
              </td>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-md:block">
          {ROWS.map(({ label, cell }) => (
            <tr key={label} role="row" className={`border-t border-border ${ROW}`}>
              <th
                role="rowheader"
                scope="row"
                className="text-sm font-medium text-muted max-md:col-span-full max-md:block md:py-4"
              >
                {label}
              </th>
              {homes.map((home) => (
                <td
                  key={home.id}
                  role="cell"
                  className={`font-medium max-md:text-sm md:py-4 ${CELL}`}
                >
                  {cell(home)}
                </td>
              ))}
              {free > 0 && <td role="cell" colSpan={free} className="max-md:hidden" />}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
