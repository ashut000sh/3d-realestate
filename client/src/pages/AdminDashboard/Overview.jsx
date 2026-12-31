// First page of the admin dashboard: what the team has to do, then how the site is doing.
import { Link } from "react-router-dom";
import { BOOKING_STATUS, PAYMENT_STATUS, SCAN_STATUS } from "@realestate/shared";
import Icon from "../../components/Icon.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Stats from "../../components/Stats.jsx";
import { ROUTES, withView } from "../../constants/routes.js";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { getAllBookings, getInsights, getStats } from "../../services/admin.service.js";
import { getMessages } from "../../services/contact.service.js";
import { getReports } from "../../services/reports.service.js";
import Insights from "./Insights.jsx";

async function loadOverview() {
  const [stats, insights, reports, messages, cancelled] = await Promise.all([
    getStats(),
    getInsights(),
    getReports("open"),
    getMessages("waiting"),
    getAllBookings(BOOKING_STATUS.CANCELLED),
  ]);
  const refunds = cancelled.filter((b) => b.paymentStatus === PAYMENT_STATUS.REFUND_DUE);
  return {
    stats,
    insights,
    reports: reports.length,
    messages: messages.length,
    refunds: refunds.length,
  };
}

// Only what is really waiting: [{ count, text, to }]
function waitingWork({ insights, reports, messages, refunds }) {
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
      messages,
      "message to the team to answer",
      "messages to the team to answer",
      withView(ROUTES.ADMIN, "messages"),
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

// The team's own work first, in a dark room, one tile for each thing to do
function Waiting({ work }) {
  return (
    <section aria-labelledby="waiting-title" className="room p-4 sm:p-7">
      <h2 id="waiting-title" className="text-xl font-semibold tracking-tight">
        Action required
      </h2>
      {work.length === 0 ? (
        <p className="mt-3 flex items-center gap-2 text-white/75">
          <Icon name="check" className="h-5 w-5 text-brass" /> Nothing requires attention.
        </p>
      ) : (
        <ul className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3 lg:gap-4">
          {work.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="group/work flex h-full flex-col gap-5 rounded-card bg-white/8 p-4 ring-1 ring-white/10 transition hover:bg-white/15 sm:p-5"
              >
                <span className="flex items-start justify-between gap-4">
                  <span className="text-4xl leading-none font-semibold tracking-tight text-brass tabular-nums">
                    {item.count}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition motion-safe:group-hover/work:translate-x-1">
                    <Icon name="arrowRight" className="h-5 w-5" />
                  </span>
                </span>
                <span className="mt-auto text-pretty">{item.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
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
          <div className="grid gap-4 lg:gap-6">
            <Skeleton className="h-52 rounded-hero" />
            <Skeleton className="h-60 rounded-card" />
            <Skeleton className="h-80 rounded-card" />
          </div>
        }
      >
        {({ stats, insights, ...rest }) => (
          <div className="grid gap-4 lg:gap-6">
            <Waiting work={waitingWork({ insights, ...rest })} />
            <Stats
              items={[
                { label: "Listings", value: stats.listings, icon: "home" },
                { label: "With a 3D tour", value: insights.totals.withTour, icon: "cube" },
                { label: "Users", value: stats.users, icon: "users" },
                {
                  label: "Email not confirmed",
                  value: insights.totals.unverifiedUsers,
                  icon: "mail",
                },
                { label: "Bookings this week", value: stats.bookingsThisWeek, icon: "calendar" },
                {
                  label: "Messages this week",
                  value: insights.totals.messagesThisWeek,
                  icon: "chat",
                },
                { label: "Homes saved", value: insights.totals.saves, icon: "heart" },
                { label: "Scan visits to arrange", value: stats.pendingScans, icon: "scan" },
              ]}
            />
            <Insights data={insights} />
          </div>
        )}
      </LoadState>
    </>
  );
}
