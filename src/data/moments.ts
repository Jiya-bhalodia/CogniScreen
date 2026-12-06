import type { ComponentType, SVGProps } from "react";
import { OnYourOwn, WithCareTeam, WithFamily } from "@/components/illustrations";

export type MomentTone = "violet" | "lavender" | "blush";
export type Moment = {
  id: string;
  tone: MomentTone;
  illustration: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  subline: string;
  body: string;
};

export const moments: Moment[] = [
  {
    id: "on-your-own",
    tone: "violet",
    illustration: OnYourOwn,
    title: "On your own",
    subline: "At your pace.",
    body: "A calm place to notice patterns, keep notes, and return whenever it feels helpful.",
  },
  {
    id: "with-family",
    tone: "lavender",
    illustration: WithFamily,
    title: "With family",
    subline: "Side by side.",
    body: "Share the care journal, routines, and handovers with the people who help.",
  },
  {
    id: "with-a-care-team",
    tone: "blush",
    illustration: WithCareTeam,
    title: "With a care team",
    subline: "Together, clearly.",
    body: "Bring thoughtful summaries and useful questions into conversations with care professionals.",
  },
];
