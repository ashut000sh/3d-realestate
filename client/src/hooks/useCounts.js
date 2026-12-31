// The small numbers next to menu links: homes chosen to compare, unread messages, saved homes.
//   const counts = useCounts();     <NavCount kind="saved" counts={counts} />
import { useEffect, useState } from "react";
import { getCompareIds, onCompareChange } from "../pages/Compare/compareStore.js";
import { useSaved } from "./useSaved.js";
import { useUnreadCount } from "./useUnreadCount.js";

export function useCounts() {
  const { count: saved } = useSaved();
  const unread = useUnreadCount();
  const [compare, setCompare] = useState(() => getCompareIds().length);
  useEffect(() => onCompareChange(() => setCompare(getCompareIds().length)), []);
  return { compare, unread, saved };
}
