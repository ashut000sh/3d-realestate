// The filmed walk through a sample home. The film itself only loads when it is played.
import { useNearScreen } from "../../hooks/useNearScreen.js";

export default function VideoWalkthrough({ video, poster, className }) {
  const [ref, near] = useNearScreen();
  return (
    <section aria-labelledby="video-title" className={className}>
      <h2 id="video-title" className="section-title">
        Video walkthrough
      </h2>
      <video
        ref={ref}
        className="mt-8 aspect-video w-full rounded-md bg-ink object-cover"
        src={video}
        poster={near ? poster : undefined}
        controls
        preload="none"
        playsInline
      />
    </section>
  );
}
