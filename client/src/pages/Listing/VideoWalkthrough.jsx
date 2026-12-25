// The filmed walk through a sample home. The film itself only loads when it is played.
import { useNearScreen } from "../../hooks/useNearScreen.js";

export default function VideoWalkthrough({ video, poster, className }) {
  const [ref, near] = useNearScreen();
  return (
    <section aria-labelledby="video-title" className={className}>
      <h2 id="video-title" className="page-title-sm">
        Video walkthrough
      </h2>
      <video
        ref={ref}
        className="mt-6 aspect-video w-full rounded-hero bg-void object-cover shadow-soft"
        src={video}
        poster={near ? poster : undefined}
        controls
        preload="none"
        playsInline
      />
    </section>
  );
}
