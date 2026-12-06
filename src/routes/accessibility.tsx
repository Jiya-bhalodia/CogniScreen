import { createFileRoute, Link } from "@tanstack/react-router";
import { ProsePage } from "@/components/common/prose-page";

export const Route = createFileRoute("/accessibility")({
  head: () => ({
    meta: [
      { title: "Accessibility — Cogniscreen" },
      {
        name: "description",
        content: "How Cogniscreen is designed to be readable, calm and usable for every caregiver.",
      },
      { property: "og:title", content: "Accessibility — Cogniscreen" },
      { property: "og:description", content: "Readable, calm and usable for every caregiver." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ProsePage
      eyebrow="Accessibility"
      title="Designed to be easy on tired eyes."
      intro="Caregivers are often reading late at night, on a phone, between other things. We design for that."
    >
      <section>
        <h2>What's built in</h2>
        <ul>
          <li>Generous text sizes, with Large and Larger options in Settings.</li>
          <li>Light and dark themes, both designed for comfortable contrast.</li>
          <li>Reduced motion — following your device setting, or switched on in Settings.</li>
          <li>
            Keyboard navigation with visible focus, labelled controls and a “skip to content” link.
          </li>
        </ul>
      </section>
      <section>
        <h2>Honest status</h2>
        <p>
          We test as we build, but this version hasn't had an independent accessibility audit, and
          we don't claim formal conformance with a standard yet.
        </p>
        <p>
          You can adjust these settings in the app under{" "}
          <Link to="/settings" className="text-primary underline-offset-4 hover:underline">
            Settings
          </Link>
          .
        </p>
      </section>
    </ProsePage>
  ),
});
