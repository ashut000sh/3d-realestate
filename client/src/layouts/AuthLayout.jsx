// A photo at the left, one form at the right: Log in, Sign up, the code and Forgot password.
// Phones get a low band of the photo, so that the form is still on the first screen.
// <AuthLayout title="Log in" text="To save homes and book viewings.">{form}</AuthLayout>
import { Link } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import Logo from "../components/Logo.jsx";
import SidePicture, { WINDOWS } from "../components/SidePicture.jsx";
import { ROUTES } from "../constants/routes.js";

export default function AuthLayout({ title, text, children, footer }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)]">
      <SidePicture className="sticky top-0 h-dvh max-lg:hidden" />
      <div className="flex min-h-dvh flex-col">
        <header className="flex h-header items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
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
        </header>
        <img
          src={WINDOWS.src}
          srcSet={WINDOWS.srcSet}
          sizes="100vw"
          alt=""
          loading="lazy"
          className="h-32 w-full bg-subtle object-cover object-[50%_42%] sm:h-48 lg:hidden"
        />
        <main className="flex flex-1 flex-col items-center px-4 pt-8 pb-12 sm:justify-center sm:px-8">
          <div className="w-full max-w-md">
            <h1 className="page-title-sm">{title}</h1>
            {text && <p className="mt-3 text-muted">{text}</p>}
            <div className="mt-8">{children}</div>
            {footer && <p className="mt-8 border-t border-border pt-6">{footer}</p>}
          </div>
        </main>
      </div>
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
