// Screen:    About
// URL:       ROUTES.ABOUT  ("/about")
// Job:       What Aawas is, what makes it different and what it does not do.
//            No numbers and no names here that nobody can check.
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { coverPicture, nowInNepal } from "../../utils/daytime.js";

const DIFFERENT = [
  {
    icon: "cube",
    title: "Explore before you visit",
    text: "Our team scans each home and creates a 3D tour, so you can explore every room on a computer or phone.",
  },
  {
    icon: "sun",
    title: "Light at any time of day",
    text: "Change the time of day and see how natural light reaches each room.",
  },
  {
    icon: "check",
    title: "Up-to-date availability",
    text: "Sellers confirm each home about once a month. Homes that are not confirmed are removed from search.",
  },
  {
    icon: "ruler",
    title: "Made for Nepal",
    text: "Sizes in aana and ropani, kattha and bigha, prices in lakh and crore, years in Bikram Sambat.",
  },
];

const FAIR = [
  ["Free to use", "Searching, booking a viewing and listing a property are free of charge."],
  [
    "Agreements are made with the seller",
    "Aawas presents homes and connects people. The price and the contract are agreed directly between you and the seller.",
  ],
  [
    "Details are provided by sellers",
    "We do not measure each property ourselves. If something is incorrect, report the listing and our team will review it.",
  ],
];

export default function About() {
  usePageTitle("About");
  const { name } = nowInNepal();
  return (
    <main className="page">
      <PageHeader
        title="About Aawas"
        text="Aawas is the Nepali word for a place to live. We let you see homes from the inside before you travel to them."
      />
      <img
        {...coverPicture(name, "wide")}
        sizes="(min-width: 80rem) 76rem, 100vw"
        alt="A Nepali brick house with carved windows and a tiled roof"
        className="aspect-4/3 w-full rounded-hero bg-subtle object-cover object-[60%_68%] sm:aspect-21/9"
      />

      <section
        aria-labelledby="why-title"
        className="mt-section grid gap-x-16 gap-y-4 lg:grid-cols-[18rem_minmax(0,1fr)]"
      >
        <h2 id="why-title" className="section-title">
          Our purpose
        </h2>
        <p className="max-w-2xl text-xl leading-relaxed text-pretty">
          Photos show a home from its best side, and a visit can take half a day. On Aawas you
          explore a home in 3D first, so you only visit the ones that truly interest you.
        </p>
      </section>

      <section aria-labelledby="different-title" className="mt-section">
        <h2 id="different-title" className="section-title">
          What sets Aawas apart
        </h2>
        <ul className="mt-6 grid gap-x-16 sm:grid-cols-2">
          {DIFFERENT.map((item) => (
            <li key={item.title} className="flex gap-5 border-t border-border py-6">
              <Icon name={item.icon} className="mt-0.5 h-6 w-6 shrink-0 text-muted" />
              <div>
                <h3 className="text-lg font-semibold tracking-tight">{item.title}</h3>
                <p className="mt-1.5 max-w-md text-muted">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="fair-title"
        className="mt-section grid gap-x-16 gap-y-4 lg:grid-cols-[18rem_minmax(0,1fr)]"
      >
        <h2 id="fair-title" className="section-title">
          What you can expect
        </h2>
        <dl className="divide-y divide-border border-y border-border">
          {FAIR.map(([title, text]) => (
            <div
              key={title}
              className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[14rem_minmax(0,1fr)]"
            >
              <dt className="text-lg font-semibold tracking-tight">{title}</dt>
              <dd className="text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-section flex flex-wrap gap-3">
        <Button to={ROUTES.SEARCH} size="lg">
          Explore homes
        </Button>
        <Button to={ROUTES.CONTACT} size="lg" variant="secondary">
          Contact us
        </Button>
      </div>
      <p className="mt-10 text-sm text-muted">
        Some textures and objects in the 3D tours are from{" "}
        <a
          href="https://polyhaven.com"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4 transition-colors hover:text-text"
        >
          Poly Haven
        </a>{" "}
        (CC0).
      </p>
    </main>
  );
}
