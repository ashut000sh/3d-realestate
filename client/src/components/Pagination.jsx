// Page numbers under a long list. Shows nothing when there is only one page.
// <Pagination page={2} totalPages={9} onChange={goToPage} />
// The current page wears the same green line as the chosen tab.
import Button from "./Button.jsx";
import Icon from "./Icon.jsx";

// 1 … 4 5 6 … 9: the first, the last and the neighbours of the current page
function pagesToShow(page, totalPages) {
  const near = [1, page - 1, page, page + 1, totalPages];
  const pages = [...new Set(near)].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  return pages.flatMap((p, i) => {
    const gap = p - (pages[i - 1] ?? 0);
    if (gap === 2) return [p - 1, p]; // a single missing page: show it instead of dots
    return gap > 2 ? [`gap-${p}`, p] : [p];
  });
}

export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between gap-2 border-t border-border pt-6"
    >
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <Icon name="chevronLeft" className="h-5 w-5" /> Previous
      </Button>
      <p className="text-sm text-muted sm:hidden">
        Page {page} of {totalPages}
      </p>
      <ul className="flex items-center gap-1 max-sm:hidden">
        {pagesToShow(page, totalPages).map((p) =>
          typeof p === "string" ? (
            <li key={p} aria-hidden="true" className="px-2 text-muted">
              …
            </li>
          ) : (
            <li key={p}>
              <button
                type="button"
                aria-label={`Page ${p}`}
                aria-current={p === page ? "page" : undefined}
                onClick={() => onChange(p)}
                className={`flex h-12 min-w-11 items-center justify-center border-y-2 border-t-transparent px-2 font-medium tabular-nums transition-colors ${
                  p === page
                    ? "border-b-primary text-primary"
                    : "border-b-transparent text-muted hover:border-b-control hover:text-text"
                }`}
              >
                {p}
              </button>
            </li>
          ),
        )}
      </ul>
      <Button variant="secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next <Icon name="chevronRight" className="h-5 w-5" />
      </Button>
    </nav>
  );
}
