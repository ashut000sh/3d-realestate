// A tall photo at one side of a page, down to its edges, with its caption below it (never on it).
// Log in, sign up, the welcome page and "page not found".
// <SidePicture />                                       carved windows, a real photo
// <SidePicture src srcSet alt caption="Sample tour: ..." />
export const WINDOWS = {
  src: "/home/carved-windows-960.webp",
  srcSet: "/home/carved-windows-640.webp 640w, /home/carved-windows-960.webp 960w",
  alt: "Row of carved wooden windows and pillars on an old brick house",
  caption: "Traditional Nepali architecture. Photo: Pawan Bhandari, Pexels.",
};

export default function SidePicture({ className = "", ...picture }) {
  const { caption, alt, ...image } = picture.src ? picture : WINDOWS;
  return (
    <figure className={`flex flex-col ${className}`}>
      <div className="relative min-h-0 flex-1 bg-subtle">
        <img
          {...image}
          alt={alt}
          sizes="(min-width: 1024px) 45vw, 100vw"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <figcaption className="px-4 py-4 text-sm text-muted sm:px-8">{caption}</figcaption>
    </figure>
  );
}
