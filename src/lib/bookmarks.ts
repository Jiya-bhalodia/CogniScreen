import { useCallback, useEffect, useState } from "react";

/** Resource bookmarks: only public article slugs, never personal data, so device storage is fine. */
const KEY = "cogniscreen-bookmarks";

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(v)) setBookmarks(v.filter((x) => typeof x === "string"));
    } catch {
      /* ignore */
    }
  }, []);
  const toggle = useCallback((slug: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return { bookmarks, toggle, isBookmarked: (s: string) => bookmarks.includes(s) };
}
