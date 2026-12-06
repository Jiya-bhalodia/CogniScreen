import { Bell } from "lucide-react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/states";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Cogniscreen" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Notifications" description="Reminders and updates will appear here." />
      <EmptyState
        icon={Bell}
        title="No notifications yet"
        description="Reminders and updates will appear here."
      />
    </div>
  );
}
