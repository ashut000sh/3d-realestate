// Screen:    Privacy
// URL:       ROUTES.PRIVACY  ("/privacy")
// Job:       What the website keeps about people, why, and who sees it.
//
// Every sentence describes what the code does. Whoever changes that (a new service, a new field, a
// cookie) changes this page and its date too.
import { Link } from "react-router-dom";
import { CONTACT_TOPIC } from "@realestate/shared";
import AskUs from "../../components/AskUs.jsx";
import InfoPage from "../../components/InfoPage.jsx";
import { ROUTES } from "../../constants/routes.js";
import { shortDate } from "../../utils/dates.js";

const AS_OF = "2026-12-26";

function Facts({ items }) {
  return (
    <dl className="divide-y divide-border border-y border-border">
      {items.map(([name, text]) => (
        <div key={name} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
          <dt className="font-semibold">{name}</dt>
          <dd className="text-muted">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

const PARTS = [
  {
    id: "keep",
    title: "Information we store",
    body: (
      <>
        <p>
          You can view homes without an account. We store the following information when you use
          these parts of Aawas:
        </p>
        <Facts
          items={[
            [
              "Your account",
              "Your name, your email address and, if you give it, your phone number. Your password is stored in a protected form that nobody can read, including us.",
            ],
            ["Bookings", "The home, the day, the time and your message to the seller."],
            [
              "Payments",
              "The amount, the date and the number of the payment. You pay on the pages of Khalti or eSewa, so we never see your PIN or password there.",
            ],
            ["Messages", "Your messages to and from sellers, and your messages to our team."],
            ["Saved homes", "The homes and searches that you save."],
            ["Listings", "The details and photos of a home that you want to sell or rent out."],
          ]}
        />
      </>
    ),
  },
  {
    id: "visits",
    title: "How we count visits",
    body: (
      <p>
        We count how often a home and its 3D tour are opened, so that sellers see whether people are
        interested. If you are logged in, the visit is stored with your account. If not, your
        browser keeps a random number that says nothing about you. Sellers and visitors only ever
        see totals, never who it was.
      </p>
    ),
  },
  {
    id: "who",
    title: "Who can see it",
    body: (
      <Facts
        items={[
          [
            "Sellers",
            "Your name and your messages when you book or write to them. Not your email address or phone number.",
          ],
          [
            "Other visitors",
            "The name of a seller on the listing. Nothing about people who only browse.",
          ],
          ["Our team", "What is needed to help you, to arrange a scan and to check reports."],
          [
            "Advertisers",
            "Nobody. There are no advertisements and no advertising trackers on Aawas.",
          ],
        ]}
      />
    ),
  },
  {
    id: "device",
    title: "On your device",
    body: (
      <p>
        Aawas uses no cookies. Your browser itself remembers that you are logged in, that you have
        seen the welcome page, dark or light colours, the homes you compare and viewed last, how you
        use the map, and the random number for counting visits. You can delete all of this in the
        settings of your browser.
      </p>
    ),
  },
  {
    id: "services",
    title: "Other services",
    body: (
      <>
        <p>Some content comes from other services. They can see the IP address of your device:</p>
        <Facts
          items={[
            ["Google Fonts", "The typeface of this website, on every page."],
            ["OpenFreeMap", "The map, only where you see one."],
            ["Terrain Tiles on Amazon", "The hills of the map."],
            ["Esri", "The photos from the air on the map. Not if you choose the drawn map."],
            ["Khalti and eSewa", "Only when you pay for a stay."],
          ]}
        />
        <p>
          Nearby places and walking routes come from OpenStreetMap services. Our server requests
          them for you, so these services do not see your device.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your choices",
    body: (
      <p>
        You can change your name and phone number and turn off emails in your{" "}
        <Link to={ROUTES.ACCOUNT} className="link">
          account settings
        </Link>
        . To request a copy of your data or the deletion of your account, contact us.
      </p>
    ),
  },
];

export default function Privacy() {
  return (
    <InfoPage
      title="Privacy"
      text="What information Aawas stores, why, and who can see it."
      parts={PARTS}
    >
      <AskUs title="Questions about your data?" topic={CONTACT_TOPIC.PRIVACY} />
      <p className="mt-6 text-sm text-muted">As of {shortDate(AS_OF)}</p>
    </InfoPage>
  );
}
