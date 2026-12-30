// The last word goes to the owners: a sheet in the colour of marigolds.
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import { ROUTES } from "../../constants/routes.js";

const STEPS = [
  {
    title: "Submit your property",
    text: "Add the price, size, photos and a preferred date for the scan.",
  },
  { title: "Our team scans your home", text: "We visit, scan every room and create the 3D tour." },
  { title: "Your listing goes live", text: "People explore it in 3D, then request a viewing." },
];

export default function Owners() {
  return (
    <section className="mt-section px-2 sm:px-3" aria-labelledby="owners-title">
      <div className="rounded-[2.5rem] bg-sun py-10 text-void lg:py-14">
        <div className="wide">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
            <h2 id="owners-title" className="poster-2">
              Present your property in 3D
            </h2>
            <div>
              <p className="max-w-xs text-lg font-medium">
                Listing is free for owners. Our team creates the 3D tour.
              </p>
              <Button to={ROUTES.SCAN_REQUEST} variant="primary" size="lg" className="mt-6">
                List your property <Icon name="arrowRight" className="h-5 w-5" />
              </Button>
            </div>
          </div>
          <ol className="mt-10 grid gap-x-10 border-t-2 border-void/85 lg:mt-12 lg:grid-cols-3">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="flex gap-6 py-7 max-lg:border-b max-lg:border-void/30 max-lg:last:border-0"
              >
                <span aria-hidden="true" className="text-xl font-semibold tabular-nums">
                  {i + 1}
                </span>
                <span>
                  <h3 className="text-xl font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-1.5">{step.text}</p>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
