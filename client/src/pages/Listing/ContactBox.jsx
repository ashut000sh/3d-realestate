// The card beside the description: the price, "Book a viewing", everything else you can do, who
// offers the home and how many people are interested. On computers it stays in view.
// The MainAction ("Book a viewing") also stands in the bar that stays in view: SectionBar on
// computers once the card is gone, BookingBar on phones and tablets, where the card has none.
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LISTING_STATUS, MARKET_STATUSES } from "@realestate/shared";
import Avatar from "../../components/Avatar.jsx";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Notice from "../../components/Notice.jsx";
import { VerifiedBadge } from "../../components/TrustBadges.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useToast } from "../../hooks/useToast.jsx";
import { tokenStore } from "../../services/api.js";
import { startConversation } from "../../services/chat.service.js";
import { bookLabel } from "../../utils/bookLabel.js";
import { priceParts } from "../../utils/formatPrice.js";
import { addToCompare, getCompareIds, onCompareChange } from "../Compare/compareStore.js";
import Interest from "./Interest.jsx";
import { PriceBlock } from "./KeyFacts.jsx";
import ReportDialog from "./ReportDialog.jsx";

export default function ContactBox({ listing, isOwner }) {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [chatBusy, setChatBusy] = useState(false);
  const [notice, setNotice] = useState(""); // a problem with the message or compare button
  const [inCompare, setInCompare] = useState(false);
  const [reporting, setReporting] = useState(false); // "Report this listing" pop-up open
  const [reported, setReported] = useState(false); // reported during this visit
  const { id, seller } = listing;
  const live = listing.status === LISTING_STATUS.LIVE;
  // A home that nobody confirmed can still be asked about; a paused or sold one can't
  const canAsk = live || listing.status === LISTING_STATUS.UNCONFIRMED;

  // Keep the compare button right, even if the choice changed on another page or tab
  useEffect(() => {
    const check = () => setInCompare(getCompareIds().includes(id));
    check();
    return onCompareChange(check);
  }, [id]);

  // Messages and reports need an account. After the login you come back to this listing.
  const goToLogin = () =>
    navigate(ROUTES.LOGIN, { state: { from: location.pathname + location.search } });

  async function handleChat() {
    if (!tokenStore.get()) return goToLogin();
    setChatBusy(true);
    setNotice("");
    try {
      const conversation = await startConversation(id);
      navigate(`${ROUTES.CHAT}?c=${conversation.id}`);
    } catch (err) {
      if (err.status === 401) goToLogin();
      else setNotice(err.message);
    } finally {
      setChatBusy(false);
    }
  }

  function handleCompare() {
    const result = addToCompare(id);
    setNotice(result.ok ? "" : result.error);
  }

  return (
    <div className="rounded-hero bg-surface p-5 shadow-raise ring-1 ring-ink/5 sm:p-6">
      <PriceBlock listing={listing} className="mb-5 max-lg:hidden" />
      {/* Two buttons fit beside each other on tablets */}
      <div className="grid gap-2.5 sm:max-lg:grid-cols-2">
        <MainAction
          listing={listing}
          isOwner={isOwner}
          variant="sun"
          size="lg"
          className="max-lg:hidden"
        />
        {isOwner ? (
          <p className="text-muted sm:max-lg:col-span-2">
            This is your own listing. Other people see the booking and message buttons here.
            {!live && " You can share it once it is live."}
          </p>
        ) : (
          canAsk && (
            <Button variant="secondary" onClick={handleChat} loading={chatBusy}>
              <Icon name="chat" /> Message the seller
            </Button>
          )
        )}
        {!live ? null : inCompare ? (
          <Button to={ROUTES.COMPARE} variant="secondary">
            <Icon name="check" className="h-5 w-5 text-success" /> Added, view comparison
          </Button>
        ) : (
          <Button variant="secondary" onClick={handleCompare}>
            <Icon name="compare" /> Add to compare
          </Button>
        )}
        {notice && (
          <Notice tone="warning" className="sm:max-lg:col-span-2">
            {notice}
          </Notice>
        )}
      </div>

      {seller && (
        <div className="mt-5 flex items-start gap-4 border-t border-border pt-5">
          <Avatar name={seller.fullName} size="lg" />
          <div className="min-w-0">
            <p className="text-sm text-muted">Listed by</p>
            <p className="text-lg font-semibold tracking-tight">{seller.fullName}</p>
            {(seller.verified || seller.emailVerified) && (
              <div className="mt-2 flex flex-wrap gap-2">
                {seller.verified && <VerifiedBadge kind="seller" />}
                {seller.emailVerified && <VerifiedBadge kind="email" />}
              </div>
            )}
          </div>
        </div>
      )}

      {live && <Interest listing={listing} className="mt-5 border-t border-border pt-5" />}

      {/* Wrong or fake listings go to the admin team */}
      {!isOwner &&
        live &&
        (reported ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <Icon name="check" className="h-4 w-4" /> You reported this listing. Our team will check
            it.
          </p>
        ) : (
          <button
            type="button"
            onClick={() => (tokenStore.get() ? setReporting(true) : goToLogin())}
            className="mt-3 -mb-2 inline-flex h-11 items-center gap-2 rounded-md text-sm font-medium text-muted underline-offset-4 hover:text-danger hover:underline"
          >
            <Icon name="flag" className="h-4 w-4" /> Report this listing
          </button>
        ))}

      {reporting && (
        <ReportDialog
          listing={listing}
          onClose={() => setReporting(false)}
          onSent={() => {
            setReporting(false);
            setReported(true);
            toast("Report sent. Our team will check this listing.");
          }}
        />
      )}
    </div>
  );
}

// The page's one main button
export function MainAction({ listing, isOwner, ...button }) {
  if (isOwner) {
    return (
      <Button to={ROUTES.MY_LISTINGS} {...button}>
        Manage listing
      </Button>
    );
  }
  return MARKET_STATUSES.includes(listing.status) && listing.status !== LISTING_STATUS.LIVE ? (
    <Button to={ROUTES.SEARCH} {...button}>
      Explore other homes
    </Button>
  ) : (
    <Button to={buildRoute(ROUTES.BOOKING, { id: listing.id })} {...button}>
      {bookLabel(listing)}
    </Button>
  );
}

// Phones and tablets: the price and the main button stay at the bottom of the screen
export function BookingBar({ listing, isOwner }) {
  const { amount, period } = priceParts(listing.price, listing.type);
  return (
    <div className="pointer-events-none sticky bottom-0 z-30 mt-section px-2 pb-edge-2 sm:px-3 lg:hidden">
      <div className="pointer-events-auto flex items-center justify-between gap-4 rounded-card bg-void p-2 pl-5 text-white shadow-lift">
        <p className="min-w-0 text-lg leading-6 font-semibold tabular-nums">
          <span className="whitespace-nowrap">{amount}</span>
          <span className="inline-block pl-1 text-sm font-normal text-white/75">{period}</span>
        </p>
        <MainAction listing={listing} isOwner={isOwner} variant="sun" />
      </div>
    </div>
  );
}
