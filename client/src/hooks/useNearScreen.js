// true once an element comes near the screen, and from then on. For what costs a lot of data further
// down a page: photos, the map, a video still. Browsers have loading="lazy" for pictures, but on a slow
// line they start up to 2500 px early: a phone then loads eight photos before the first one shows.
// const [ref, near] = useNearScreen();          the ref goes on the box that holds the place
import { useEffect, useRef, useState } from "react";

const MARGIN = "300px";

// always: don't wait. key: something that changes when the box is only drawn later.
export function useNearScreen({ always = false, key } = {}) {
  const ref = useRef(null);
  const [near, setNear] = useState(always);
  useEffect(() => {
    if (near || !ref.current) return undefined;
    const observer = new IntersectionObserver(
      (entries) => entries.some((entry) => entry.isIntersecting) && setNear(true),
      { rootMargin: MARGIN, scrollMargin: MARGIN },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [near, key]);
  return [ref, near];
}
