import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { speechService } from "@/lib/services";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult:
    | ((e: {
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => void)
    | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};

/** Speech-to-text into a nearby field. Hidden when the browser can't listen. */
export function MicInputButton({
  onTranscript,
  label = "Speak instead",
}: {
  onTranscript: (text: string) => void;
  label?: string;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<Recognition | null>(null);
  useEffect(() => {
    setSupported(speechService.isRecognitionSupported());
    return () => recRef.current?.stop();
  }, []);
  if (!supported) return null;

  const toggle = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const w = window as unknown as Record<string, new () => Recognition>;
    const Ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const text = Array.from(e.results)
        .map((r) => r[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (text) onTranscript(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  return (
    <Button type="button" variant="outline" onClick={toggle} aria-pressed={listening}>
      {listening ? <MicOff aria-hidden /> : <Mic aria-hidden />}{" "}
      {listening ? "Stop listening" : label}
      <span className="sr-only" aria-live="polite">
        {listening ? "Listening" : ""}
      </span>
    </Button>
  );
}
