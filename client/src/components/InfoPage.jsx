// A page to read: Help and Privacy. On computers the list of its parts stays beside the text.
// <InfoPage title="Privacy" text="Information we store and why." parts={[{ id: "keep", title: "Information we store", body: <p>..</p> }]}>
//   {something below the text}
// </InfoPage>
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { usePageTitle } from "../hooks/usePageTitle.js";
import PageHeader from "./PageHeader.jsx";

export default function InfoPage({ title, text, parts, children }) {
  usePageTitle(title);
  const { hash } = useLocation();
  // A link to one part (/help#sellers): the browser looked for it before the page was there
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <main className="page">
      <PageHeader title={title} text={text} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-16 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="max-lg:hidden">
          <ul className="sticky top-28 -ml-3">
            {parts.map((part) => (
              <li key={part.id}>
                <a
                  href={`#${part.id}`}
                  className="flex min-h-10 items-center rounded-md px-3 text-muted transition-colors hover:bg-subtle hover:text-text"
                >
                  {part.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-3xl">
          <div className="space-y-12">
            {parts.map((part) => (
              <section
                key={part.id}
                id={part.id}
                aria-labelledby={`${part.id}-title`}
                className="scroll-mt-28"
              >
                <h2 id={`${part.id}-title`} className="section-title">
                  {part.title}
                </h2>
                <div className="mt-4 space-y-4">{part.body}</div>
              </section>
            ))}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
