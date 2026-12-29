// Title at the top of a page.
// <PageHeader title="My bookings" text="Viewings and stays you asked for." actions={<Button>..</Button>} />
// <PageHeader back={{ to: ROUTES.SEARCH, label: "All homes" }} title="Compare" />
import { Link } from "react-router-dom";
import { useBackTo } from "../hooks/useGoBack.js";
import Icon from "./Icon.jsx";

export function BackLink({ to, children, ...props }) {
  return (
    <Link
      {...useBackTo(to)}
      className="-ml-1 inline-flex h-11 items-center gap-1 rounded-md pr-2 text-sm font-medium text-muted transition-colors hover:text-primary"
      {...props}
    >
      <Icon name="chevronLeft" className="h-5 w-5" /> {children}
    </Link>
  );
}

export default function PageHeader({ title, text, actions, back, className = "" }) {
  return (
    <header className={`mb-6 lg:mb-9 ${className}`}>
      {back && <BackLink to={back.to}>{back.label}</BackLink>}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="page-title">{title}</h1>
          {text && <p className="mt-2 max-w-2xl text-lg text-muted">{text}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
