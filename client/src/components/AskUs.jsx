// The way to the Contact page, at the end of a page to read.
// <AskUs title="Is your question not here?" topic={CONTACT_TOPIC.PRIVACY} />
import { ROUTES } from "../constants/routes.js";
import Button from "./Button.jsx";

export default function AskUs({ title, topic }) {
  return (
    <aside className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-hero bg-surface p-5 shadow-soft ring-1 ring-ink/5 sm:p-7">
      <div>
        <p className="text-xl font-semibold tracking-tight">{title}</p>
        <p className="mt-1 text-muted">Write to us. We answer by email.</p>
      </div>
      <Button to={topic ? `${ROUTES.CONTACT}?topic=${topic}` : ROUTES.CONTACT}>Contact us</Button>
    </aside>
  );
}
