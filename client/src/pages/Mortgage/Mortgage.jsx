// Screen:    Mortgage (home loan calculator)
// URL:       ROUTES.MORTGAGE  ("/mortgage", optional ?price=9500000)
// Job:       The home loan calculator on its own page, for anyone. Public, nothing is saved.
//            For-sale listings show the same calculator with their price filled in.
import { useSearchParams } from "react-router-dom";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import MortgageCalculator from "../../components/MortgageCalculator.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";

export default function Mortgage() {
  const [searchParams] = useSearchParams();
  const fromUrl = Number(searchParams.get("price"));
  const initialPrice = Number.isFinite(fromUrl) && fromUrl > 0 ? fromUrl : "";

  usePageTitle("Home loan calculator");

  return (
    <main className="page mx-auto max-w-3xl space-y-6">
      <p className="eyebrow">Plan your budget</p>
      <MortgageCalculator initialPrice={initialPrice} headingLevel="h1" />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-5 py-4 ring-1 ring-border">
        <p className="text-sm text-muted">Found a budget that works? See homes for sale.</p>
        <Button to={`${ROUTES.SEARCH}?type=sale`} variant="secondary" size="sm">
          <Icon name="search" className="h-4 w-4" /> Homes for sale
        </Button>
      </div>
    </main>
  );
}
