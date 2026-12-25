// The house at one side, one form at the other: Log in, Sign up, the code and Forgot password.
// The picture shows the house at the time of day it is in Nepal now. Phones get a low band of it, so
// that the form is still on the first screen. The logo and the way back float on frosted glass, as in
// the header of the site: on phones over the picture, on computers above the form.
// <AuthLayout title="Log in" text="To save homes and book viewings.">{form}</AuthLayout>
import { useState } from "react";
import { Link } from "react-router-dom";
import { HouseStill } from "../components/HouseCover.jsx";
import SampleNote from "../components/SampleNote.jsx";
import Icon from "../components/Icon.jsx";
import Logo from "../components/Logo.jsx";
import { ROUTES } from "../constants/routes.js";
import { nowInNepal } from "../utils/daytime.js";

export default function AuthLayout({ title, text, children, footer }) {
  const [{ clock }] = useState(() => nowInNepal());
  return (
    <div className="relative flex min-h-dvh flex-col bg-surface lg:grid lg:grid-cols-2">
      <figure className="relative isolate m-2 h-56 shrink-0 overflow-hidden rounded-[2.5rem] bg-void text-white sm:h-72 lg:sticky lg:top-3 lg:m-3 lg:mr-0 lg:h-[calc(100dvh-1.5rem)]">
        <HouseStill />
        <figcaption className="glass absolute bottom-4 left-4 flex max-w-sm flex-wrap items-baseline gap-x-3 px-5 py-4 text-sm max-lg:hidden">
          <span className="text-lg font-semibold text-sun tabular-nums">{clock}</span>
          <span className="font-medium">in Nepal now</span>
        </figcaption>
      </figure>
      <div className="flex flex-1 flex-col">
        <header className="z-10 flex items-center justify-between gap-3 px-4 pt-4 max-lg:absolute max-lg:inset-x-0 max-lg:top-0 lg:px-8 lg:pt-3">
          <Link
            to={ROUTES.HOME}
            aria-label="Aawas home"
            className="ios-glass isolate flex h-13 items-center pr-5 pl-2.5 lg:h-14"
          >
            <Logo />
          </Link>
          <Link
            to={ROUTES.HOME}
            className="ios-glass isolate flex h-13 items-center gap-1.5 pr-5 pl-4 font-medium transition-transform active:scale-[0.98] lg:h-14"
          >
            <Icon name="chevronLeft" className="h-5 w-5" /> Back
          </Link>
        </header>
        <main className="flex flex-1 flex-col items-center px-4 pt-8 pb-12 sm:justify-center sm:px-8">
          <div className="w-full max-w-md animate-arrive">
            <h1 className="page-title">{title}</h1>
            {text && <p className="mt-3 text-lg text-muted">{text}</p>}
            <div className="mt-8">{children}</div>
            {footer && <p className="mt-8 rounded-photo bg-subtle px-5 py-4">{footer}</p>}
            <SampleNote className="mt-6 text-muted" />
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
      <p role="status" className="flex items-center gap-4 text-lg">
        <span className="flex h-14 w-14 shrink-0 animate-pop items-center justify-center rounded-card bg-success text-on-ink">
          <Icon name="check" className="h-7 w-7" />
        </span>
        {text}
      </p>
    </AuthLayout>
  );
}
