import { useId, useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { MicInputButton } from "./mic-input-button";

const split = (s: string) =>
  s
    .split(/[,\s]+/)
    .map((w) => w.trim())
    .filter(Boolean);

/** Type words, press Enter or comma to add each as a chip. */
export function WordChipsInput({
  value,
  onChange,
  label = "Your words",
  allowMic = true,
}: {
  value: string[];
  onChange: (w: string[]) => void;
  label?: string;
  allowMic?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const words = split(raw).filter((w) => !value.some((v) => v.toLowerCase() === w.toLowerCase()));
    if (words.length) onChange([...value, ...words]);
    setDraft("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
    } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
  };
  return (
    <div className="space-y-3">
      <label htmlFor={id} className="text-base font-medium">
        {label}
      </label>
      <div className="flex flex-wrap gap-3">
        <Input
          id={id}
          value={draft}
          onChange={(e) =>
            e.target.value.endsWith(",") ? add(e.target.value) : setDraft(e.target.value)
          }
          onKeyDown={onKey}
          onBlur={() => draft && add(draft)}
          className="h-14 min-w-0 flex-1 text-lg"
          autoComplete="off"
          aria-describedby={`${id}-count`}
          placeholder="Type a word, then press Enter"
        />
        {allowMic && <MicInputButton onTranscript={add} />}
      </div>
      <ul className="flex flex-wrap gap-2" aria-label="Words added">
        {value.map((w) => (
          <li
            key={w}
            className="inline-flex items-center gap-1 rounded-full bg-secondary py-1.5 pl-4 pr-1.5 text-base text-secondary-foreground"
          >
            {w}
            <button
              type="button"
              onClick={() => onChange(value.filter((v) => v !== w))}
              aria-label={`Remove ${w}`}
              className="grid size-8 place-items-center rounded-full hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <p id={`${id}-count`} className="text-sm text-muted-foreground" aria-live="polite">
        {value.length} {value.length === 1 ? "word" : "words"}
      </p>
    </div>
  );
}
