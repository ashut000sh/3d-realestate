// Computers: the bar under the title. It stays at the top of the window while the page scrolls, with
// links to the parts of the page and the main button. The price joins it once the title is gone.
// Phones and tablets have the BookingBar at the bottom instead (ContactBox.jsx).
// <SectionBar sections={[{ id: "about", label: "Description" }]} priceFrom={ref} price="Rs. ...">button</SectionBar>
import { useEffect, useState } from "react";

// The part that fills the middle of the window, and whether the title row is out of sight
function useReading(sections, titleRef) {
  const [current, setCurrent] = useState(null);
  const [past, setPast] = useState(false);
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
    const title = new IntersectionObserver(([entry]) => setPast(!entry.isIntersecting));
    if (titleRef.current) title.observe(titleRef.current);
    return () => {
      middle.disconnect();
      title.disconnect();
    };
  }, [ids, titleRef]);

  return { current, past };
}

export default function SectionBar({ sections, titleRef, price, children }) {
  const { current, past } = useReading(sections, titleRef);
  return (
    <div className="sticky top-0 z-30 border-y border-border bg-surface max-lg:hidden">
      <div className="wrap flex h-18 items-center gap-8">
        <nav aria-label="On this page" className="-ml-3 h-full">
          <ul className="flex h-full">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={current === section.id ? "true" : undefined}
                  className={`relative flex h-full items-center px-3 font-medium transition-colors after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 ${
                    current === section.id
                      ? "text-primary after:bg-primary"
                      : "text-text hover:text-primary"
                  }`}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p
          aria-hidden={!past}
          className={`ml-auto text-lg font-semibold tabular-nums transition-opacity ${past ? "" : "opacity-0"}`}
        >
          {price}
        </p>
        {children}
      </div>
    </div>
  );
}
