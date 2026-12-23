// Pop-up with the numbers of one listing: page views per day, then everything we count for the
// last 30 days and of all time (GET /api/listings/mine/stats).
// <StatsDialog stats={ListingStats} days={["2026-10-28", ...]} windowDays={30} onClose={...} />
import { BOOKING_STATUS } from "@realestate/shared";
import ColumnChart from "../../components/ColumnChart.jsx";
import Dialog from "../../components/Dialog.jsx";
import Table from "../../components/Table.jsx";
import { dayMonth } from "../../utils/dates.js";
import { totalBookings } from "./totalBookings.js";

// How many of the page views went on to the 3D tour
const openRate = ({ pageViews, tourOpens }) =>
  pageViews > 0 ? `${Math.round((tourOpens / pageViews) * 100)}%` : "–";

const ROWS = [
  { name: "Page views", of: (n) => n.pageViews },
  { name: "3D tour opened", of: (n) => n.tourOpens },
  { name: "Share that opened the tour", of: openRate },
  { name: "Saved", of: (n) => n.saves },
  { name: "Conversations started", of: (n) => n.chats },
  { name: "Bookings", of: totalBookings },
  { name: "Waiting for you", part: true, of: (n) => n.bookings[BOOKING_STATUS.REQUESTED] ?? 0 },
  { name: "Confirmed", part: true, of: (n) => n.bookings[BOOKING_STATUS.CONFIRMED] ?? 0 },
  { name: "Declined", part: true, of: (n) => n.bookings[BOOKING_STATUS.DECLINED] ?? 0 },
  { name: "Cancelled", part: true, of: (n) => n.bookings[BOOKING_STATUS.CANCELLED] ?? 0 },
];

export default function StatsDialog({ stats, days, windowDays, onClose }) {
  const views = stats.last30Days.pageViews;

  return (
    <Dialog title="Statistics" onClose={onClose} wide>
      <p className="font-semibold">{stats.title}</p>
      <section className="mt-6">
        <h3 className="text-sm text-muted">Page views in the last {windowDays} days</h3>
        <p className="text-2xl font-semibold tabular-nums">{views}</p>
        {views > 0 && (
          <div className="mt-6">
            <ColumnChart
              label={`Page views per day, last ${windowDays} days`}
              unit={["page view", "page views"]}
              columns={days.map((day, i) => ({
                label: dayMonth(day),
                value: stats.dailyPageViews[i],
              }))}
            />
          </div>
        )}
      </section>
      <div className="mt-8 overflow-hidden rounded-card border border-border">
        <Table
          caption="All numbers"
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
        A visitor counts once an hour, and your own visits do not count. A tour can also be opened
        straight from a shared link, so the share can be above 100%.
      </p>
    </Dialog>
  );
}
