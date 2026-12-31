// An <img> that never shows a broken-image icon. Same props as <img>.
// If the picture can't load (bad link, deleted file, offline), the same box shows a
// soft placeholder instead, so cards and galleries keep their shape.
// loading="lazy": the picture is fetched when it comes near the screen (hooks/useNearScreen.js).
// <Photo src={url} alt="Living room" className="h-full w-full object-cover" />
import { useState } from "react";
import { useNearScreen } from "../hooks/useNearScreen.js";
import Icon from "./Icon.jsx";

export default function Photo({ src, alt = "", className = "", onError, ...props }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const [ref, near] = useNearScreen({ always: props.loading !== "lazy", key: src });

  if (!src || failedSrc === src) {
    return (
      <span
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        className={`flex items-center justify-center bg-subtle text-muted ${className}`}
      >
        <Icon name="image" className="h-7 w-7" />
      </span>
    );
  }

  // The same empty box until then, so nothing moves when the picture comes
  if (!near) return <span ref={ref} className={`block bg-subtle ${className}`} />;

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={(event) => {
        setFailedSrc(src); // a new src (next photo) gets its own try
        onError?.(event);
      }}
      {...props}
    />
  );
}
