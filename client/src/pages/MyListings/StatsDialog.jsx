// Pop-up with the numbers of one listing: page views, tour opens, saves and visit requests per day,
// then everything we count for the last 30 days and of all time (GET /api/listings/mine/stats).
// <StatsDialog stats={ListingStats} days={["2026-10-28", ...]} windowDays={30} onClose={...} />
import { BOOKING_STATUS } from "@realestate/shared";
import ColumnChart from "../../components/ColumnChart.jsx";
import Dialog from "../../components/Dialog.jsx";
import Table from "../../components/Table.jsx";
import { dayMonth } from "../../utils/dates.js";
import { totalBookings } from "./totalBookings.js";

// How many of the page views went on to the 3D tour
const openRate = ({ pageViews, tourOpens }) =>
  pageViews > 0 ? `${Math.round((tourOpens / pageViews) * 100)}%` : "No views";

const ROWS = [
  { name: "Page views", of: (n) => n.pageViews },
  { name: "3D tour opened", of: (n) => n.tourOpens },
  { name: "Visitors who opened the tour", of: openRate },
  { name: "Saved", of: (n) => n.saves },
  { name: "Conversations started", of: (n) => n.chats },
  { name: "Bookings", of: totalBookings },
  { name: "Waiting for you", part: true, of: (n) => n.bookings[BOOKING_STATUS.REQUESTED] ?? 0 },
  { name: "Confirmed", part: true, of: (n) => n.bookings[BOOKING_STATUS.CONFIRMED] ?? 0 },
  { name: "Declined", part: true, of: (n) => n.bookings[BOOKING_STATUS.DECLINED] ?? 0 },
  { name: "Cancelled", part: true, of: (n) => n.bookings[BOOKING_STATUS.CANCELLED] ?? 0 },
];

// One chart each, with its own scale: 40 views and 2 saves on one scale would hide the saves
const CHARTS = [
  { key: "pageViews", title: "Page views", unit: ["page view", "page views"] },
  { key: "tourOpens", title: "3D tour opened", unit: ["time", "times"] },
  { key: "saves", title: "Saved", unit: ["person", "people"] },
  { key: "bookings", title: "Visit requests", unit: ["request", "requests"] },
];

function DailyChart({ title, unit, days, values }) {
  const total = values.reduce((sum, value) => sum + value, 0);
  return (
    <section>
      <h3 className="text-sm text-muted">{title}</h3>
      <p className="text-2xl font-semibold tabular-nums">{total}</p>
      <div className="mt-5">
        {total > 0 ? (
          <ColumnChart
            label={`${title} per day`}
            unit={unit}
            columns={days.map((day, i) => ({ label: dayMonth(day), value: values[i] }))}
          />
        ) : (
          // Computers: the empty frame of the chart, so that the four stand level
          <p className="border-t border-border pt-3 text-sm text-muted sm:flex sm:h-32 sm:items-center sm:justify-center sm:border-b sm:pt-0">
            None in this period
          </p>
        )}
      </div>
    </section>
  );
}

export default function StatsDialog({ stats, days, windowDays, onClose }) {
  return (
    <Dialog title="Statistics" onClose={onClose} wide>
      <p className="font-semibold">{stats.title}</p>
      <p className="text-muted">Each day of the last {windowDays} days</p>
      <div className="mt-6 grid gap-8 sm:grid-cols-2">
        {CHARTS.map(({ key, ...chart }) => (
          <DailyChart key={key} {...chart} days={days} values={stats.daily[key]} />
        ))}
      </div>
      <div className="mt-8 overflow-hidden rounded-card border border-border">
        <Table
          caption="All statistics"
          keepColumns
          rows={ROWS}
          rowKey={(row) => row.name}
          columns={[
            {
              label: "Number",
              main: true,
              cell: (row) => (
                <span className={row.part ? "pl-4 font-normal text-muted" : ""}>{row.name}</span>
              ),
            },
            {
              label: `Last ${windowDays} days`,
              align: "right",
              cell: (row) => row.of(stats.last30Days),
            },
            { label: "All time", align: "right", cell: (row) => row.of(stats.allTime) },
          ]}
        />
      </div>
      <p className="mt-4 text-sm text-muted">
        Each person counts once a day. Your own visits, our team&apos;s and known bots do not count.
        A tour can also be opened straight from a shared link, so the share can be above 100%.
      </p>
    </Dialog>
  );
}
