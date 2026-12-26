// Floor plans: each floor of the 3D model seen from above. Each opens in the viewer, to zoom in.
// <FloorPlans plans={tourPlans(listing.tourUrl)} title={listing.title} sample />
import { useState } from "react";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import PictureViewer from "./PictureViewer.jsx";

const COLUMNS = { 1: "max-w-3xl", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" };

export default function FloorPlans({ plans, title, sample }) {
  const [open, setOpen] = useState(null);
  return (
    <section id="plans" aria-labelledby="plans-title" className="wide mt-section scroll-mt-24">
      <h2 id="plans-title" className="page-title-sm">
        {plans.length === 1 ? "Floor plan" : "Floor plans"}
      </h2>
      <p className="mt-2 max-w-2xl text-muted">
        Open a plan and zoom in to see the rooms.
        {sample && " Taken from the sample model, not from a survey."}
      </p>
      <ul className={`mt-6 grid gap-4 ${COLUMNS[Math.min(plans.length, 3)]}`}>
        {plans.map((plan, i) => (
          <li key={plan.src}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group/plan block w-full cursor-zoom-in rounded-card bg-surface p-1.5 text-left shadow-soft ring-1 ring-ink/5 transition duration-300 hover:shadow-raise"
            >
              <span
                className={`block aspect-5/4 overflow-hidden rounded-photo ${plan.drawing ? "bg-void p-6" : "bg-subtle"}`}
              >
                <Photo
                  src={plan.small ?? plan.src}
                  srcSet={plan.small && `${plan.small} 750w, ${plan.src} 1500w`}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  alt={`${plan.label} of ${title}, seen from above`}
                  loading="lazy"
                  className={`h-full w-full transition-transform duration-700 motion-safe:group-hover/plan:scale-[1.04] ${plan.drawing ? "object-contain" : "object-cover"}`}
                />
              </span>
              <span className="flex items-center justify-between gap-4 py-3 pr-2 pl-3 text-lg font-semibold tracking-tight">
                {plan.label}
                <span className="flex h-10 items-center gap-2 rounded-md bg-primary-soft px-3.5 text-sm tracking-normal text-primary transition-colors group-hover/plan:bg-ink-soft group-hover/plan:text-white">
                  <Icon name="expand" className="h-4 w-4" /> Enlarge
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <PictureViewer
          name="Floor plan"
          title={`Floor plans of ${title}`}
          pictures={plans.map((plan) => ({
            ...plan,
            alt: `${plan.label} of ${title}, seen from above`,
          }))}
          start={open}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}
