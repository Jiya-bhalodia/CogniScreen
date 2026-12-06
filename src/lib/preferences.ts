import { useCallback, useEffect, useState } from "react";

/**
 * Interface preferences only (no personal or medical data), so device storage is acceptable.
 * Accessibility values are also applied pre-hydration by themeInitScript.
 */
export type TextSize = "default" | "large" | "larger";
export type A11yPrefs = { textSize: TextSize; reduceMotion: boolean; underlineLinks: boolean };
export type NotificationPrefs = {
  taskReminders: boolean;
  appointmentReminders: boolean;
  weeklySummary: boolean;
};

export const A11Y_KEY = "cogniscreen-a11y";
const NOTIFY_KEY = "cogniscreen-notifications";

export const defaultA11y: A11yPrefs = {
  textSize: "default",
  reduceMotion: false,
  underlineLinks: false,
};
export const defaultNotify: NotificationPrefs = {
  taskReminders: true,
  appointmentReminders: true,
  weeklySummary: false,
};

export function applyA11y(p: A11yPrefs) {
  const c = document.documentElement.classList;
  c.toggle("text-large", p.textSize === "large");
  c.toggle("text-larger", p.textSize === "larger");
  c.toggle("reduce-motion", p.reduceMotion);
  c.toggle("underline-links", p.underlineLinks);
}

function useStored<T extends object>(key: string, fallback: T, onChange?: (v: T) => void) {
  const [value, setValue] = useState<T>(fallback);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue({ ...fallback, ...JSON.parse(raw) });
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const update = useCallback(
    (patch: Partial<T>) => {
      setValue((prev) => {
        const next = { ...prev, ...patch };
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        onChange?.(next);
        return next;
      });
    },
    [key, onChange],
  );
  return [value, update] as const;
}

export const useA11yPrefs = () => useStored<A11yPrefs>(A11Y_KEY, defaultA11y, applyA11y);
export const useNotificationPrefs = () => useStored<NotificationPrefs>(NOTIFY_KEY, defaultNotify);

/** Languages with complete translations. Only English exists today. */
export const languages = [
  { code: "en", label: "English", available: true },
  { code: "hi", label: "हिन्दी (Hindi)", available: false },
  { code: "mr", label: "मराठी (Marathi)", available: false },
] as const;
