// One centred form on an otherwise empty page: Login, Sign up, the code and Forgot password.
// <AuthLayout title="Log in" text="To save homes and book viewings.">{form}</AuthLayout>
import { Link } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import Logo from "../components/Logo.jsx";
import { ROUTES } from "../constants/routes.js";

export default function AuthLayout({ title, text, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-surface">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link
            to={ROUTES.HOME}
            aria-label="Aawas home"
            className="flex h-11 items-center rounded-md"
          >
            <Logo />
          </Link>
          <Link
            to={ROUTES.HOME}
            className="-mr-2 inline-flex h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-muted transition-colors hover:text-primary"
          >
            <Icon name="chevronLeft" className="h-5 w-5" /> Back to the site
          </Link>
        </div>
      </header>
      <main className="flex flex-1 flex-col items-center px-4 py-8 sm:justify-center sm:py-12">
        <div className="w-full max-w-md">
          <div className="card p-4 sm:p-8">
            <h1 className="page-title-sm">{title}</h1>
            {text && <p className="mt-2 text-muted">{text}</p>}
            <div className="mt-6">{children}</div>
          </div>
          {footer && <p className="mt-6 text-center">{footer}</p>}
        </div>
      </main>
    </div>
  );
}

// The page after a form worked, shown for a moment before the next page opens
export function AuthDone({ title, text }) {
  return (
    <AuthLayout title={title}>
      <p role="status" className="flex items-start gap-3">
        <Icon name="check" className="mt-0.5 h-5 w-5 text-success" /> {text}
      </p>
    </AuthLayout>
  );
}
