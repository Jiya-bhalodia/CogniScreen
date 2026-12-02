import { AUTH_PHOTO } from "@/components/auth/auth-photo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AuthLayout } from "@/components/auth/auth-layout";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { property: "og:image", content: AUTH_PHOTO },
      { name: "twitter:image", content: AUTH_PHOTO },
      { title: "Forgot password — Cogniscreen" },
      { name: "description", content: "Password reset will be available soon." },
      { property: "og:title", content: "Forgot password — Cogniscreen" },
      { property: "og:description", content: "Password reset will be available soon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return (
    <AuthLayout>
      <div className="auth-stagger">
        <h1 className="text-3xl md:text-[2.1rem]">Reset your password</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Password reset will be available soon. No email was sent.
        </p>
        <Button asChild size="lg" className="auth-submit mt-6 w-full">
          <Link to="/sign-in">Back to sign in</Link>
        </Button>
      </div>
    </AuthLayout>
  );
}
