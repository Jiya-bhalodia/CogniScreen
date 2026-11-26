import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { StepProgress, QuestionCard, ReadAloudButton, WordChipsInput, TimerRing } from "@/components/activities";
import { useActivitySession } from "@/lib/activity-session";

export const Route = createFileRoute("/_authenticated/activities/speech")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Speaking — Cogniscreen" }, { name: "description", content: "Step 3: name as many animals as you can." }, { property: "og:title", content: "Speaking — Cogniscreen" }, { property: "og:description", content: "Step 3: name as many animals as you can." }] }),
  component: SpeechPage,
});

const prompt = "Name as many animals as you can in one minute.";

function SpeechPage() {
  const navigate = useNavigate();
  const [session, setSession] = useActivitySession();
  const [started, setStarted] = useState(false);
  const words = session.speechResult?.transcript ? session.speechResult.transcript.split(" ").filter(Boolean) : [];
  const setWords = (w: string[]) => setSession({ speechResult: { transcript: w.join(" "), durationSec: 60 } });
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <StepProgress step={3} label="Speaking" />
      <QuestionCard eyebrow="Speak or type" question={prompt}
        actions={started
          ? <Button size="lg" onClick={() => navigate({ to: "/activities/delayed-recall" })}>Continue</Button>
          : <><Button size="lg" onClick={() => setStarted(true)}>Start</Button><ReadAloudButton text={prompt} /></>}>
        {started && (
          <div className="space-y-8">
            <div className="flex justify-center"><TimerRing seconds={60} /></div>
            <WordChipsInput value={words} onChange={setWords} label="Animals you named" />
          </div>
        )}
      </QuestionCard>
    </div>
  );
}
