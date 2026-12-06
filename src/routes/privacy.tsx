import { createFileRoute } from "@tanstack/react-router";
import { ProsePage } from "@/components/common/prose-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — Cogniscreen" },
      {
        name: "description",
        content: "How the Cogniscreen handles information today, and the principles behind it.",
      },
      { property: "og:title", content: "Privacy — Cogniscreen" },
      {
        property: "og:description",
        content: "How the Cogniscreen handles your family's information.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ProsePage
      eyebrow="Privacy"
      title="Privacy, by design."
      intro="Information is stored in your account database with per-user access rules. Here is how the connected services process it."
    >
      <section>
        <h2>What this version stores</h2>
        <p>
          Care notes, observations, tasks, profiles, transcripts and scores are stored in your
          account database. Database access rules restrict each account to its own records.
        </p>
        <p>
          Theme, text size and reduced-motion preferences remain on this device. Supabase manages
          your sign-in session and password.
        </p>
      </section>
      <section>
        <h2>What we don't do</h2>
        <ul>
          <li>
            We do not sell personal data. Speech recordings and typed activity answers are sent to
            Groq for the processing described here.
          </li>
          <li>
            Cogniscreen does not diagnose. Typed activity answers are sent to Groq for scoring;
            speech recordings are sent to Groq for transcription and measurement; Cogniscreen does
            not store the audio. Transcripts and scores are stored in your account.
          </li>
          <li>We don't claim any security certification.</li>
        </ul>
      </section>
      <section>
        <h2>Your controls</h2>
        <p>From Settings → Privacy & data you can export or delete your account data.</p>
      </section>
    </ProsePage>
  ),
});
