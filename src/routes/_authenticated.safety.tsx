import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, Phone, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SurfaceCard } from "@/components/common/states";
import { safetyQuery, saveSafety } from "@/services/care";
import type { SafetyConfig } from "@/services/care-types";

export const Route = createFileRoute("/_authenticated/safety")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Urgent safety information — Cogniscreen" },
      {
        name: "description",
        content: "When sudden changes in confusion or alertness need prompt medical help.",
      },
      { property: "og:title", content: "Urgent safety information — Cogniscreen" },
      { property: "og:description", content: "Know when to seek urgent professional help." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(safetyQuery),
  component: SafetyPage,
});

const urgent = [
  "Sudden or rapidly worsening confusion, over hours or a few days",
  "Becoming very drowsy, hard to wake, or unusually unresponsive",
  "A fall, especially with a head injury",
  "Signs of a stroke: face drooping, arm weakness, slurred speech",
  "Chest pain, difficulty breathing, or a seizure",
  "High temperature, or not eating or drinking",
];

function SafetyPage() {
  const { data } = useSuspenseQuery(safetyQuery);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SafetyConfig>(data);
  useEffect(() => setForm(data), [data]);
  const save = useMutation({
    mutationFn: saveSafety,
    onSuccess: (n) => {
      queryClient.setQueryData(["safety-config"], n);
      toast.success("Contacts saved", { description: "Demo — kept until the page reloads." });
    },
  });
  const set = (k: keyof SafetyConfig, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const num = data.emergencyNumber.trim();

  return (
    <div className="pb-12">
      <section
        className="rounded-3xl border-2 border-destructive/40 bg-destructive/5 p-6 md:p-8"
        aria-labelledby="urgent-h"
      >
        <h1
          id="urgent-h"
          className="flex items-start gap-3 font-display text-3xl font-semibold tracking-tight"
        >
          <AlertTriangle className="mt-1 size-7 shrink-0 text-destructive" aria-hidden /> If you
          think it's an emergency, get help now
        </h1>
        <p className="mt-4 max-w-2xl text-lg">
          Sudden or severe changes in confusion or alertness can have medical causes — such as an
          infection, dehydration or a medicine effect — and need prompt assessment.
          <strong className="font-semibold">
            {" "}
            Don't assume a sudden change is “just the dementia”.
          </strong>
        </p>
        <div className="mt-6">
          {num ? (
            <Button asChild size="lg" variant="destructive">
              <a href={`tel:${num.replace(/[^\d+]/g, "")}`}>
                <Phone /> Call {num}
              </a>
            </Button>
          ) : (
            <p className="rounded-2xl bg-surface p-4 text-[0.95rem]">
              <strong className="font-semibold">Call your local emergency number.</strong>{" "}
              Cogniscreen doesn't know your location, so no number is shown — add yours below so
              it's one tap away.
            </p>
          )}
        </div>
      </section>

      <SurfaceCard className="mt-6">
        <h2 className="text-xl">Seek urgent medical help for</h2>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {urgent.map((u) => (
            <li key={u} className="flex gap-3 rounded-2xl border border-border p-4">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-destructive" aria-hidden />
              {u}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">
          This list isn't complete. If you're unsure, it's always reasonable to ask a doctor or
          emergency service. Cogniscreen can't assess symptoms and won't tell you something is
          harmless.
        </p>
      </SurfaceCard>

      <SurfaceCard className="mt-6">
        <h2 className="text-xl">Your important numbers</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter these yourself — we never guess local numbers or services.
        </p>
        <form
          className="mt-5 grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(form);
          }}
        >
          {(
            [
              ["emergencyNumber", "Local emergency number"],
              ["outOfHoursPhone", "Out-of-hours medical line"],
              ["gpName", "Doctor / practice name"],
              ["gpPhone", "Doctor / practice phone"],
            ] as const
          ).map(([k, l]) => (
            <div key={k} className="space-y-2">
              <Label htmlFor={k}>{l}</Label>
              <Input
                id={k}
                value={form[k]}
                onChange={(e) => set(k, e.target.value)}
                inputMode={k.includes("ame") ? "text" : "tel"}
                maxLength={60}
                className="h-11 rounded-xl bg-surface-raised"
              />
            </div>
          ))}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={save.isPending}>
              <Save /> Save numbers
            </Button>
          </div>
        </form>
      </SurfaceCard>
    </div>
  );
}
