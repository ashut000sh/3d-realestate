// Charts and tables on the admin overview (GET /api/admin/insights). Owner: M1.
// Plain HTML bars in the site's chart colour: no chart library to install.
import { useState } from "react";
import { Link } from "react-router-dom";
import { BOOKING_STATUS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import ColumnChart, { niceTop } from "../../components/ColumnChart.jsx";
import Panel from "../../components/Panel.jsx";
import Table from "../../components/Table.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { dayMonth } from "../../utils/dates.js";
import { LISTING_TYPE_LABEL, formatPrice } from "../../utils/formatPrice.js";
import { BOOKING_STATUS_META, SCAN_STATUS_META } from "../../utils/statusLabels.js";
import BarList from "./BarList.jsx";

const ACTIVITY = [
  { key: "listings", title: "New listings", unit: ["listing", "listings"] },
  { key: "bookings", title: "Bookings", unit: ["booking", "bookings"] },
  { key: "signups", title: "New accounts", unit: ["account", "accounts"] },
];

// One small chart per number, all on the same scale so they can be compared
function WeeklyActivity({ weeks }) {
  const [asTable, setAsTable] = useState(false);
  const top = niceTop(Math.max(...weeks.flatMap((week) => ACTIVITY.map(({ key }) => week[key]))));

  return (
    <Panel
      title="Activity per week"
      text={`The last ${weeks.length} weeks`}
      action={
        <Button variant="secondary" size="sm" onClick={() => setAsTable(!asTable)}>
          {asTable ? "Show as charts" : "Show as a table"}
        </Button>
      }
    >
      {asTable ? (
        <Table
          caption="Activity per week"
          keepColumns
          open
          rows={weeks.toReversed()}
          rowKey={(week) => week.weekStart}
          columns={[
            { label: "Week from", main: true, cell: (week) => dayMonth(week.weekStart) },
            ...ACTIVITY.map(({ key, title }) => ({
              label: title,
              align: "right",
              cell: (week) => week[key],
            })),
          ]}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-3 lg:gap-4">
          {ACTIVITY.map(({ key, title, unit }) => (
            <div key={key} className="rounded-photo bg-background p-4 sm:p-5">
              <h3 className="text-sm font-medium text-muted">{title}</h3>
              <p className="mt-1 mb-6 text-3xl font-semibold tracking-tight text-ink tabular-nums">
                {weeks.reduce((sum, week) => sum + week[key], 0)}
              </p>
              <ColumnChart
                label={`${title} per week`}
                unit={unit}
                top={top}
                columns={weeks.map((week) => ({
                  label: dayMonth(week.weekStart),
                  name: `Week from ${dayMonth(week.weekStart)}`,
                  value: week[key],
                }))}
              />
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

const NONE_LIVE = <span className="font-normal text-muted">None live</span>;

const homeColumns = [
  {
    label: "Home",
    main: true,
    cell: (home) => (
      <>
        <Link to={buildRoute(ROUTES.LISTING, { id: home.id })} className="link">
          {home.title}
        </Link>
        <span className="block text-sm font-normal text-muted">
          {LISTING_TYPE_LABEL[home.type]} in {home.district}
        </span>
      </>
    ),
  },
  { label: "Saved", align: "right", cell: (home) => home.saves },
  { label: "Bookings", align: "right", cell: (home) => home.bookings },
  { label: "Conversations", align: "right", cell: (home) => home.chats },
];

export default function Insights({ data }) {
  const bookings = (status) => data.bookingsByStatus.find((row) => row.status === status)?.count;

  return (
    <>
      <WeeklyActivity weeks={data.weekly} />
      <div className="grid gap-4 lg:gap-6 xl:grid-cols-2">
        <Panel title="Scan requests">
          <BarList
            rows={data.scanFunnel.map(({ status, count }) => ({
              label: SCAN_STATUS_META[status]?.label ?? status,
              value: count,
            }))}
          />
        </Panel>
        <Panel title="Bookings">
          <BarList
            rows={Object.values(BOOKING_STATUS).map((status) => ({
              label: BOOKING_STATUS_META[status].label,
              value: bookings(status) ?? 0,
            }))}
          />
        </Panel>
        <Panel title="Listings by district" text="Live, out of all listings there">
          <BarList
            rows={data.listingsByDistrict.map(({ district, live, total }) => ({
              label: district,
              value: live,
              of: total,
            }))}
          />
        </Panel>
        <Panel title="Listings by type" text="Average price of those that are live">
          <Table
            caption="Listings by type"
            keepColumns
            open
            rows={data.listingsByType}
            rowKey={(row) => row.type}
            columns={[
              { label: "Type", main: true, cell: (row) => LISTING_TYPE_LABEL[row.type] },
              { label: "Listings", align: "right", cell: (row) => row.count },
              {
                label: "Average price",
                align: "right",
                cell: (row) => (row.avgPrice ? formatPrice(row.avgPrice, row.type) : NONE_LIVE),
              },
            ]}
          />
        </Panel>
      </div>
      <Panel
        title="Most popular homes"
        text="The live homes with the most saves, bookings and conversations"
      >
        {data.topListings.length === 0 ? (
          <p className="text-muted">There are no live listings yet.</p>
        ) : (
          <Table open caption="Most popular homes" columns={homeColumns} rows={data.topListings} />
        )}
      </Panel>
    </>
  );
}
