// The comparison: one column per home, one row per fact, in three groups. The dark bar with each
// home's name and price stays in view while the facts scroll by. On phones the name of each fact
// stands on its own line above the values, so that three homes still fit side by side.
import { Link } from "react-router-dom";
import { LIMITS, formatAreaShort } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { LISTING_TYPE_LABEL, priceParts } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";
import { NOT_PROVIDED, propertyFacts } from "../../utils/propertyFacts.js";

const quiet = (words) => <span className="font-normal text-muted">{words}</span>;
const show = (value) => value ?? quiet(NOT_PROVIDED);
const listingLink = (home) => buildRoute(ROUTES.LISTING, { id: home.id });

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

// On phones the second half of a long value stands on its own line: "4,050 sq ft" over "11.8 aana"
function AreaCell({ home, largest }) {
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
      {largest && <Mark>Largest</Mark>}
    </>
  );
}

// The best of a row, when the homes differ in it
const Mark = ({ children }) => (
  <Badge tone="primary" className="mt-1 md:mt-0 md:ml-2">
    {children}
  </Badge>
);

// The one home whose number is the highest or lowest of all, or null when two share it
function best(homes, number, pick) {
  const values = homes.map(number);
  if (homes.length < 2 || values.some((value) => !value)) return null;
  const top = pick(...values);
  return values.filter((value) => value === top).length === 1
    ? homes[values.indexOf(top)].id
    : null;
}

// Road, water, facing, age and parking: the same words as on the Listing page
const FACT_ROWS = propertyFacts({}).map(({ key, icon, label }) => ({
  icon,
  label,
  cell: (home) => propertyFacts(home).find((fact) => fact.key === key).value ?? quiet(NOT_PROVIDED),
}));

const GROUPS = [
  {
    title: "The home",
    rows: [
      { icon: "home", label: "Type", cell: (home) => LISTING_TYPE_LABEL[home.type] ?? home.type },
      { icon: "pin", label: "District", cell: (home) => home.district },
      {
        icon: "area",
        label: "Area",
        cell: (home, { largest }) => <AreaCell home={home} largest={largest === home.id} />,
      },
      { icon: "bed", label: "Bedrooms", cell: (home) => show(home.bedrooms) },
      { icon: "bath", label: "Bathrooms", cell: (home) => show(home.bathrooms) },
      { icon: "floors", label: "Floors", cell: (home) => show(home.floors) },
    ],
  },
  {
    title: "Property facts",
    rows: [
      ...FACT_ROWS,
      {
        icon: "info",
        label: "Source",
        cell: (home) => quiet(home.sampleFacts ? "Sample facts" : "The seller"),
      },
    ],
  },
  {
    title: "Tour and seller",
    rows: [
      { icon: "cube", label: "3D tour", cell: (home) => <TourCell home={home} /> },
      {
        icon: "user",
        label: "Seller",
        cell: (home) =>
          home.sellerVerified ? (
            <span className="text-success">Verified</span>
          ) : (
            quiet("Not verified")
          ),
      },
    ],
  },
];

// On phones a row is a grid with one column per home, but two at least: a single photo across the
// whole screen would push the facts out of sight. Its groups are taken out of the layout, so that
// the bar can stay in view along the whole table.
const ROW =
  "max-md:grid max-md:grid-cols-[repeat(var(--columns),minmax(0,1fr))] max-md:gap-x-3 max-md:gap-y-2";
const CELL = "max-md:block md:pl-6";
const BAR = "bg-void text-white md:sticky md:top-under-header md:z-10";

// The photo, which a mouse can press too, and the way out of the comparison
function HomePhoto({ home, onRemove }) {
  return (
    <div className="group/photo relative">
      <Link to={listingLink(home)} tabIndex={-1} aria-hidden="true" className="block">
        <span className="block overflow-hidden rounded-photo">
          <Photo
            src={mediaUrl(home.images?.[0])}
            alt=""
            className="aspect-3/2 w-full object-cover transition-transform duration-500 motion-safe:group-hover/photo:scale-[1.04]"
          />
        </span>
      </Link>
      <button
        type="button"
        onClick={() => onRemove(home)}
        aria-label={`Remove ${home.title}`}
        title="Remove"
        className="absolute top-0 right-0 flex h-11 w-11 items-center justify-center md:top-1.5 md:right-1.5"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-text shadow-soft transition-colors hover:bg-ink hover:text-on-ink md:h-10 md:w-10">
          <Icon name="x" className="h-4 w-4 md:h-5 md:w-5" />
        </span>
      </button>
    </div>
  );
}

function AddHome() {
  return (
    <Link
      to={ROUTES.SEARCH}
      className="group/add flex aspect-3/2 flex-col items-center justify-center gap-3 rounded-photo border-2 border-dashed border-control/60 font-semibold transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary max-md:text-sm"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary transition-colors group-hover/add:bg-ink-soft group-hover/add:text-white">
        <Icon name="plus" className="h-6 w-6" />
      </span>
      Add a home
    </Link>
  );
}

