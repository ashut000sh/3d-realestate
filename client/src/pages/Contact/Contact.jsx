// Screen:    Contact
// URL:       ROUTES.CONTACT  ("/contact"), ?topic= chooses what it is about (CONTACT_TOPIC)
// Job:       A message to the Aawas team, with or without an account. Calls CONTACT.SEND.
//            Admins read and answer them in the dashboard (AdminDashboard/ContactMessages.jsx).
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CONTACT, CONTACT_TOPIC_LABEL } from "@realestate/shared";
import Button from "../../components/Button.jsx";
import Icon from "../../components/Icon.jsx";
import Input, { Select, Textarea } from "../../components/Input.jsx";
import Notice from "../../components/Notice.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import ResultCard from "../../components/ResultCard.jsx";
import { ROUTES } from "../../constants/routes.js";
import { useAuth } from "../../hooks/useAuth.jsx";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { sendMessage } from "../../services/contact.service.js";
import { focusFirstError } from "../../utils/focusFirstError.js";

const FASTER = [
  {
    icon: "chat",
    title: "Questions about a home",
    text: "Open the listing and select “Message the seller” to ask the seller directly.",
    to: ROUTES.SEARCH,
    link: "Explore homes",
  },
  {
    icon: "flag",
    title: "Report a listing",
    text: "Select “Report this listing” on its page. Our team will review it.",
  },
  {
    icon: "info",
    title: "How Aawas works",
    text: "Answers about bookings, payments, 3D tours and listing a property.",
    to: ROUTES.HELP,
    link: "Open Help",
  },
];

export default function Contact() {
  usePageTitle("Contact");
  const { user, ready } = useAuth();
  const [sentTo, setSentTo] = useState(null);

  return (
    <main className="page">
      {sentTo ? (
        <ResultCard
          icon="check"
          tone="success"
          title="Message sent"
          text={`Thank you. Our team will reply by email to ${sentTo}.`}
          actions={
            <>
              <Button to={ROUTES.SEARCH}>Explore homes</Button>
              <Button variant="secondary" onClick={() => setSentTo(null)}>
                Write another message
              </Button>
            </>
          }
        />
      ) : (
        <>
          <PageHeader
            title="Contact us"
            text="Send a message to the Aawas team. We reply by email."
          />
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-6">
            {/* Once it is known who is logged in, the form starts with their name and email */}
            <ContactForm
              key={ready ? (user?.id ?? "guest") : "wait"}
              user={user}
              onSent={setSentTo}
            />
            <Faster />
          </div>
        </>
      )}
    </main>
  );
}

function ContactForm({ user, onSent }) {
  const [params] = useSearchParams();
  const asked = params.get("topic");
  const [form, setForm] = useState({
    fullName: user?.fullName ?? "",
    email: user?.email ?? "",
    topic: Object.hasOwn(CONTACT_TOPIC_LABEL, asked ?? "") ? asked : "",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  const field = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (event) => {
      setForm({ ...form, [name]: event.target.value });
      setErrors((e) => ({ ...e, [name]: undefined }));
    },
  });

  function validate() {
    const found = {};
    if (!form.fullName.trim()) found.fullName = "Enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      found.email = "Enter an email address like name@example.com";
    if (!form.topic) found.topic = "Choose a topic";
    if (!form.message.trim()) found.message = "Write your message";
    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const element = event.currentTarget;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(element);
    setSending(true);
    try {
      await sendMessage(form);
      onSent(form.email.trim());
    } catch (err) {
      setErrors({ form: err.message });
      setSending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-hero bg-surface p-5 shadow-soft ring-1 ring-ink/5 sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="Your name"
          autoComplete="name"
          maxLength={CONTACT.NAME_MAX_LENGTH}
          {...field("fullName")}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          maxLength={CONTACT.EMAIL_MAX_LENGTH}
          {...field("email")}
        />
      </div>
      <Select label="Topic" {...field("topic")}>
        <option value="" disabled>
          Choose one
        </option>
        {Object.entries(CONTACT_TOPIC_LABEL).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <Textarea
        label="Message"
        rows={6}
        maxLength={CONTACT.MESSAGE_MAX_LENGTH}
        hint={
          form.message
            ? `${form.message.length} of ${CONTACT.MESSAGE_MAX_LENGTH} characters`
            : "Please do not include passwords or payment codes."
        }
        {...field("message")}
      />
      {errors.form && <Notice tone="danger">{errors.form}</Notice>}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" variant="sun" size="lg" loading={sending} className="max-sm:w-full">
          Send message
        </Button>
        <p className="min-w-0 flex-1 basis-64 text-sm text-muted">
          We use your name and email only to answer you.{" "}
          <Link to={ROUTES.PRIVACY} className="link">
            Privacy
          </Link>
        </p>
      </div>
    </form>
  );
}

function Faster() {
  return (
    <aside aria-labelledby="faster-title" className="card self-start sm:p-8!">
      <h2 id="faster-title" className="text-xl font-semibold tracking-tight">
        Quick help
      </h2>
      <ul className="mt-2 divide-y divide-border">
        {FASTER.map((way) => (
          <li key={way.title} className="flex gap-4 py-5 last:pb-0">
            <Icon name={way.icon} className="mt-0.5 h-5 w-5 shrink-0 text-muted" />
            <div>
              <h3 className="font-semibold">{way.title}</h3>
              <p className="mt-1 text-muted">{way.text}</p>
              {way.to && (
                <Link to={way.to} className="link mt-1 inline-flex min-h-11 items-center">
                  {way.link}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
