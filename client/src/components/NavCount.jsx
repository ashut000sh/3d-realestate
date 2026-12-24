// Small number next to a menu link. Screen readers hear "3 unread", not a bare "3".
// <NavCount kind="unread" counts={counts} />    counts: hooks/useCounts.js
const WORDS = { compare: "chosen", unread: "unread", saved: "saved" };

export default function NavCount({ kind, counts }) {
  const value = counts[kind];
  if (!value) return null;
  return (
    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-white tabular-nums">
      <span aria-hidden="true">{value > 99 ? "99+" : value}</span>
      <span className="sr-only">{`${value} ${WORDS[kind]}`}</span>
    </span>
  );
}
