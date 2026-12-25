// Says that the homes are samples. Shown only where VITE_SAMPLE_NOTE=yes was set for the build:
// on a demo that strangers can open, so nobody takes a sample home for a real one.
// <SampleNote className="text-white/80" />
export const SAMPLE_SITE = import.meta.env.VITE_SAMPLE_NOTE === "yes";

export default function SampleNote({ className = "" }) {
  if (!SAMPLE_SITE) return null;
  return (
    <p className={`text-sm ${className}`}>
      This is a demo. The homes, people and prices are samples, not real offers.
    </p>
  );
}