// Name and price in the dark bar. Three homes on a phone need the small size.
function NameAndPrice({ home, small, lowest }) {
  const { amount, period } = priceParts(home.price, home.type);
  return (
    <>
      <Link
        to={listingLink(home)}
        className={`line-clamp-2 leading-snug font-medium text-white/85 underline-offset-4 hover:text-white hover:underline ${
          small ? "max-md:text-xs" : "max-md:text-sm"
        }`}
      >
        {home.title}
      </Link>
      <span
        className={`mt-1 block font-semibold tracking-tight text-white md:text-xl ${small ? "text-xs" : "text-base"}`}
      >
        {amount}
        {period && (
          <span className="text-sm font-normal tracking-normal text-white/75 max-md:block">
            {period}
          </span>
        )}
      </span>
      {lowest && (
        <span className="mt-1.5 inline-block rounded-sm bg-brass px-2 py-0.5 text-xs font-semibold text-void">
          Lowest price
        </span>
      )}
    </>
  );
}

export default function CompareTable({ homes, onRemove }) {
  const free = LIMITS.MAX_COMPARE - homes.length;
  const sameType = homes.every((home) => home.type === homes[0].type);
  const marks = {
    lowest: sameType ? best(homes, (home) => home.price, Math.min) : null,
    largest: best(homes, (home) => home.areaSqft, Math.max),
  };

  return (
    <div className="rounded-card bg-surface p-2 shadow-soft ring-1 ring-ink/5 max-md:-mx-2 md:rounded-hero md:p-6">
      {/* The roles keep it a table for screen readers although CSS turns it into blocks on phones */}
      <table
        role="table"
        style={{ "--columns": Math.max(2, homes.length) }}
        className="w-full table-fixed border-separate border-spacing-0 text-left tabular-nums max-md:block"
      >
        <caption className="sr-only">Compared homes</caption>
        <thead role="rowgroup" className="max-md:contents">
          <tr role="row" className={ROW}>
            <td role="cell" className="w-40 max-md:hidden lg:w-52" />
            {homes.map((home) => (
              <td key={home.id} role="cell" className={`align-top ${CELL} md:pr-2 md:pb-4`}>
                <HomePhoto home={home} onRemove={onRemove} />
              </td>
            ))}
            {/* The free places stay empty, so a home is always the same size */}
            {Array.from({ length: free }, (_, i) => (
              <td
                key={i}
                role="cell"
                className={`align-top md:pr-2 md:pl-6 ${
                  i === 0 && homes.length === 1 ? "max-md:block" : "max-md:hidden"
                }`}
              >
                {i === 0 && <AddHome />}
              </td>
            ))}
          </tr>
          <tr
            role="row"
            className={`${ROW} max-md:sticky max-md:top-header max-md:z-10 max-md:mt-2 max-md:rounded-md max-md:bg-void max-md:px-2 max-md:py-3`}
          >
            <th
              role="columnheader"
              scope="col"
              className={`${BAR} rounded-l-card py-4 pl-5 align-top font-medium text-white/85 max-md:hidden`}
            >
              Name and price
            </th>
            {homes.map((home, i) => (
              <th
                key={home.id}
                role="columnheader"
                scope="col"
                className={`${BAR} ${CELL} align-top md:py-4 md:pr-2 ${
                  i === LIMITS.MAX_COMPARE - 1 ? "md:rounded-r-card" : ""
                }`}
              >
                <NameAndPrice
                  home={home}
                  small={homes.length > 2}
                  lowest={marks.lowest === home.id}
                />
              </th>
            ))}
            {free > 0 && (
              <td role="cell" colSpan={free} className={`${BAR} rounded-r-card max-md:hidden`} />
            )}
          </tr>
        </thead>
        {GROUPS.map(({ title, rows }) => (
          <tbody key={title} role="rowgroup" className="max-md:contents">
            <tr role="row" className="max-md:block">
              <th
                role="rowheader"
                scope="rowgroup"
                colSpan={LIMITS.MAX_COMPARE + 1}
                className="px-2 pt-8 pb-3 text-xl font-semibold tracking-tight text-ink max-md:block md:px-5 md:pt-10"
              >
                {title}
              </th>
            </tr>
            {rows.map(({ icon, label, cell }) => (
              <tr
                key={label}
                role="row"
                className={`group/row max-md:border-t max-md:border-border max-md:px-2 max-md:py-3.5 ${ROW}`}
              >
                <th
                  role="rowheader"
                  scope="row"
                  className="text-sm font-medium text-muted max-md:col-span-full max-md:block md:rounded-l-md md:border-t md:border-border md:py-4 md:pr-2 md:pl-5 md:group-hover/row:bg-background"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon name={icon} className="h-5 w-5 text-primary" />
                    {label}
                  </span>
                </th>
                {homes.map((home) => (
                  <td
                    key={home.id}
                    role="cell"
                    className={`font-medium max-md:text-sm md:border-t md:border-border md:py-4 md:pr-2 md:group-hover/row:bg-background ${CELL}`}
                  >
                    {cell(home, marks)}
                  </td>
                ))}
                {free > 0 && (
                  <td
                    role="cell"
                    colSpan={free}
                    className="border-t border-border group-hover/row:bg-background max-md:hidden"
                  />
                )}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
