import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { ProsePage } from "@/components/common/prose-page";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Cogniscreen" },
      { name: "description", content: "How to reach help today while Cogniscreen is being built." },
      { property: "og:title", content: "Contact — Cogniscreen" },
      {
        property: "og:description",
        content: "Where to find help while Cogniscreen is being built.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ProsePage
      eyebrow="Contact"
      title="We'd love to hear from you."
      intro="There is no support inbox or contact form connected, so this page does not collect messages. Your account data is stored in Supabase with per-user access rules; recordings are sent to Groq for processing; Cogniscreen does not store the audio. Transcripts and scores remain in your account."
    >
      <section>
        <h2>If you need help now</h2>
        <p>
          For a medical emergency, contact your local emergency number. For questions about
          someone's health, speak with their doctor.
        </p>
        <p>Established dementia organisations offer helplines and caregiver support:</p>
        <ul>
          <li>
            <a
              href="https://ardsi.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
            >
              Alzheimer's & Related Disorders Society of India{" "}
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </li>
          <li>
            <a
              href="https://www.alzheimers.org.uk/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
            >
              Alzheimer's Society (UK) <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </li>
        </ul>
      </section>
      <section>
        <h2>Learn more</h2>
        <p>
          Browse the{" "}
          <Link to="/resources" className="text-primary underline-offset-4 hover:underline">
            resource library
          </Link>{" "}
          or read{" "}
          <Link to="/about" className="text-primary underline-offset-4 hover:underline">
            about Cogniscreen
          </Link>
          .
        </p>
      </section>
    </ProsePage>
  ),
});
