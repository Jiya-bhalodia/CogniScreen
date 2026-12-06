import { memoryItems } from "@/lib/memory-items";
import { BigChoiceButton } from "./big-choice-button";

export function RecallGrid({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4" role="group" aria-label="Pictures">
      {memoryItems.map((m) => (
        <BigChoiceButton
          key={m.id}
          selected={selected.includes(m.id)}
          onClick={() =>
            onChange(
              selected.includes(m.id) ? selected.filter((s) => s !== m.id) : [...selected, m.id],
            )
          }
        >
          <span className="mr-2" aria-hidden>
            {m.emoji}
          </span>
          {m.label}
        </BigChoiceButton>
      ))}
    </div>
  );
}
