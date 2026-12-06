import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { speechService } from "@/lib/services";

export function ReadAloudButton({ text, label = "Read aloud" }: { text: string; label?: string }) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    setSupported(speechService.isSynthesisSupported());
    return () => speechService.cancelSpeech();
  }, []);
  if (!supported) return null;
  const toggle = () => {
    if (speaking) {
      speechService.cancelSpeech();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-IN";
    u.rate = 0.9;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    setSpeaking(true);
  };
  return (
    <Button type="button" variant="outline" onClick={toggle} aria-pressed={speaking}>
      {speaking ? <Square aria-hidden /> : <Volume2 aria-hidden />} {speaking ? "Stop" : label}
    </Button>
  );
}
