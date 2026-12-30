// Right side of the messages: one conversation, the newest message at the bottom.
// thread: undefined while loading, { error } or { items, hasMore, loadingOlder }
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "../../components/Avatar.jsx";
import Button from "../../components/Button.jsx";
import EmptyState, { ErrorState } from "../../components/EmptyState.jsx";
import Icon from "../../components/Icon.jsx";
import { VerifiedBadge } from "../../components/TrustBadges.jsx";
import { ROUTES, buildRoute } from "../../constants/routes.js";
import { dayLabel, timeOf } from "./chatDates.js";
import ThreadSkeleton from "./ThreadSkeleton.jsx";

const MAX_LENGTH = 2000; // the server refuses longer messages

function Message({ message, mine, from }) {
  return (
    <li className={`flex ${mine ? "justify-end" : ""}`}>
      <div
        className={`max-w-[85%] rounded-card px-4 py-3 shadow-soft sm:max-w-[34rem] ${
          mine ? "rounded-br-sm bg-primary text-on-ink" : "rounded-bl-sm bg-surface"
        }`}
      >
        <span className="sr-only">{from}: </span>
        <p className="wrap-anywhere whitespace-pre-wrap">{message.body}</p>
        <p className={`mt-1 text-right text-xs ${mine ? "text-on-ink/75" : "text-muted"}`}>
          {timeOf(message.createdAt)}
        </p>
      </div>
    </li>
  );
}

function Header({ conversation, onBack }) {
  const { otherUser, listing } = conversation;
  const backRef = useRef(null);
  const nameRef = useRef(null);

  // On phones the list is gone now, and with it the button that was pressed: go on from here.
  // (The back button only shows on phones, so there offsetParent is set.)
  useEffect(() => {
    if (backRef.current.offsetParent) nameRef.current.focus();
  }, []);

  return (
    <header className="flex min-h-20 items-center gap-3 px-4 py-3 lg:gap-4 lg:px-8 lg:py-4">
      <button
        ref={backRef}
        type="button"
        onClick={onBack}
        aria-label="Back to all messages"
        className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background hover:bg-subtle md:hidden"
      >
        <Icon name="arrowLeft" />
      </button>
      <Avatar name={otherUser.fullName} size="lg" className="max-sm:hidden" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 ref={nameRef} tabIndex={-1} className="truncate text-lg font-semibold outline-none">
            {otherUser.fullName}
          </h2>
          {otherUser.sellerVerified && <VerifiedBadge kind="seller" />}
          {otherUser.emailVerified && <VerifiedBadge kind="email" className="max-sm:hidden" />}
        </div>
        <p className="flex gap-1 text-sm text-muted">
          About
          <Link
            to={buildRoute(ROUTES.LISTING, { id: listing.id })}
            className="link -my-3 truncate py-3"
          >
            {listing.title}
          </Link>
        </p>
      </div>
    </header>
  );
}

function Composer({ connected, offline, onSend, onTyping }) {
  const [draft, setDraft] = useState("");
  const left = MAX_LENGTH - draft.length;

  function submit(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !connected) return;
    onSend(body);
    setDraft("");
  }

  return (
    <form onSubmit={submit} className="p-2 pb-edge-2 sm:p-3 lg:p-4">
      {offline && (
        <p role="status" className="mb-2 flex items-center gap-2 px-2 text-sm text-warning">
          <Icon name="alert" className="h-4 w-4" />
          No connection. You can send your message once you are back online.
        </p>
      )}
      <div className="flex items-end gap-2 rounded-card bg-background p-1.5 ring-1 ring-control transition-shadow has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-primary">
        <textarea
          rows={1}
          maxLength={MAX_LENGTH}
          aria-label="Message"
          placeholder="Write a message"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            onTyping();
          }}
          // Enter sends, Shift and Enter start a new line. While a Nepali keyboard is still
          // putting a word together, Enter only finishes the word.
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
          }}
          className="field-sizing-content max-h-36 min-h-12 flex-1 resize-none bg-transparent px-3 py-3 leading-normal outline-none placeholder:text-muted"
        />
        <Button type="submit" disabled={!draft.trim() || !connected}>
          <Icon name="send" /> <span className="max-sm:sr-only">Send</span>
        </Button>
      </div>
      {left < 200 && <p className="mt-2 px-2 text-sm text-muted">{left} characters left</p>}
    </form>
  );
}

// The messages of one day belong together: [{ day: "Today", items: [...] }]
function byDay(messages) {
  const days = [];
  messages.forEach((message) => {
    const day = dayLabel(message.createdAt);
    if (days.at(-1)?.day !== day) days.push({ day, items: [] });
    days.at(-1).items.push(message);
  });
  return days;
}

export default function Thread({
  conversation,
  thread,
  myId,
  typing,
  connected,
  offline,
  onSend,
  onTyping,
  onLoadOlder,
  onRetry,
  onBack,
}) {
  const boxRef = useRef(null);
  const heightRef = useRef(0);
  const firstName = conversation.otherUser.fullName.split(" ")[0];
  const items = thread?.items;
  const oldest = items?.[0]?.id;
  const newest = items?.at(-1)?.id;

  // Older messages came in above: stay at the one that was being read
  useLayoutEffect(() => {
    const box = boxRef.current;
    box.scrollTop += box.scrollHeight - heightRef.current;
    heightRef.current = box.scrollHeight;
  }, [oldest]);
  // A new message: go to it
  useLayoutEffect(() => {
    const box = boxRef.current;
    box.scrollTop = box.scrollHeight;
    heightRef.current = box.scrollHeight;
  }, [newest]);

  return (
    <div className="flex h-full flex-col">
      <Header conversation={conversation} onBack={onBack} />

      <div
        ref={boxRef}
        role="log"
        tabIndex={0}
        aria-label={`Messages with ${conversation.otherUser.fullName}`}
        className="mx-2 min-h-0 flex-1 overflow-y-auto rounded-card bg-background p-3 -outline-offset-2 [overflow-anchor:none] sm:mx-3 sm:px-6 lg:mx-4 lg:px-8"
      >
        {!thread && <ThreadSkeleton />}
        {thread?.error && (
          <ErrorState
            plain
            title="These messages could not be loaded"
            text={thread.error}
            onRetry={onRetry}
          />
        )}
        {thread?.hasMore && (
          <div className="mb-4 text-center">
            <Button
              variant="secondary"
              size="sm"
              onClick={onLoadOlder}
              loading={thread.loadingOlder}
            >
              Show earlier messages
            </Button>
          </div>
        )}
        {items?.length === 0 && (
          <EmptyState
            plain
            icon="chat"
            title={`Message ${firstName}`}
            text={`Ask anything about ${conversation.listing.title}.`}
          />
        )}
        {byDay(items ?? []).map(({ day, items: messages }) => (
          <section key={day}>
            <h3 className="mx-auto my-5 w-fit rounded-full bg-ink/6 px-3 py-1 text-sm font-medium text-muted">
              {day}
            </h3>
            <ul className="space-y-2">
              {messages.map((message) => {
                const mine = message.senderId === myId;
                return (
                  <Message
                    key={message.id}
                    message={message}
                    mine={mine}
                    from={mine ? "You" : firstName}
                  />
                );
              })}
            </ul>
          </section>
        ))}
        {/* Always there, so that the messages don't jump when it shows */}
        <p role="status" className="mt-2 h-5 text-sm text-muted">
          {typing && `${firstName} is writing…`}
        </p>
      </div>

      <Composer connected={connected} offline={offline} onSend={onSend} onTyping={onTyping} />
    </div>
  );
}
