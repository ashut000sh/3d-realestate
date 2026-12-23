// The home that is being booked: beside the form on laptops, a short row above it on phones
import Photo from "../../components/Photo.jsx";
import { priceParts } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";

export default function HomeSummary({ listing }) {
  const { amount, period } = priceParts(listing.price, listing.type);
  return (
    <aside className="flex items-start gap-4 overflow-hidden rounded-card border border-border bg-surface max-lg:order-first max-lg:p-4 lg:sticky lg:top-under-header lg:flex-col lg:gap-0 lg:self-start">
      <Photo
        src={mediaUrl(listing.images?.[0])}
        className="aspect-3/2 w-28 shrink-0 rounded-md object-cover sm:w-40 lg:w-full lg:rounded-none"
      />
      <div className="min-w-0 lg:p-6">
        <h2 className="font-semibold">{listing.title}</h2>
        <p className="text-muted">{listing.district}</p>
        <p className="mt-2 text-lg font-semibold tabular-nums">
          {amount}
          <span className="text-sm font-normal text-muted">{period}</span>
        </p>
      </div>
    </aside>
  );
}
