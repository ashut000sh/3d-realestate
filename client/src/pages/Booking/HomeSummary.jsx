// The home that is being booked: beside the form on laptops, a short row above it on phones
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import { priceParts } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";

export default function HomeSummary({ listing }) {
  const { amount, period } = priceParts(listing.price, listing.type);
  return (
    <aside className="flex items-center gap-4 rounded-card bg-surface p-1.5 shadow-soft ring-1 ring-ink/5 max-lg:order-first lg:sticky lg:top-under-header lg:block lg:self-start lg:rounded-hero lg:p-2">
      <Photo
        src={mediaUrl(listing.images?.[0])}
        className="aspect-4/3 w-32 shrink-0 rounded-photo object-cover sm:w-52 lg:w-full lg:rounded-card"
      />
      <div className="min-w-0 max-lg:pr-3 lg:p-5">
        <p className="text-xl font-semibold tracking-tight whitespace-nowrap tabular-nums lg:text-3xl">
          {amount}
          <span className="text-sm font-normal tracking-normal text-muted lg:text-base">
            {period}
          </span>
        </p>
        <h2 className="mt-1 font-medium text-pretty lg:mt-2 lg:text-lg">{listing.title}</h2>
        <p className="mt-1 flex items-center gap-1.5 text-muted">
          <Icon name="pin" className="h-4 w-4" /> {listing.district}
        </p>
      </div>
    </aside>
  );
}
