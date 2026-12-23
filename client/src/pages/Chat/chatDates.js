// Times in the messages, in the user's own time zone
const DAY = 86_400_000;

// "14:05"
export const timeOf = (moment) =>
  new Date(moment).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

// In the list of conversations: "14:05" today, "Yesterday", "Mon" in the last week, "3 Dec"
// before that
export function shortWhen(moment) {
  if (!moment) return "";
  const date = new Date(moment);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return timeOf(moment);
  if (date.toDateString() === new Date(now.getTime() - DAY).toDateString()) return "Yesterday";
  if ((now - date) / DAY < 7) return date.toLocaleDateString("en-GB", { weekday: "short" });
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// Above the messages of a day: "Today", "Yesterday", "Monday 14 December"
export function dayLabel(moment) {
  const date = new Date(moment);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Today";
  if (date.toDateString() === new Date(now.getTime() - DAY).toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}
