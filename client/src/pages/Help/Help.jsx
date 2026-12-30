// Screen:    Help
// URL:       ROUTES.HELP  ("/help"), a part of it: /help#booking
// Job:       Short answers to what people ask. Longer explanations: docs/USER-MANUAL.md
import AskUs from "../../components/AskUs.jsx";
import Icon from "../../components/Icon.jsx";
import InfoPage from "../../components/InfoPage.jsx";

const PARTS = [
  {
    id: "finding",
    title: "Finding a home",
    questions: [
      [
        "Do I need an account?",
        "No. You can search, view every home and explore the 3D tours without one. An account is needed to save homes, make bookings, message sellers and list a property.",
      ],
      [
        "How do I search?",
        "Describe what you are looking for in your own words, for example “3 bedroom house in Lalitpur” or “flat under 40 thousand”. Small typing errors are corrected automatically. Under “All filters” you can also choose the size, road width, water supply and more.",
      ],
      [
        "What if nothing matches my search?",
        "We show you the closest matches. You can also select “Save search”, and we will notify you when a matching home is added.",
      ],
      [
        "How do I know that a home is still available?",
        "Sellers confirm each home about once a month. If a home is not confirmed for 35 days, it is removed from search. Each listing shows when the seller last confirmed it.",
      ],
      [
        "Who checks the information in a listing?",
        "The seller provides the details, and we do not measure them ourselves. “Verified seller” means that our team has checked the documents of this person. If something is incorrect, select “Report this listing” on the page of the home.",
      ],
    ],
  },
  {
    id: "tours",
    title: "3D tours",
    questions: [
      [
        "What do I need for a 3D tour?",
        "An up-to-date web browser on a computer or phone. A large tour can take a moment to load the first time. If it does not open, check your internet connection and reload the page.",
      ],
      [
        "How do I walk through a home?",
        "Select “Walk”. On a computer, look around with the mouse and move with the arrow keys or W, A, S and D. On a phone, drag to look around and use the round control to move. “Guided” takes you through the rooms automatically.",
      ],
      [
        "Is the light in the tour real?",
        "It is a simulation. The sun follows its position over Nepal in spring and autumn, but nearby trees and buildings can affect the actual light.",
      ],
      [
        "Can I measure a room?",
        "Yes. Select “Measure” and then two points, for example both ends of a wall. The distance is shown in metres and feet.",
      ],
    ],
  },
  {
    id: "booking",
    title: "Viewings and short stays",
    questions: [
      [
        "How do I book a viewing?",
        "Open the listing, select “Book a viewing” and choose a day and a time: morning, midday or afternoon. The seller confirms or declines your request, and we notify you as soon as they reply.",
      ],
      ["Is there a fee for a viewing?", "No. Viewings are free."],
      [
        "How do I pay for a short stay?",
        "No payment is due when you send a request. Once the seller has confirmed your dates, select “Pay” in “My bookings” and pay with Khalti or eSewa.",
      ],
      [
        "Can I cancel a booking?",
        "Yes, in “My bookings”, while the booking is waiting or confirmed. If you have already paid for the stay, our team will refund you.",
      ],
    ],
  },
  {
    id: "safety",
    title: "Staying safe",
    questions: [
      [
        "When should I make a payment?",
        "Aawas only requests payment for a short stay that the seller has confirmed, and only through Khalti or eSewa. Never send money for a home that you have not visited.",
      ],
      [
        "What should I do if a listing looks suspicious?",
        "Select “Report this listing” on the page of the home. Our team reviews every report and hides the listing if necessary. The seller never sees who reported it.",
      ],
      [
        "Can the seller see my phone number?",
        "No. Sellers see your name and your messages, but not your phone number or email address.",
      ],
    ],
  },
  {
    id: "sellers",
    title: "Listing your property",
    questions: [
      [
        "What does it cost to list a property?",
        "Listing is free for owners, and the 3D tour is included.",
      ],
      [
        "How is the 3D tour of my home created?",
        "Submit the details and photos of your home and choose a day for the scan. Our team visits, scans the rooms and creates the tour. Your listing then goes live.",
      ],
      [
        "Why do you ask whether my home is still available?",
        "So that visitors only find homes they can really view. Selecting “Still available” in the email or in “My listings” is enough. After 35 days without a confirmation, the home is removed from search. Nothing is deleted, and you can restore it at any time.",
      ],
      [
        "What should I do when my home is sold or rented?",
        "Open “My listings” and select “Availability”. You can also pause a listing there.",
      ],
    ],
  },
  {
    id: "account",
    title: "Your account",
    questions: [
      [
        "What if I do not receive the email with the code?",
        "Check your spam folder and make sure that the email address is correct. You can request a new code after 60 seconds. Only the latest code is valid.",
      ],
      [
        "What if I have forgotten my password?",
        "Select “Forgot your password?” on the login page. We will send you a code to choose a new one.",
      ],
      [
        "How do I change my name or turn off emails?",
        "Open “Account settings” in the menu under your name.",
      ],
      [
        "How do I delete my account?",
        "Contact us with the email address of your account and choose “My data” as the topic.",
      ],
    ],
  },
];

function Questions({ items }) {
  return (
    <div className="divide-y divide-border border-y border-border">
      {items.map(([question, answer]) => (
        <details key={question} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-md py-3 text-lg font-medium transition-colors hover:text-primary">
            {question}
            <Icon
              name="chevronDown"
              className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180"
            />
          </summary>
          <p className="max-w-2xl pb-5 text-muted">{answer}</p>
        </details>
      ))}
    </div>
  );
}

export default function Help() {
  return (
    <InfoPage
      title="Help"
      text="Answers to common questions about finding, visiting and listing a home."
      parts={PARTS.map((part) => ({ ...part, body: <Questions items={part.questions} /> }))}
    >
      <AskUs title="Still have a question?" />
    </InfoPage>
  );
}
