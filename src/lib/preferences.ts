import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { toast } from "sonner";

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
export function useNotificationPrefs() {
  const [value, setValue] = useState(defaultNotify);
  useEffect(() => {
    void (async () => {
      try {
        const sb = getSupabase();
        const {
          data: { user },
        } = await sb.auth.getUser();
        if (!user) return;
        const { data, error } = await sb
          .from("profiles")
          .select("preferences")
          .eq("id", user.id)
          .maybeSingle();
        if (error) throw error;
        setValue({ ...defaultNotify, ...(data?.preferences?.notifications ?? {}) });
      } catch {
        toast.error("Could not load notification preferences. Try refreshing this page.");
      }
    })();
  }, []);
  const update = useCallback((patch: Partial<NotificationPrefs>) => {
    setValue((prev) => {
      const next = { ...prev, ...patch };
      void (async () => {
        try {
          const sb = getSupabase();
          const {
            data: { user },
          } = await sb.auth.getUser();
          if (!user) throw new Error("Sign in required");
          const { data, error } = await sb
            .from("profiles")
            .select("preferences")
            .eq("id", user.id)
            .single();
          if (error) throw error;
          const { error: saveError } = await sb
            .from("profiles")
            .update({ preferences: { ...(data.preferences ?? {}), notifications: next } })
            .eq("id", user.id);
          if (saveError) throw saveError;
        } catch {
          toast.error("Could not save notification preferences.");
        }
      })();
      return next;
    });
  }, []);
  return [value, update] as const;
}

/** Languages with complete translations. Only English exists today. */
export const languages = [
  { code: "en", label: "English", available: true },
  { code: "hi", label: "हिन्दी (Hindi)", available: false },
  { code: "mr", label: "मराठी (Marathi)", available: false },
] as const;
