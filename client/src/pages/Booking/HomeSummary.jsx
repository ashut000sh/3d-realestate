// The home that is being booked: beside the form on laptops, a short row above it on phones
import Photo from "../../components/Photo.jsx";
import { priceParts } from "../../utils/formatPrice.js";
import { mediaUrl } from "../../utils/mediaUrl.js";

export default function HomeSummary({ listing }) {
  const { amount, period } = priceParts(listing.price, listing.type);
  return (
    <aside className="flex items-start gap-4 max-lg:order-first lg:sticky lg:top-under-header lg:flex-col lg:gap-6 lg:self-start">
      <Photo
        src={mediaUrl(listing.images?.[0])}
        className="aspect-3/2 w-32 shrink-0 rounded-md object-cover sm:w-52 lg:w-full"
      />
      <div className="flex min-w-0 gap-x-6 max-lg:flex-col lg:w-full lg:justify-between">
        <div className="min-w-0">
          <h2 className="font-semibold tracking-tight sm:text-lg">{listing.title}</h2>
          <p className="text-muted">{listing.district}</p>
        </div>
        <p className="text-lg font-semibold whitespace-nowrap tabular-nums max-lg:mt-2">
          {amount}
          <span className="text-sm font-normal text-muted">{period}</span>
        </p>
      </div>
    </aside>
  );
}
