import { createFileRoute } from "@tanstack/react-router";
import { Inbox, Bell } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { SurfaceCard, EmptyState, LoadingState } from "@/components/common/states";
import { GlowBackdrop } from "@/components/brand/glow-backdrop";

export const Route = createFileRoute("/design")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Design system — Cogniscreen" },
      {
        name: "description",
        content: "Colours, typography, and components of the Cogniscreen interface.",
      },
      { property: "og:title", content: "Design system — Cogniscreen" },
      {
        property: "og:description",
        content: "The calm, clear building blocks behind Cogniscreen.",
      },
    ],
  }),
  component: DesignPage,
});

const swatches = [
  ["Background", "bg-background"],
  ["Surface", "bg-surface"],
  ["Ink", "bg-ink"],
  ["Primary", "bg-primary"],
  ["Sage", "bg-sage"],
  ["Sea-glass", "bg-seaglass"],
  ["Mist", "bg-mist"],
  ["Muted", "bg-muted"],
] as const;

function DesignPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <GlowBackdrop intensity="subtle" />
        <div className="container-page relative py-20">
          <p className="eyebrow">Design system</p>
          <h1 className="mt-4 text-5xl md:text-6xl">Gentle light, clear structure.</h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Every colour adapts to light and dark mode. Try the moon icon above.
          </p>
        </div>
      </section>

      <div className="container-page grid gap-6 pb-24 lg:grid-cols-2">
        <SurfaceCard>
          <h2 className="text-2xl">Colour</h2>
          <div className="mt-6 grid grid-cols-4 gap-3">
            {swatches.map(([name, cls]) => (
              <div key={name}>
                <div className={`h-16 rounded-2xl border border-border ${cls}`} />
                <p className="mt-2 text-sm text-muted-foreground">{name}</p>
              </div>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-2xl">Typography</h2>
          <p className="mt-6 font-display text-4xl font-semibold">Manrope headline</p>
          <p className="mt-3 text-lg">
            Inter body text is set large, with generous line height, for easy reading at any age.
          </p>
          <p className="mt-2 text-muted-foreground">Supporting text uses the muted tone.</p>
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-2xl">Buttons & feedback</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button>Primary</Button>
            <Button variant="ink">Ink</Button>
            <Button variant="soft">Soft</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() =>
                toast.success("Check-in saved", {
                  description: "Your notes are ready for the next visit.",
                })
              }
            >
              <Bell /> Show notification
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="soft">Open dialog</Button>
              </DialogTrigger>
              <DialogContent className="rounded-3xl bg-popover">
                <DialogHeader>
                  <DialogTitle className="font-display text-2xl">Share with family?</DialogTitle>
                  <DialogDescription>
                    Alex and Jordan will be able to see this week's summary.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2">
                  <DialogClose asChild>
                    <Button variant="ghost">Not now</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button>Share summary</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-2xl">Form controls</h2>
          <div className="mt-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-base">
                Your name
              </Label>
              <Input
                id="name"
                placeholder="e.g. Alex"
                className="h-12 rounded-2xl bg-surface-raised text-base"
              />
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-border p-4">
              <Label htmlFor="remind" className="text-base">
                Weekly reminder
              </Label>
              <Switch id="remind" defaultChecked />
            </div>
          </div>
        </SurfaceCard>

        <EmptyState
          icon={Inbox}
          title="No notes yet"
          description="Observations you add will appear here, ready to share at appointments."
          action={<Button variant="soft">Add a note</Button>}
        />
        <LoadingState label="Loading summary" />
      </div>
    </>
  );
}
