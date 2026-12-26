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
        "No. You can search, look at every home and walk through the 3D tours without one. You need an account to save homes, to book, to write to sellers and to list a property.",
      ],
      [
        "How do I search?",
        "Write what you are looking for in your own words, for example “3 bedroom house in Lalitpur” or “flat under 40 thousand”. Small typing mistakes are corrected. With “All filters” you can also choose the size, the road width, the water supply and more.",
      ],
      [
        "Nothing fits my search. What now?",
        "We show you the homes that come closest. You can also press “Save search”: then we tell you when a home that fits is added.",
      ],
      [
        "How do I know that a home is still available?",
        "We ask every seller again about once a month. If nobody answers for 35 days, the home leaves the search. On the page of a home you see when the seller confirmed it last.",
      ],
      [
        "Who checks what is written about a home?",
        "The seller writes the facts, and we do not measure them again. “Verified seller” means that our team has checked the documents of this person. If something is wrong, press “Report this listing” on the page of the home.",
      ],
    ],
  },
  {
    id: "tours",
    title: "3D tours",
    questions: [
      [
        "What do I need for a 3D tour?",
        "Only a normal browser, on a computer or on a phone. The first time, a large tour can take a little while to load. If it does not open, check your internet connection and load the page again.",
      ],
      [
        "How do I walk through a home?",
        "Press “Walk”. On a computer you look around with the mouse and walk with the arrow keys or W, A, S and D. On a phone you drag to look around and use the round control to walk. “Guided” takes you through the rooms by itself.",
      ],
      [
        "Is the light in the tour real?",
        "It is calculated. The sun stands where it would over Nepal in spring and autumn, but trees and houses next door can change the real light.",
      ],
      [
        "Can I measure a room?",
        "Yes. Press “Measure” and then two points, for example both ends of a wall. You see the distance in metres and in feet.",
      ],
    ],
  },
  {
    id: "booking",
    title: "Viewings and short stays",
    questions: [
      [
        "How do I book a viewing?",
        "Open the home, press “Book a viewing” and choose a day and a time: morning, midday or afternoon. The seller confirms or declines, and we tell you as soon as there is an answer.",
      ],
      ["Does a viewing cost anything?", "No. Viewings are free."],
      [
        "How do I pay for a short stay?",
        "You pay nothing when you ask. Once the seller has confirmed your dates, press “Pay” in “My bookings” and pay with Khalti or eSewa.",
      ],
      [
        "Can I cancel?",
        "Yes, in “My bookings”, as long as the booking is waiting or confirmed. If you have paid for the stay already, our team sends the money back.",
      ],
    ],
  },
  {
    id: "safety",
    title: "Staying safe",
    questions: [
      [
        "When should I pay something?",
        "Aawas only asks for money for a short stay that the seller has confirmed, and only through Khalti or eSewa. Do not send money to anybody for a home that you have not visited.",
      ],
      [
        "An offer looks wrong. What can I do?",
        "Press “Report this listing” on the page of the home. Our team checks it and hides the listing if it is not right. The seller never sees who reported it.",
      ],
      [
        "Does the seller see my phone number?",
        "No. Sellers see your name and what you write to them, not your phone number or email address.",
      ],
    ],
  },
  {
    id: "sellers",
    title: "Listing your property",
    questions: [
      ["What does it cost?", "Listing is free for owners, and so is the 3D tour."],
      [
        "How does my home get its 3D tour?",
        "Send the details and photos of your home and choose a day for the scan. Our team visits you, scans the rooms and makes the tour. Then your listing goes live.",
      ],
      [
        "Why do you ask whether my home is still available?",
        "So that people only find homes they can really visit. One press on “Still available” in the email or in “My listings” is enough. After 35 days without an answer the home leaves the search. Nothing is deleted, and one press brings it back.",
      ],
      [
        "My home is sold or rented. What do I do?",
        "Open “My listings” and press “Availability”. There you can also pause a listing for some time.",
      ],
    ],
  },
  {
    id: "account",
    title: "Your account",
    questions: [
      [
        "The email with the code does not come.",
        "Look into your spam folder and check the email address. After 60 seconds you can press “Resend”. Only the newest code works.",
      ],
      [
        "I forgot my password.",
        "Press “Forgot your password?” on the log in page. We send you a code, and with it you choose a new one.",
      ],
      [
        "How do I change my name, or stop the emails?",
        "Open “Account settings” in the menu under your name.",
      ],
      [
        "How do I delete my account?",
        "Write to us with the email address of the account and choose “My data”.",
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
      text="Short answers about finding, visiting and listing a home."
      parts={PARTS.map((part) => ({ ...part, body: <Questions items={part.questions} /> }))}
    >
      <AskUs title="Is your question not here?" />
    </InfoPage>
  );
}
