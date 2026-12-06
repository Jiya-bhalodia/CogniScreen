import { HeartHandshake, Stethoscope, User, Users, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AccountType, AppRole } from "@/services/auth";
import { cn } from "@/lib/utils";

export type AccountChoice =
  "independent" | "with_family" | "professional_care" | "family_member" | "care_professional";

export const choices: {
  id: AccountChoice;
  icon: LucideIcon;
  title: string;
  body: string;
  group: "self" | "supporter";
}[] = [
  {
    id: "independent",
    icon: User,
    title: "Independent older adult",
    body: "I live independently. Adding a trusted contact is optional.",
    group: "self",
  },
  {
    id: "with_family",
    icon: Users,
    title: "Older adult with family",
    body: "My family helps support me. They join with their own accounts.",
    group: "self",
  },
  {
    id: "professional_care",
    icon: HeartHandshake,
    title: "Older adult receiving professional care",
    body: "I'm supported by a healthcare or care-service provider.",
    group: "self",
  },
  {
    id: "family_member",
    icon: UserRound,
    title: "Family member",
    body: "I support an older adult who will invite me to connect.",
    group: "supporter",
  },
  {
    id: "care_professional",
    icon: Stethoscope,
    title: "Care professional or organisation",
    body: "I provide care. Connections need the older adult's consent.",
    group: "supporter",
  },
];

export function toRole(c: AccountChoice): { role: AppRole; accountType: AccountType | null } {
  if (c === "family_member") return { role: "family_member", accountType: null };
  if (c === "care_professional") return { role: "care_professional", accountType: null };
  return { role: "older_adult", accountType: c };
}

export function AccountTypePicker({
  value,
  onChange,
}: {
  value: AccountChoice | null;
  onChange: (c: AccountChoice) => void;
}) {
  const render = (group: "self" | "supporter", heading: string) => (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-sm font-medium text-muted-foreground">{heading}</legend>
      {choices
        .filter((c) => c.group === group)
        .map((c) => {
          const Icon = c.icon;
          const selected = value === c.id;
          return (
            <label
              key={c.id}
              className={cn(
                "flex cursor-pointer items-start gap-4 rounded-2xl border bg-surface-raised p-4 transition-all duration-200",
                selected
                  ? "border-primary shadow-soft ring-2 ring-primary/30"
                  : "border-border hover:border-primary/40 hover:shadow-soft",
              )}
            >
              <input
                type="radio"
                name="account-type"
                value={c.id}
                checked={selected}
                onChange={() => onChange(c.id)}
                className="sr-only"
              />
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-seaglass text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block font-medium">{c.title}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{c.body}</span>
              </span>
            </label>
          );
        })}
    </fieldset>
  );
  return (
    <div className="space-y-6">
      {render("self", "I'm an older adult")}
      {render("supporter", "I'm supporting someone")}
    </div>
  );
}
export const CHOICE_KEY = "cogniscreen-account-choice";
