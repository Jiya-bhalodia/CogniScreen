import { useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Pause, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SurfaceCard } from "@/components/common/states";
import { activityDefs, type ActivityKind } from "@/services/demo-data";
import { saveActivitySession } from "@/services/care";

export const Route = createFileRoute("/_authenticated/activities/$activityId")({
  loader: ({ params }) => {
    const def = activityDefs.find((a) => a.id === params.activityId);
    if (!def) throw notFound();
    return def;
  },
  head: ({ loaderData }) => ({
    meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, 
      { title: `${loaderData?.title ?? "Activity"} — Cogniscreen` },
      { name: "description", content: loaderData?.description ?? "A gentle cognitive activity." },
      { property: "og:title", content: `${loaderData?.title ?? "Activity"} — Cogniscreen` },
      { property: "og:description", content: loaderData?.description ?? "A gentle cognitive activity." },
    ],
  }),
  notFoundComponent: () => (
    <SurfaceCard><h1 className="text-2xl">Activity not found</h1><Button asChild className="mt-4"><Link to="/activities">Back to activities</Link></Button></SurfaceCard>
  ),
  component: ActivityRunner,
});

type Step = { prompt: string; hint?: string; kind: "answer" | "view" };

const OBJECTS = ["Key", "Cup", "Apple", "Umbrella", "Book"];
const DECOYS = ["Spoon", "Hat", "Clock"];

const steps: Record<ActivityKind, Step[]> = {
  orientation: [
    { kind: "answer", prompt: "What day of the week does it feel like today?", hint: "Any answer is fine — it's a conversation starter." },
    { kind: "answer", prompt: "What season are we in?", hint: "Look outside together if that helps." },
    { kind: "answer", prompt: "Who are you spending today with?" },
  ],
  "visual-memory": [
    { kind: "view", prompt: "Take a relaxed look at these objects.", hint: "Continue when you're ready — there's no timer." },
    { kind: "answer", prompt: "Which objects do you remember?", hint: "Tap any you recall. Missing some is completely normal." },
  ],
  "verbal-fluency": [
    { kind: "answer", prompt: "Say or type words that start with the letter “S”.", hint: "Separate words with commas or spaces. Stop whenever you like." },
  ],
};

function ActivityRunner() {
  const def = Route.useLoaderData();
  const list = steps[def.id];
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<string[]>(() => list.map(() => ""));
  const [picked, setPicked] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [done, setDone] = useState(false);
  const [shuffled] = useState(() => [...OBJECTS, ...DECOYS].sort((a, b) => a.localeCompare(b)));

  const step = list[i] ?? list[0]!;

  const finish = async () => {
    let summary = "Completed together.";
    if (def.id === "orientation") summary = "Talked through today's day, season and company.";
    if (def.id === "visual-memory") summary = `Looked at five everyday objects and recalled some together.`;
    if (def.id === "verbal-fluency") summary = "Played the “S” word game.";
    const next = await saveActivitySession({ activity: def.id, summary });
    qc.setQueryData(["activity-sessions"], next);
    setDone(true);
  };

  const nextStep = () => (i < list.length - 1 ? setI(i + 1) : finish());

  if (!started) {
    return (
      <SurfaceCard className="mx-auto max-w-2xl">
        <p className="eyebrow">{def.duration}</p>
        <h1 className="mt-2 text-3xl md:text-4xl">{def.title}</h1>
        <p className="mt-4 text-lg">{def.framing}</p>
        <p className="mt-3 text-muted-foreground">Taking part is entirely optional. You can pause or stop at any point.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => setStarted(true)}><Play /> Begin</Button>
          <Button size="lg" variant="ghost" asChild><Link to="/activities">Not now</Link></Button>
        </div>
      </SurfaceCard>
    );
  }

  if (done) {
    return (
      <SurfaceCard className="mx-auto max-w-2xl text-center">
        <CheckCircle2 className="mx-auto size-12 text-primary" aria-hidden />
        <h1 className="mt-4 text-3xl">All done — thank you</h1>
        <p className="mt-3 text-lg text-muted-foreground">A short note has been added to recent sessions. There's no score; it's simply a record that you spent the time together.</p>
        <Button size="lg" className="mt-8" asChild><Link to="/activities">Back to activities</Link></Button>
      </SurfaceCard>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Progress value={((i + 1) / list.length) * 100} aria-label={`Step ${i + 1} of ${list.length}`} className="flex-1" />
        <span className="text-sm text-muted-foreground">Step {i + 1} of {list.length}</span>
        <Button variant="ghost" onClick={() => setPaused(true)}><Pause aria-hidden /> Pause</Button>
        <Button variant="ghost" onClick={() => setConfirmExit(true)}><X aria-hidden /> Exit</Button>
      </div>

      {paused ? (
        <SurfaceCard className="text-center">
          <h2 className="text-2xl">Paused</h2>
          <p className="mt-2 text-muted-foreground">Take all the time you need.</p>
          <Button size="lg" className="mt-6" onClick={() => setPaused(false)}><Play /> Resume</Button>
        </SurfaceCard>
      ) : (
        <SurfaceCard>
          <h1 className="text-2xl leading-snug md:text-3xl" aria-live="polite">{step.prompt}</h1>
          {step.hint && <p className="mt-3 text-lg text-muted-foreground">{step.hint}</p>}

          {def.id === "visual-memory" && step.kind === "view" && (
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {OBJECTS.map((o) => <li key={o} className="rounded-2xl bg-seaglass p-5 text-center text-xl font-medium text-primary">{o}</li>)}
            </ul>
          )}

          {def.id === "visual-memory" && step.kind === "answer" && (
            <div role="group" aria-label="Objects" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {shuffled.map((o) => {
                const on = picked.includes(o);
                return (
                  <button key={o} type="button" aria-pressed={on}
                    onClick={() => setPicked(on ? picked.filter((p) => p !== o) : [...picked, o])}
                    className={on ? "rounded-2xl border-2 border-primary bg-primary p-4 text-lg text-primary-foreground" : "rounded-2xl border-2 border-input p-4 text-lg hover:border-primary"}>
                    {o}
                  </button>
                );
              })}
            </div>
          )}

          {def.id !== "visual-memory" && (
            <div className="mt-6 space-y-2">
              <Label htmlFor="answer" className="text-base">Your answer <span className="text-muted-foreground">(optional)</span></Label>
              <Input id="answer" value={answers[i]} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} className="h-14 rounded-xl text-lg" />
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            {i > 0 && <Button size="lg" variant="ghost" onClick={() => setI(i - 1)}>Back</Button>}
            <Button size="lg" onClick={nextStep}>{i < list.length - 1 ? "Continue" : "Finish"}</Button>
          </div>
        </SurfaceCard>
      )}

      <AlertDialog open={confirmExit} onOpenChange={setConfirmExit}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Stop this activity?</AlertDialogTitle>
            <AlertDialogDescription>That's completely fine. Nothing from this session will be saved.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction onClick={() => navigate({ to: "/activities" })}>Stop</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
