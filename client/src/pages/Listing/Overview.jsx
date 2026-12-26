// The home at a glance: land, size, rooms, road, facing, age, parking and water, each with a thin icon.
// Every fact is always listed, so that a missing one is seen too. All of it comes from the seller,
// unchecked by us. <Overview listing={listing} className="..." />
import Icon from "../../components/Icon.jsx";
import { NOT_PROVIDED, overviewFacts } from "../../utils/propertyFacts.js";

export default function Overview({ listing, className = "" }) {
  return (
    <section id="overview" aria-labelledby="overview-title" className={className}>
      <h2 id="overview-title" className="page-title-sm">
        Overview
      </h2>
      <p className="mt-2 text-muted">
        {listing.sampleFacts
          ? "Sample facts and amenities, made up for demonstration."
          : "Provided by the seller."}
      </p>
      {/* 11 facts; the water supply is the longest and takes two places, so that no corner stays open */}
      <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6">
        {overviewFacts(listing).map(({ key, icon, label, value, note }) => (
          <div key={key} className="flex min-w-0 gap-3 last:col-span-2 sm:gap-4">
            <Icon
              name={icon}
              className={`mt-0.5 h-6 w-6 sm:h-7 sm:w-7 ${value ? "text-primary" : "text-muted"}`}
            />
            <div className="min-w-0">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className={value ? "font-semibold tabular-nums" : "text-muted"}>
                {value ?? NOT_PROVIDED}
                {value && note && (
                  <span className="block text-sm font-normal text-muted">{note}</span>
                )}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
