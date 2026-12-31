// "Interest in this home": how many people looked at it, saved it and asked for a visit.
// Real counts from the server, totals only. A number that is too small does not come at all
// (INTEREST in shared/constants.js), and without any number the whole block stays away.
// <Interest listing={listing} className="..." />
import { INTEREST, LISTING_TYPE } from "@realestate/shared";

export default function Interest({ listing, className = "" }) {
  const { views, saves, visits } = listing.interest;
  const visit = listing.type === LISTING_TYPE.SHORT_STAY ? "Stays requested" : "Visits requested";
  const rows = [
    [`People who viewed it, last ${INTEREST.VIEW_DAYS} days`, views],
    ["People who saved it", saves],
    [`${visit}, last ${INTEREST.VISIT_DAYS} days`, visits],
  ].filter(([, count]) => count);
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="interest-title" className={className}>
      <h3 id="interest-title" className="font-semibold">
        Interest in this home
      </h3>
      <dl className="mt-3 grid gap-2">
        {rows.map(([label, count]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 rounded-md bg-background px-3.5 py-2.5"
          >
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
