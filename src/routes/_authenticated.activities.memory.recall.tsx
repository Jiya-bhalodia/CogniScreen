import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { StepProgress, QuestionCard } from "@/components/activities";
import { ObjectCards } from "@/components/activities/memory-activity-ui";
import { sessionStore, useActivitySession } from "@/lib/activity-session";
import { objects } from "@/data/objects";
import { createDelayedOptions, scoreRecall, toggleSelection } from "@/lib/memory-activity";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/activities/memory/recall")({
  head: () => ({
    meta: [
      { title: "Pick the pictures — Cogniscreen" },
      { name: "description", content: "Choose the five objects you saw earlier." },
      { property: "og:title", content: "Pick the pictures — Cogniscreen" },
      { property: "og:description", content: "Choose the five objects you saw earlier." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RecallPage,
});

function RecallPage() {
  const navigate = useNavigate();
  const [session, setSession] = useActivitySession();
  if (session.memoryTargets.length !== 5 || session.recallOptions.length !== 16)
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Look at the objects first</h1>
        <Button asChild>
          <Link to="/activities/memory">Visual memory</Link>
        </Button>
      </div>
    );
  const next = () => {
    const current = sessionStore.get();
    setSession({
      recallScore: scoreRecall(current.memoryTargets, current.recallSelection),
      recallSubmitted: true,
      delayedOptions:
        current.delayedOptions.length === 10
          ? current.delayedOptions
          : createDelayedOptions(current.memoryTargets, current.recallOptions).map(
              (item) => item.id,
            ),
    });
    navigate({ to: "/activities/speech" });
  };
  const toggle = (id: string) => {
    const result = toggleSelection(sessionStore.get().recallSelection, id);
    if (result.limitReached) {
      toast("Choose up to five objects");
      return;
    }
    setSession({ recallSelection: result.selected });
  };
  const items = session.recallOptions.flatMap((id) => objects.filter((item) => item.id === id));
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <StepProgress step={2} label="Visual memory" />
      <QuestionCard
        eyebrow={`${session.recallSelection.length} of 5 chosen`}
        question="Which five objects did you just see?"
        actions={
          <Button size="lg" onClick={next}>
            Continue
          </Button>
        }
      >
        <ObjectCards items={items} selected={session.recallSelection} onToggle={toggle} />
      </QuestionCard>
    </div>
  );
}
