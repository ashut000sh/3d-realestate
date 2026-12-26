// Messages from the Contact page, for the admin dashboard (API.CONTACT). The answer goes by email from
// the admin's own email program, then the message is marked as answered.
import { useState } from "react";
import { CONTACT_TOPIC_LABEL } from "@realestate/shared";
import Badge from "../../components/Badge.jsx";
import Button, { buttonClass } from "../../components/Button.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import { Skeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getMessages, markAnswered } from "../../services/contact.service.js";
import { momentDay } from "../../utils/dates.js";

const TABS = [
  { value: "waiting", label: "To answer" },
  { value: "answered", label: "Answered" },
];

const answerLink = ({ email, topic }) =>
  `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Your message to Aawas: ${CONTACT_TOPIC_LABEL[topic]}`)}`;

function Message({ message, busy, onAnswered }) {
  const waiting = !message.answeredAt;
  return (
    <li className="rounded-card bg-surface p-4 shadow-soft ring-1 ring-ink/5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h2 className="text-xl font-semibold tracking-tight">
          {CONTACT_TOPIC_LABEL[message.topic] ?? message.topic}
        </h2>
        {message.userId && <Badge>Has an account</Badge>}
      </div>
      <p className="mt-4 rounded-photo bg-background p-4 wrap-anywhere whitespace-pre-line">
        {message.message}
      </p>
      <p className="mt-4 text-sm wrap-anywhere text-muted">
        Sent by {message.fullName} ({message.email}) on {momentDay(message.createdAt)}.
        {message.answeredAt &&
          ` Answered on ${momentDay(message.answeredAt)}${message.answeredBy ? ` by ${message.answeredBy}` : ""}.`}
      </p>
      {waiting && (
        <div className="mt-5 flex flex-wrap gap-2">
          <a href={answerLink(message)} className={buttonClass({ size: "sm" })}>
            Answer by email
          </a>
          <Button size="sm" variant="secondary" onClick={onAnswered} loading={busy}>
            Mark as answered
          </Button>
        </div>
      )}
    </li>
  );
}

export default function ContactMessages({ tab, onTab }) {
  usePageTitle("Contact messages");
  const toast = useToast();
  const status = tab === "answered" ? "answered" : "waiting";
  const messages = useLoad(() => getMessages(status), status);
  const [busyId, setBusyId] = useState(null);

  async function handleAnswered(message) {
    setBusyId(message.id);
    try {
      await markAnswered(message.id);
      messages.setData((items) => items.filter(({ id }) => id !== message.id));
      toast("Marked as answered.");
    } catch (err) {
      toast(err.message, { tone: "error" });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Contact messages"
        text="What people wrote to the team on the Contact page."
      />
      <Tabs id="messages" label="Messages" value={status} onChange={onTab} items={TABS} />
      <div {...tabPanel("messages", status)} className="mt-5">
        <LoadState
          of={messages}
          errorTitle="The messages could not be loaded"
          waiting={<Skeleton className="h-52 rounded-card" />}
          empty={
            <EmptyState
              icon="mail"
              title={status === "waiting" ? "No messages to answer" : "No messages answered yet"}
              text={
                status === "waiting"
                  ? "When someone writes to the team, it shows here."
                  : "Messages that you mark as answered are kept here."
              }
            />
          }
        >
          {(items) => (
            <ul className="space-y-4">
              {items.map((message) => (
                <Message
                  key={message.id}
                  message={message}
                  busy={busyId === message.id}
                  onAnswered={() => handleAnswered(message)}
                />
              ))}
            </ul>
          )}
        </LoadState>
      </div>
    </>
  );
}
