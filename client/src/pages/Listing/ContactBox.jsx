// The box beside the listing: who offers it, "Book a viewing" and everything else you can do.
// It stays in view while scrolling on laptops. On phones, BookingBar keeps the main button there.
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LISTING_STATUS } from "@realestate/shared";
import Avatar from "../../components/Avatar.jsx";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Notice from "../../components/Notice.jsx";
import SaveButton from "../../components/SaveButton.jsx";
import ShareButton from "../../components/ShareButton.jsx";
import { VerifiedBadge } from "../../components/TrustBadges.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { useToast } from "../../hooks/useToast.jsx";
import { tokenStore } from "../../services/api.js";
import { startConversation } from "../../services/chat.service.js";
import { bookLabel } from "../../utils/bookLabel.js";
import { priceParts } from "../../utils/formatPrice.js";
import { shareLink, shareText } from "../../utils/shareLink.js";
import { addToCompare, getCompareIds, onCompareChange } from "../Compare/compareStore.js";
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
    <div className="card space-y-4">
      {seller && (
        <div className="flex items-start gap-3">
          <Avatar name={seller.fullName} />
          <div className="min-w-0">
            <p className="text-sm text-muted">Listed by</p>
            <p className="font-semibold">{seller.fullName}</p>
            {(seller.verified || seller.emailVerified) && (
              <div className="mt-2 flex flex-wrap gap-2">
                {seller.verified && <VerifiedBadge kind="seller" tipAlign="end" />}
                {seller.emailVerified && <VerifiedBadge kind="email" />}
              </div>
            )}
          </div>
        </div>
      )}

      {isOwner ? (
        <>
          <Button to={ROUTES.MY_LISTINGS} className="w-full">
            Manage in My listings
          </Button>
          <p className="text-sm text-muted">
            This is your own listing. Other people see the booking and message buttons here.
          </p>
        </>
      ) : (
        <>
          <Button to={buildRoute(ROUTES.BOOKING, { id })} className="w-full">
            <Icon name="calendar" /> {bookLabel(listing)}
          </Button>
          <Button variant="secondary" className="w-full" onClick={handleChat} loading={chatBusy}>
            {!chatBusy && <Icon name="chat" />} Message the seller
          </Button>
        </>
      )}
      {listing.tourUrl && (
        <Button to={buildRoute(ROUTES.TOUR, { id })} variant="secondary" className="w-full">
          <Icon name="cube" /> Open 3D tour
        </Button>
      )}
      {!listing.tourUrl && (
        <p className="text-sm text-muted">There is no 3D tour of this home yet.</p>
      )}

      {notice && <Notice tone="warning">{notice}</Notice>}

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        {live && !isOwner && (
          <SaveButton listingId={id} variant="labelled" className="flex-1 basis-28" />
        )}
        {/* Live homes only, because the preview page (/share/...) only shows live homes */}
        {live && (
          <ShareButton
            url={shareLink(id)}
            text={shareText(listing)}
            title={listing.title}
            className="flex-1 basis-28"
          />
        )}
        {inCompare ? (
          <Button to={ROUTES.COMPARE} variant="secondary" className="w-full">
            <Icon name="check" className="h-5 w-5 text-success" /> Added, view comparison
          </Button>
        ) : (
          <Button variant="secondary" onClick={handleCompare} className="w-full">
            <Icon name="compare" /> Add to compare
          </Button>
        )}
        {isOwner && !live && (
          <p className="w-full text-sm text-muted">You can share this listing once it is live.</p>
        )}
      </div>

      {/* Wrong or fake listings go to the admin team */}
      {!isOwner &&
        live &&
        (reported ? (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Icon name="check" className="h-4 w-4" /> You reported this listing. Our team will check
            it.
          </p>
        ) : (
          <button
            type="button"
            onClick={() => (tokenStore.get() ? setReporting(true) : goToLogin())}
            className="-my-2 inline-flex h-11 items-center gap-2 rounded-md text-sm font-medium text-muted underline-offset-4 hover:text-danger hover:underline"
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

// Phones and tablets: the price and the main button stay at the bottom of the screen
export function BookingBar({ listing }) {
  const { amount, period } = priceParts(listing.price, listing.type);
  return (
    <div className="sticky bottom-0 z-30 -mx-4 flex items-center justify-between gap-4 border-t border-border bg-surface px-4 pt-3 pb-edge-3 sm:-mx-6 sm:px-6 lg:hidden">
      <p className="min-w-0 font-semibold tabular-nums">
        {amount}
        <span className="text-sm font-normal text-muted">{period}</span>
      </p>
      <Button to={buildRoute(ROUTES.BOOKING, { id: listing.id })}>{bookLabel(listing)}</Button>
    </div>
  );
}
