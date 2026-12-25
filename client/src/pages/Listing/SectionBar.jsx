// Computers: the bar that takes the header's place once the title is gone, with links to the parts of
// the page. The price and the main button join it when the card that shows them is gone too.
// Phones and tablets have the BookingBar at the bottom instead (ContactBox.jsx).
// <SectionBar sections={[{ id: "about", label: "Description" }]} titleRef={ref} cardRef={ref}
//             price="Rs. ...">button</SectionBar>
import { useEffect, useState } from "react";

// The part that fills the middle of the window, and whether the title and the card with the price
// have gone past the top of it
function useReading(sections, titleRef, cardRef) {
  const [current, setCurrent] = useState(null);
  const [past, setPast] = useState(false);
  const [cardPast, setCardPast] = useState(false);
  const ids = sections.map((s) => s.id).join(",");

  useEffect(() => {
    const middle = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setCurrent(entry.target.id);
          else setCurrent((id) => (id === entry.target.id ? null : id));
        });
      },
      { rootMargin: "-35% 0px -64% 0px" },
    );
    ids.split(",").forEach((id) => {
      const part = document.getElementById(id);
      if (part) middle.observe(part);
    });
    const above = ([entry]) => !entry.isIntersecting && entry.boundingClientRect.top < 0;
    const title = new IntersectionObserver((entries) => setPast(above(entries)));
    const card = new IntersectionObserver((entries) => setCardPast(above(entries)));
    if (titleRef.current) title.observe(titleRef.current);
    if (cardRef.current) card.observe(cardRef.current);
    return () => {
      middle.disconnect();
      title.disconnect();
      card.disconnect();
    };
  }, [ids, titleRef, cardRef]);

  return { current, past, cardPast };
}

export default function SectionBar({ sections, titleRef, cardRef, price, children }) {
  const { current, past, cardPast } = useReading(sections, titleRef, cardRef);
  return (
    <div
      inert={!past}
      className={`pointer-events-none fixed inset-x-0 top-0 z-30 px-4 pt-3 transition duration-300 max-lg:hidden ${
        past ? "" : "-translate-y-full opacity-0"
      }`}
    >
      <div className="nav-dark pointer-events-auto mx-auto flex h-16 max-w-[104rem] items-center gap-4 rounded-card pr-2.5 pl-2.5 ring-1">
        <nav aria-label="On this page">
          <ul className="flex gap-1">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={current === section.id ? "true" : undefined}
                  className={`flex h-11 items-center rounded-md px-3.5 font-medium whitespace-nowrap transition-colors ${
                    current === section.id
                      ? "bg-primary-soft text-primary"
                      : "text-text hover:bg-subtle"
                  }`}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div
          inert={!cardPast}
          className={`ml-auto flex items-center gap-4 transition-opacity ${cardPast ? "" : "opacity-0"}`}
        >
          <p className="text-lg font-semibold whitespace-nowrap tabular-nums">{price}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
