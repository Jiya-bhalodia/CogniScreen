import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { StepProgress, QuestionCard } from "@/components/activities";
import { ObjectCards, TimerRing } from "@/components/activities/memory-activity-ui";
import { sessionStore, useActivitySession } from "@/lib/activity-session";
import { objects } from "@/data/objects";
import {
  createMemoryTargets,
  createRecallOptions,
  memoryStudySecondsRemaining,
  MEMORY_STUDY_SECONDS,
} from "@/lib/memory-activity";

export const Route = createFileRoute("/_authenticated/activities/memory/")({
  head: () => ({
    meta: [
      { title: "Visual memory — Cogniscreen" },
      { name: "description", content: "Remember five objects in a short visual memory activity." },
      { property: "og:title", content: "Visual memory — Cogniscreen" },
      {
        property: "og:description",
        content: "Remember five objects in a short visual memory activity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MemoryPage,
});

function MemoryPage() {
  const navigate = useNavigate();
  const [session, setSession] = useActivitySession();
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const current = sessionStore.get();
    const validTargets =
      current.memoryTargets.length === 5 &&
      current.memoryTargets.every((id) => objects.some((item) => item.id === id));
    if (!validTargets) {
      const targets = createMemoryTargets().map((item) => item.id);
      setSession({
        memoryTargets: targets,
        recallOptions: createRecallOptions(targets).map((item) => item.id),
        delayedOptions: [],
        recallSelection: [],
        delayedSelection: [],
        recallScore: null,
        delayedScore: null,
        recallSubmitted: false,
        delayedSubmitted: false,
        memoryStudyStartedAt: Date.now(),
        savedResultId: null,
        scores: { ...current.scores, memory: null },
      });
      setTimerSeconds(MEMORY_STUDY_SECONDS);
      setDone(false);
      return;
    }
    const startedAt = current.memoryStudyStartedAt ?? Date.now();
    const remaining = memoryStudySecondsRemaining(startedAt);
    if (current.memoryStudyStartedAt === null) setSession({ memoryStudyStartedAt: startedAt });
    if (current.recallOptions.length !== 16)
      setSession({
        recallOptions: createRecallOptions(current.memoryTargets).map((item) => item.id),
      });
    setTimerSeconds(remaining);
    setDone(remaining === 0);
  }, [setSession]);
  const targets = session.memoryTargets.flatMap((id) => objects.filter((item) => item.id === id));
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <StepProgress step={2} label="Visual memory" />
      <QuestionCard
        eyebrow="Look closely"
        question="Remember these five things. You'll pick them out next."
        actions={
          <Button
            size="lg"
            disabled={!done}
            onClick={() => navigate({ to: "/activities/memory/recall" })}
          >
            Continue
          </Button>
        }
      >
        <div className="flex flex-col items-center gap-8">
          {!done && <ObjectCards items={targets} />}
          {done && <p className="text-lg text-muted-foreground">Ready to remember them?</p>}
          {timerSeconds !== null && (
            <TimerRing
              key={timerSeconds}
              seconds={timerSeconds}
              running={!done}
              onDone={() => setDone(true)}
            />
          )}
          {!done && (
            <Button type="button" variant="ghost" onClick={() => setDone(true)}>
              Skip this exercise
            </Button>
          )}
        </div>
      </QuestionCard>
    </div>
  );
}
