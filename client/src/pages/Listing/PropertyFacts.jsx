// Road, water, facing, age and parking: what buyers in Nepal ask first. Every fact is always
// listed, so that a missing one is seen too. All of it comes from the seller, unchecked by us.
// Phones: one card with a line for each fact. Wider: a tile for each.
// <PropertyFacts listing={listing} className="..." />
import Icon from "../../components/Icon.jsx";
import { NOT_PROVIDED, propertyFacts } from "../../utils/propertyFacts.js";

export default function PropertyFacts({ listing, className = "" }) {
  return (
    <section id="facts" aria-labelledby="facts-title" className={className}>
      <h2 id="facts-title" className="page-title-sm">
        Property facts
      </h2>
      <p className="mt-2 text-muted">
        {listing.sampleFacts
          ? "Sample facts, made up for demonstration."
          : "Provided by the seller."}
      </p>
      <ul className="mt-6 grid max-sm:rounded-card max-sm:bg-surface max-sm:px-4 max-sm:shadow-soft max-sm:ring-1 max-sm:ring-ink/5 sm:grid-cols-2 sm:gap-3">
        {propertyFacts(listing).map(({ key, icon, label, value }) => (
          // An odd last fact takes the whole line, so that the block has no open corner
          <li
            key={key}
            className="flex items-center gap-3 max-sm:border-border max-sm:py-3 max-sm:not-last:border-b sm:gap-4 sm:rounded-card sm:bg-surface sm:p-3 sm:pr-5 sm:shadow-soft sm:ring-1 sm:ring-ink/5 sm:last:odd:col-span-2"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md sm:h-12 sm:w-12 ${
                value ? "bg-primary-soft text-primary" : "bg-subtle text-muted"
              }`}
            >
              <Icon name={icon} className="h-5 w-5 sm:h-6 sm:w-6" />
            </span>
            <div className="min-w-0 max-sm:flex max-sm:flex-1 max-sm:items-baseline max-sm:justify-between max-sm:gap-4">
              <p className="shrink-0 text-sm text-muted">{label}</p>
              <p
                className={`max-sm:text-right ${value ? "font-semibold tabular-nums" : "text-muted"}`}
              >
                {value ?? NOT_PROVIDED}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
