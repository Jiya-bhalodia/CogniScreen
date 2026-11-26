import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { StepProgress, QuestionCard } from "@/components/activities";
import { ObjectCards } from "@/components/activities/memory-activity-ui";
import { sessionStore, useActivitySession } from "@/lib/activity-session";
import { objects } from "@/data/objects";
import { averageMemoryScore, scoreRecall, toggleSelection } from "@/lib/memory-activity";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/activities/delayed-recall")({
  head: () => ({
    meta: [
      { title: "One more look back — Cogniscreen" },
      { name: "description", content: "Recall the objects you saw before the speaking activity." },
      { property: "og:title", content: "One more look back — Cogniscreen" },
      {
        property: "og:description",
        content: "Recall the objects you saw before the speaking activity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DelayedRecallPage,
});

function DelayedRecallPage() {
  const navigate = useNavigate();
  const [session, setSession] = useActivitySession();
  if (
    session.memoryTargets.length !== 5 ||
    session.delayedOptions.length !== 10 ||
    !session.recallSubmitted
  )
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Complete visual memory first</h1>
        <Button asChild>
          <Link to="/activities/memory">Visual memory</Link>
        </Button>
      </div>
    );
  const check = () => {
    const current = sessionStore.get();
    if (current.delayedSubmitted) return;
    const delayedScore = scoreRecall(current.memoryTargets, current.delayedSelection);
    setSession({
      delayedScore,
      delayedSubmitted: true,
      scores: { ...current.scores, memory: averageMemoryScore(current.recallScore, delayedScore) },
    });
  };
  const toggle = (id: string) => {
    const current = sessionStore.get();
    if (current.delayedSubmitted) return;
    const result = toggleSelection(current.delayedSelection, id);
    if (result.limitReached) {
      toast("Choose up to five objects");
      return;
    }
    setSession({ delayedSelection: result.selected });
  };
  const items = session.delayedOptions.flatMap((id) => objects.filter((item) => item.id === id));
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <StepProgress step={3} label="Looking back" />
      <QuestionCard
        eyebrow={`${session.delayedSelection.length} of 5 chosen`}
        question="Which objects do you remember from earlier?"
        actions={
          session.delayedSubmitted ? (
            <Button size="lg" onClick={() => navigate({ to: "/activities/results" })}>
              See my results
            </Button>
          ) : (
            <Button size="lg" onClick={check}>
              Check my choices
            </Button>
          )
        }
      >
        <ObjectCards
          items={items}
          selected={session.delayedSelection}
          onToggle={toggle}
          reviewed={session.delayedSubmitted}
          targetIds={session.memoryTargets}
          disabled={session.delayedSubmitted}
        />
      </QuestionCard>
    </div>
  );
}
