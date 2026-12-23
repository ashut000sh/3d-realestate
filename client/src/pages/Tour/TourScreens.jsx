// The full screens around a tour: while it loads, and when there is nothing to show.
import Logo from "../../components/Logo.jsx";
import ResultCard from "../../components/ResultCard.jsx";

// <TourLoading label="Loading the 3D tour" progress={45} sample />   (progress left out = unknown)
export function TourLoading({ label, progress, sample, dark = false }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background p-6 text-center text-text">
      <Logo markOnly tone={dark ? "light" : "dark"} size={48} />
      <p role="status" className="mt-6 font-medium">
        {label}…
      </p>
      {progress === undefined ? (
        <span
          aria-hidden="true"
          className="mt-4 h-6 w-6 animate-spin rounded-full border-2 border-border border-t-text"
        />
      ) : (
        <>
          <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="mt-4 h-1 w-56 overflow-hidden rounded-full bg-border"
          >
            <div
              className="h-full bg-primary transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-muted tabular-nums">{progress}%</p>
        </>
      )}
      {sample && (
        <p className="mt-6 max-w-sm text-sm text-muted">
          This is a sample tour made for demonstration. It is not a scan of a real property.
        </p>
      )}
    </div>
  );
}

// No tour yet, a wrong link, or a file that can't be opened
export function TourProblem({ icon = "alert", title, text, action }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-4">
      <ResultCard icon={icon} title={title} text={text} actions={action} />
    </main>
  );
}
