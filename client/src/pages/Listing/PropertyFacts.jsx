// Road, water, facing, age and parking: what buyers in Nepal ask first. Every fact is always
// listed, so that a missing one is seen too. All of it comes from the seller, unchecked by us.
// <PropertyFacts listing={listing} className="..." />
import Icon from "../../components/Icon.jsx";
import { NOT_PROVIDED, propertyFacts } from "../../utils/propertyFacts.js";

export default function PropertyFacts({ listing, className = "" }) {
  return (
    <section
      id="facts"
      aria-labelledby="facts-title"
      className={`grid gap-x-8 gap-y-6 lg:grid-cols-12 ${className}`}
    >
      <div className="lg:col-span-4">
        <h2 id="facts-title" className="section-title">
          Property facts
        </h2>
        <p className="mt-3 text-muted">
          {listing.sampleFacts
            ? "Sample facts, made up for demonstration."
            : "Provided by the seller."}
        </p>
      </div>
      <dl className="grid border-t border-border sm:grid-cols-2 sm:gap-x-8 lg:col-span-8">
        {propertyFacts(listing).map(({ key, icon, label, value }) => (
          // An odd last fact takes the whole line, so that the table has no open corner
          <div
            key={key}
            className="flex items-start gap-4 border-b border-border py-4 sm:last:odd:col-span-2"
          >
            <Icon name={icon} className="mt-0.5 h-6 w-6 text-primary" />
            <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-4">
              <dt className="text-muted">{label}</dt>
              <dd className={value ? "font-semibold tabular-nums" : "text-muted"}>
                {value ?? NOT_PROVIDED}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
