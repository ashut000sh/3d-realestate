// Screen:    Mortgage (home loan calculator)
// URL:       ROUTES.MORTGAGE  ("/mortgage", optional ?price=9500000)
// Job:       The home loan calculator on its own page, for anyone. Public, nothing is saved.
//            For-sale listings show the same calculator with their price filled in.
import { useSearchParams } from "react-router-dom";
import Button from "../../components/Button.jsx";
import MortgageCalculator from "../../components/MortgageCalculator.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import { ROUTES } from "../../constants/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";

export default function Mortgage() {
  const [searchParams] = useSearchParams();
  const fromUrl = Number(searchParams.get("price"));
  const initialPrice = Number.isFinite(fromUrl) && fromUrl > 0 ? fromUrl : "";

  usePageTitle("Home loan calculator");

  return (
    <main className="page">
      <PageHeader
        title="Home loan calculator"
        text="What you would pay each month with a bank loan. You can change every number."
        actions={
          <Button to={`${ROUTES.SEARCH}?type=sale`} variant="secondary">
            See homes for sale
          </Button>
        }
      />
      <MortgageCalculator initialPrice={initialPrice} title={null} />
    </main>
  );
}
