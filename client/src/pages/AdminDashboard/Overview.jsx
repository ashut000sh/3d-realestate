// First page of the admin dashboard: what the team has to do, then how the site is doing.
import { Link } from "react-router-dom";
import { BOOKING_STATUS, PAYMENT_STATUS, SCAN_STATUS } from "@realestate/shared";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Panel from "../../components/Panel.jsx";
import Stats from "../../components/Stats.jsx";
import { ROUTES, withView } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { getAllBookings, getInsights, getStats } from "../../services/admin.service.js";
import { getReports } from "../../services/reports.service.js";
import Insights from "./Insights.jsx";

async function loadOverview() {
  const [stats, insights, reports, cancelled] = await Promise.all([
    getStats(),
    getInsights(),
    getReports("open"),
    getAllBookings(BOOKING_STATUS.CANCELLED),
  ]);
  const refunds = cancelled.filter((b) => b.paymentStatus === PAYMENT_STATUS.REFUND_DUE);
  return { stats, insights, reports: reports.length, refunds: refunds.length };
}

// Only what is really waiting: [{ count, text, to }]
function waitingWork({ insights, reports, refunds }) {
  const scans = (status) => insights.scanFunnel.find((row) => row.status === status)?.count ?? 0;
  const words = (count, one, many) => (count === 1 ? one : many);
  const work = [
    [
      scans(SCAN_STATUS.PENDING),
      "seller is waiting for a scan visit",
      "sellers are waiting for a scan visit",
      withView(ROUTES.ADMIN, "scans", SCAN_STATUS.PENDING),
    ],
    [
      scans(SCAN_STATUS.SCANNED),
      "scanned home needs its 3D tour",
      "scanned homes need their 3D tour",
      withView(ROUTES.ADMIN, "scans", SCAN_STATUS.SCANNED),
    ],
    [
      reports,
      "report about a listing to check",
      "reports about listings to check",
      withView(ROUTES.ADMIN, "reports"),
    ],
    [
      refunds,
      "guest is waiting for a refund",
      "guests are waiting for a refund",
      withView(ROUTES.ADMIN, "bookings", BOOKING_STATUS.CANCELLED),
    ],
  ];
  return work
    .filter(([count]) => count > 0)
    .map(([count, one, many, to]) => ({ count, text: words(count, one, many), to }));
}

function Waiting({ work }) {
  if (work.length === 0) return <p className="text-muted">Nothing is waiting.</p>;
  return (
    <ul className="-mt-2 divide-y divide-border border-b border-border">
      {work.map((item) => (
        <li key={item.to}>
          <Link
            to={item.to}
            className="group/work flex min-h-16 items-center gap-6 py-2 transition-colors hover:text-primary"
          >
            <span className="min-w-8 text-3xl font-medium tracking-tight tabular-nums">
              {item.count}
            </span>
            <span className="flex-1">{item.text}</span>
            <Icon
              name="arrowRight"
              className="h-5 w-5 text-primary transition-transform motion-safe:group-hover/work:translate-x-1"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Overview() {
  usePageTitle("Admin overview");
  const overview = useLoad(loadOverview);

  return (
    <>
      <PageHeader title="Overview" />
      <LoadState
        of={overview}
        errorTitle="The overview could not be loaded"
        waiting={
          <div className="grid gap-12">
            <Skeleton className="h-44" />
            <Skeleton className="h-52" />
            <Skeleton className="h-80" />
          </div>
        }
      >
        {({ stats, insights, ...rest }) => (
          <div className="grid gap-12 lg:gap-16">
            <Panel title="Waiting for the team">
              <Waiting work={waitingWork({ insights, ...rest })} />
            </Panel>
            <Stats
              items={[
                { label: "Listings", value: stats.listings },
                { label: "With a 3D tour", value: insights.totals.withTour },
                { label: "People", value: stats.users },
                { label: "Email not confirmed", value: insights.totals.unverifiedUsers },
                { label: "Bookings this week", value: stats.bookingsThisWeek },
                { label: "Messages this week", value: insights.totals.messagesThisWeek },
                { label: "Homes saved", value: insights.totals.saves },
                { label: "Scan visits to arrange", value: stats.pendingScans },
              ]}
            />
            <Insights data={insights} />
          </div>
        )}
      </LoadState>
    </>
  );
}
