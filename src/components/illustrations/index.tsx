import type { SVGProps } from "react";

type IllustrationProps = SVGProps<SVGSVGElement>;

const skin = { light: "#f3c7a8", medium: "#c98762", deep: "#8d5a4a" };

export function OnYourOwn(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 400 500" role="img" aria-label="A person seated holding a tablet" {...props}>
      <rect width="400" height="500" rx="34" fill="var(--illustration-bg, #eee8ff)" />
      <circle cx="201" cy="143" r="54" fill={skin.light} />
      <path
        d="M148 145c4-58 101-74 111 6-15-21-35-31-62-25-14 3-29 11-49 19Z"
        fill="var(--illustration-hair, #514269)"
      />
      <path
        d="M141 244c18-38 99-41 122 0l28 115H112l29-115Z"
        fill="var(--illustration-primary, #a58be8)"
      />
      <path d="M149 353h102l31 91H119l30-91Z" fill="var(--illustration-secondary, #d8cef8)" />
      <path
        d="M153 266l-30 67m124-67 30 67"
        stroke="var(--illustration-ink, #33264b)"
        strokeLinecap="round"
        strokeWidth="12"
      />
      <rect
        x="146"
        y="268"
        width="108"
        height="76"
        rx="9"
        fill="var(--illustration-ink, #33264b)"
        transform="rotate(-6 146 268)"
      />
      <rect
        x="154"
        y="275"
        width="92"
        height="58"
        rx="5"
        fill="var(--illustration-screen, #dcd4ff)"
        transform="rotate(-6 154 275)"
      />
      <circle cx="180" cy="165" r="4" fill="var(--illustration-ink, #33264b)" />
      <circle cx="219" cy="165" r="4" fill="var(--illustration-ink, #33264b)" />
      <path
        d="M184 184q16 13 31 0"
        fill="none"
        stroke="var(--illustration-ink, #33264b)"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <path
        d="M117 444h166"
        stroke="var(--illustration-accent, #c8b9f2)"
        strokeLinecap="round"
        strokeWidth="8"
      />
    </svg>
  );
}

export function WithFamily(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 400 500" role="img" aria-label="Two people standing side by side" {...props}>
      <rect width="400" height="500" rx="34" fill="var(--illustration-bg, #eee8ff)" />
      <circle cx="139" cy="155" r="45" fill={skin.medium} />
      <circle cx="263" cy="145" r="50" fill={skin.light} />
      <path
        d="M95 153c4-54 77-67 92 1-22-17-49-17-92-1Z"
        fill="var(--illustration-hair, #6c4d36)"
      />
      <path
        d="M214 146c7-57 87-67 101 2-25-20-58-17-101-2Z"
        fill="var(--illustration-hair-2, #514269)"
      />
      <path
        d="M91 244c17-34 82-35 98 0l21 133H68l23-133Z"
        fill="var(--illustration-secondary, #d8cef8)"
      />
      <path
        d="M213 236c19-39 94-40 113 0l18 141H190l23-141Z"
        fill="var(--illustration-primary, #a58be8)"
      />
      <path
        d="M125 377v70m47-70v70m70-70v70m48-70v70"
        stroke="var(--illustration-ink, #33264b)"
        strokeLinecap="round"
        strokeWidth="13"
      />
      <circle cx="124" cy="164" r="4" fill="var(--illustration-ink, #33264b)" />
      <circle cx="153" cy="164" r="4" fill="var(--illustration-ink, #33264b)" />
      <path
        d="M126 184q12 12 25 0"
        fill="none"
        stroke="var(--illustration-ink, #33264b)"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <circle cx="247" cy="157" r="4" fill="var(--illustration-ink, #33264b)" />
      <circle cx="279" cy="157" r="4" fill="var(--illustration-ink, #33264b)" />
      <path
        d="M248 178q15 13 30 0"
        fill="none"
        stroke="var(--illustration-ink, #33264b)"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <path
        d="M92 447h231"
        stroke="var(--illustration-accent, #c8b9f2)"
        strokeLinecap="round"
        strokeWidth="8"
      />
    </svg>
  );
}

export function WithCareTeam(props: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 400 500"
      role="img"
      aria-label="Three people gathered around a table with a notepad"
      {...props}
    >
      <rect width="400" height="500" rx="34" fill="var(--illustration-bg, #eee8ff)" />
      <circle cx="200" cy="126" r="42" fill={skin.light} />
      <circle cx="105" cy="183" r="35" fill={skin.deep} />
      <circle cx="295" cy="183" r="35" fill={skin.medium} />
      <path
        d="M158 129c4-54 79-65 88-2-18-17-51-22-88 2Z"
        fill="var(--illustration-hair, #514269)"
      />
      <path
        d="M72 239c12-35 64-37 77 0l14 80H57l15-80Z"
        fill="var(--illustration-secondary, #d8cef8)"
      />
      <path
        d="M154 218c18-37 74-37 92 0l20 103H134l20-103Z"
        fill="var(--illustration-primary, #a58be8)"
      />
      <path
        d="M256 239c12-35 64-37 77 0l14 80H241l15-80Z"
        fill="var(--illustration-secondary, #d8cef8)"
      />
      <ellipse cx="200" cy="353" rx="145" ry="42" fill="var(--illustration-accent, #c8b9f2)" />
      <rect
        x="152"
        y="326"
        width="96"
        height="53"
        rx="6"
        fill="var(--illustration-screen, #fffdfb)"
        transform="rotate(-5 152 326)"
      />
      <path
        d="M169 343h60m-56 14h38"
        stroke="var(--illustration-primary, #a58be8)"
        strokeLinecap="round"
        strokeWidth="5"
      />
      <circle cx="190" cy="143" r="4" fill="var(--illustration-ink, #33264b)" />
      <circle cx="215" cy="143" r="4" fill="var(--illustration-ink, #33264b)" />
      <path
        d="M192 161q12 11 23 0"
        fill="none"
        stroke="var(--illustration-ink, #33264b)"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <path
        d="M77 185h18m-1 12q9 8 18 0m169-12h18m-1 12q9 8 18 0"
        stroke="var(--illustration-ink, #33264b)"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <path
        d="M104 395v45m192-45v45M73 447h254"
        stroke="var(--illustration-ink, #33264b)"
        strokeLinecap="round"
        strokeWidth="12"
      />
    </svg>
  );
}
