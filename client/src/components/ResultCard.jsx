// The one message of a page: a request sent, a payment checked, a page that does not exist.
// <ResultCard icon="check" tone="success" title="Request sent" text="The seller answers next."
//             actions={<Button to={ROUTES.MY_BOOKINGS}>Go to My bookings</Button>}>
//   {details}
// </ResultCard>
// It starts at the left edge like every other page.
// The title takes the focus when it appears, so that screen readers read it out.
import { useEffect, useRef } from "react";
import Icon from "./Icon.jsx";

const TONES = {
  neutral: "text-primary",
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
    <section className="w-full max-w-xl sm:py-4">
      <Icon name={icon} className={`h-10 w-10 ${TONES[tone]}`} />
      <h1 ref={titleRef} tabIndex={-1} className="page-title-sm mt-8 outline-none">
        {title}
      </h1>
      {text && <p className="mt-4 max-w-md text-lg text-muted">{text}</p>}
      {children && <div className="mt-8">{children}</div>}
      {actions && <div className="mt-8 grid gap-2 sm:flex sm:flex-wrap">{actions}</div>}
    </section>
  );
}
