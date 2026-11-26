import { createFileRoute } from "@tanstack/react-router";
import { ProsePage } from "@/components/common/prose-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — Cogniscreen" },
      { name: "description", content: "How the Cogniscreen preview handles information today, and the principles behind it." },
      { property: "og:title", content: "Privacy — Cogniscreen" },
      { property: "og:description", content: "How the Cogniscreen preview handles your family's information." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ProsePage eyebrow="Privacy" title="Privacy, by design." intro="Cogniscreen is currently a preview. Here is exactly what happens to information today — no more, no less.">
      <section><h2>What the preview stores</h2>
        <p>Care notes, observations, tasks and profiles you enter are held in your browser tab's memory and disappear when the page reloads. Nothing is sent to a Cogniscreen server, because no server is connected yet.</p>
        <p>Your device remembers a few interface choices — theme, text size, motion, notification preferences and saved articles — plus your sign-in session. None of these contain medical details or passwords.</p>
      </section>
      <section><h2>What we don't do</h2>
        <ul><li>We don't sell or share data.</li><li>We don't use your notes to diagnose or score anyone.</li><li>We don't claim any security certification.</li></ul>
      </section>
      <section><h2>Your controls</h2>
        <p>From Settings → Privacy & data you can export everything in your session as a file, restore sample data, or clear the session. When real accounts arrive, this page will be updated before any data is stored remotely.</p>
      </section>
    </ProsePage>
  ),
});
