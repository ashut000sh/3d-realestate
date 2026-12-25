// The one message of a page: a request sent, a payment checked, a page that does not exist.
// <ResultCard icon="check" tone="success" title="Request sent" text="The seller answers next."
//             actions={<Button to={ROUTES.MY_BOOKINGS}>Go to My bookings</Button>}>
//   {details}
// </ResultCard>
// A white card in the middle of the page, with the state as a large sign above the title.
// The title takes the focus when it appears, so that screen readers read it out.
import { useEffect, useRef } from "react";
import Icon from "./Icon.jsx";

const TONES = {
  neutral: "bg-primary text-on-ink",
  success: "bg-success text-on-ink",
  warning: "bg-brass text-void",
  danger: "bg-danger text-on-ink",
};

export default function ResultCard({ icon, tone = "neutral", title, text, actions, children }) {
  const titleRef = useRef(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    titleRef.current.focus({ preventScroll: true });
  }, [title]);

  return (
    <section className="relative isolate mx-auto w-full max-w-2xl animate-rise overflow-hidden rounded-hero bg-surface p-6 shadow-soft ring-1 ring-ink/5 sm:p-12">
      <span className={`flex h-16 w-16 items-center justify-center rounded-card ${TONES[tone]}`}>
        <Icon name={icon} className="h-8 w-8" />
      </span>
      <h1 ref={titleRef} tabIndex={-1} className="page-title-sm mt-7 outline-none">
        {title}
      </h1>
      {text && <p className="mt-3 max-w-md text-lg text-muted">{text}</p>}
      {children && <div className="mt-8">{children}</div>}
      {actions && <div className="mt-8 grid gap-2 sm:flex sm:flex-wrap">{actions}</div>}
    </section>
  );
}
