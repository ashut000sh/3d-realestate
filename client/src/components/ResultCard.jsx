// The one message of a page: a request sent, a payment checked, a page that does not exist.
// <ResultCard icon="check" tone="success" title="Request sent" text="The seller answers next."
//             actions={<Button to={ROUTES.MY_BOOKINGS}>Go to My bookings</Button>}>
//   {details}
// </ResultCard>
// The title takes the focus when it appears, so that screen readers read it out.
import { useEffect, useRef } from "react";
import Icon from "./Icon.jsx";

const TONES = {
  neutral: "text-muted",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

export default function ResultCard({ icon, tone = "neutral", title, text, actions, children }) {
  const titleRef = useRef(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    titleRef.current.focus({ preventScroll: true });
  }, [title]);

  return (
    <section className="mx-auto flex max-w-xl flex-col items-center rounded-card border border-border bg-surface px-4 py-12 text-center sm:px-10 sm:py-16">
      <Icon name={icon} className={`h-10 w-10 ${TONES[tone]}`} />
      <h1 ref={titleRef} tabIndex={-1} className="page-title-sm mt-6 outline-none">
        {title}
      </h1>
      {text && <p className="mt-3 max-w-md text-balance text-muted">{text}</p>}
      {children && <div className="mt-6 w-full">{children}</div>}
      {actions && <div className="mt-8 flex flex-wrap justify-center gap-2">{actions}</div>}
    </section>
  );
}
