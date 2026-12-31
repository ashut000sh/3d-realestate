// "Walk together": the panel in the 3D tour where one invites somebody, joins, follows, points and writes.
// <Together together={useTogether(...)} inviteCode={params.get("together")} link={address with the code}
//           name="Sita" following pointing low onStart onJoin onLeave onFollow onPoint onClose />
// name: what stands in the field at first. low: something else stands at the top of a phone (TourStatus)
import { useEffect, useRef, useState } from "react";
import { TOGETHER_LIMITS } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Input from "../../components/Input.jsx";
import ShareButton from "../../components/ShareButton.jsx";

export default function Together({
  together,
  inviteCode,
  link,
  title,
  name: firstName,
  following,
  pointing,
  low,
  onStart,
  onJoin,
  onLeave,
  onFollow,
  onPoint,
  onClose,
}) {
  const { status, you, people, messages, error } = together;
  const [name, setName] = useState(firstName);
  const partner = people.find((person) => person.id !== you);
  const on = status === "on" || status === "lost";
  // On a phone the room is more important than the messages: small as soon as both are there
  const [chosen, setChosen] = useState(null);
  const small = chosen ?? (Boolean(partner) && window.matchMedia("(max-width: 40rem)").matches);
  const newest = messages.at(-1);

  function submit(event) {
    event.preventDefault();
    if (!name.trim()) return;
    if (inviteCode) onJoin(name.trim());
    else onStart(name.trim());
  }

  const heading = !on
    ? "Walk through together"
    : status === "lost"
      ? "Connecting again…"
      : partner
        ? `With ${partner.name}`
        : "Waiting for your guest";

  return (
    <section
      data-together
      aria-label="Walk through together"
      className={`tour-panel absolute right-2 left-2 z-20 flex max-h-[min(30rem,calc(100dvh-20rem))] animate-fade-in flex-col sm:top-22 sm:right-auto sm:left-edge-4 sm:w-80 ${low ? "max-sm:top-34" : "max-sm:top-18"}`}
    >
      <div className="flex items-center gap-2 py-1 pr-1 pl-5">
        {on && (
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${partner && status === "on" ? "bg-brass" : "bg-white/30"}`}
          />
        )}
        <h2 role="status" className="min-w-0 flex-1 truncate font-semibold">
          {heading}
        </h2>
        {on ? (
          <PanelButton
            icon={small ? "chevronDown" : "minus"}
            label={small ? "Open the panel" : "Make the panel small"}
            onClick={() => setChosen(!small)}
          />
        ) : (
          <PanelButton icon="x" label="Close" onClick={onClose} />
        )}
      </div>

      {!on && (
        <form onSubmit={submit} className="overflow-y-auto px-5 pb-5">
          <p className="text-sm text-muted">
            {inviteCode
              ? "You are invited to look at this home together. You see each other in the rooms."
              : "Look at this home at the same time as your family or the seller, each on their own phone or computer. You see each other in the rooms."}
          </p>
          <Input
            label="Your name"
            name="together-name"
            autoComplete="given-name"
            maxLength={TOGETHER_LIMITS.NAME}
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={error}
            className="mt-4"
          />
          <Button
            type="submit"
            variant="sun"
            loading={status === "connecting"}
            disabled={!name.trim() || status === "connecting"}
            className="mt-4 w-full"
          >
            {inviteCode ? "Join" : "Get the link"}
          </Button>
        </form>
      )}

      {on && !partner && !small && (
        <div className="px-5 pb-5">
          <p className="text-sm text-muted">
            Send this link to one person. No account is needed. The link ends when you both leave.
          </p>
          <div className="mt-4 flex gap-2 *:first:flex-1">
            <ShareButton
              url={link}
              text={`Walk through this home with me: ${title}`}
              title="Walk through together"
              label="Send the link"
              variant="invite"
            />
            <Button variant="ghost" onClick={onLeave}>
              End
            </Button>
          </div>
        </div>
      )}

      {on && partner && (
        <div className="flex gap-2 px-3 pb-3">
          <Choice icon="walk" pressed={following} onClick={() => onFollow(!following)}>
            {following ? "Following" : "Follow"}
          </Choice>
          <Choice icon="pin" pressed={pointing} onClick={() => onPoint(!pointing)}>
            {pointing ? "Choose a place" : "Show a place"}
          </Choice>
        </div>
      )}
      {on && partner && small && newest && newest.from !== you && (
        <p role="status" className="truncate px-5 pb-3 text-sm">
          <span className="font-semibold text-brass">{newest.name}</span> {newest.text}
        </p>
      )}
      {on && partner && !small && (
        <Messages messages={messages} you={you} onSend={together.sendMessage} onLeave={onLeave} />
      )}
    </section>
  );
}

function PanelButton({ icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:text-text"
    >
      <Icon name={icon} />
    </button>
  );
}

function Choice({ icon, pressed, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-md px-2 text-sm font-medium whitespace-nowrap transition-colors ${
        pressed ? "bg-brass text-ink" : "bg-white/12 hover:bg-white/20"
      }`}
    >
      <Icon name={icon} className="h-5 w-5" />
      {children}
    </button>
  );
}

function Messages({ messages, you, onSend, onLeave }) {
  const [text, setText] = useState("");
  const list = useRef(null);
  // The newest message is always in sight
  useEffect(() => {
    list.current.scrollTop = list.current.scrollHeight;
  }, [messages.length]);

  function send(event) {
    event.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <>
      <div
        ref={list}
        role="log"
        aria-label="Messages"
        className="min-h-0 flex-1 overflow-y-auto border-t border-border px-5"
      >
        {messages.length === 0 && (
          <p className="py-3 text-sm text-muted">Messages stay here only while you walk.</p>
        )}
        {messages.map((message) => (
          <p key={message.key} className="py-1.5 text-sm break-words first:pt-3 last:pb-3">
            <span className={`font-semibold ${message.from === you ? "text-muted" : "text-brass"}`}>
              {message.from === you ? "You" : message.name}
            </span>{" "}
            {message.text}
          </p>
        ))}
      </div>
      <form onSubmit={send} className="flex items-center gap-1 border-t border-border p-2 pl-3">
        <input
          name="together-message"
          aria-label="Message"
          placeholder="Write a message"
          autoComplete="off"
          maxLength={TOGETHER_LIMITS.MESSAGE}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-11 min-w-0 flex-1 rounded-md bg-white/8 px-3 text-base placeholder:text-muted sm:text-sm"
        />
        <PanelButtonSend disabled={!text.trim()} />
        <Button variant="ghost" size="sm" onClick={onLeave} className="px-3">
          End
        </Button>
      </form>
    </>
  );
}

function PanelButtonSend({ disabled }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      aria-label="Send"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition-colors hover:text-brass disabled:text-control"
    >
      <Icon name="send" className="h-5 w-5" />
    </button>
  );
}
