import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { GlowBackdrop, Logo } from "@/components/brand/glow-backdrop";
import { FormAlert } from "@/components/auth/auth-fields";
import { getCurrentUser, signOut, type AppUser } from "@/services/auth";
import { getInvitation, respondInvitation } from "@/services/connections";

export const Route = createFileRoute("/invite/$token")({
  head: () => ({
    meta: [
      { title: "Care invitation — Cogniscreen" },
      {
        name: "description",
        content: "Accept or decline an invitation to connect on Cogniscreen.",
      },
      { property: "og:title", content: "Care invitation — Cogniscreen" },
      {
        property: "og:description",
        content: "Accept or decline an invitation to connect on Cogniscreen.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InvitePage,
});

type Invite = Awaited<ReturnType<typeof getInvitation>>;

function InvitePage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<"loading" | "signed-out" | "ready" | "missing" | "error">(
    "loading",
  );
  const [user, setUser] = useState<AppUser | null>(null);
  const [invite, setInvite] = useState<Invite>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const here = `/invite/${token}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const u = await getCurrentUser();
        if (cancelled) return;
        if (!u) return setState("signed-out");
        setUser(u);
        const inv = await getInvitation(token);
        if (cancelled) return;
        setInvite(inv);
        setState(inv ? "ready" : "missing");
      } catch (cause) {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "We couldn't check this invitation.");
        setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const respond = async (accept: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await respondInvitation(token, accept);
      toast.success(accept ? "Connected" : "Invitation declined");
      navigate({ to: accept ? "/dashboard" : "/" });
    } catch (e) {
      setError((e as Error).message);
      try {
        const latest = await getInvitation(token);
        if (latest) setInvite(latest);
      } catch {
        // Keep the response error visible; a later retry can refresh the invitation state.
      }
    } finally {
      setBusy(false);
    }
  };

  const needed = invite?.kind === "professional" ? "care professional" : "family member";
  const roleOk =
    user &&
    invite &&
    user.role === (invite.kind === "professional" ? "care_professional" : "family_member");

  return (
    <section className="relative overflow-hidden">
      <GlowBackdrop intensity="subtle" />
      <div className="container-page relative flex items-center justify-center py-16 md:py-20">
        <div className="w-full max-w-md rounded-4xl border border-border bg-surface p-8 shadow-lift md:p-10">
          <Logo className="text-base" />
          {state === "loading" && (
            <p className="mt-8 flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Checking invitation…
            </p>
          )}

          {state === "signed-out" && (
            <>
              <h1 className="mt-7 text-3xl">You've been invited</h1>
              <p className="mt-3 text-muted-foreground">
                Sign in or create your own account with the email the invitation was sent to. Choose
                “Family member” or “Care professional” when signing up.
              </p>
              <div className="mt-8 grid gap-3">
                <Button asChild size="lg">
                  <Link to="/create-account" search={{ next: here }}>
                    Create an account
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/sign-in" search={{ next: here }}>
                    I already have an account
                  </Link>
                </Button>
              </div>
            </>
          )}

          {state === "missing" && (
            <>
              <h1 className="mt-7 text-3xl">Invitation not found</h1>
              <p className="mt-3 text-muted-foreground">
                This link may have expired, or it was sent to a different email than{" "}
                <strong>{user?.email}</strong>.
              </p>
              <Button
                variant="outline"
                size="lg"
                className="mt-8 w-full"
                onClick={async () => {
                  await signOut();
                  setState("signed-out");
                }}
              >
                Use a different account
              </Button>
            </>
          )}

          {state === "ready" && invite && (
            <>
              <h1 className="mt-7 text-3xl">
                Connect with {invite.inviter_name || "an older adult"}?
              </h1>
              <p className="mt-3 text-muted-foreground">
                They invited you as a <strong className="text-foreground">{needed}</strong>.
              </p>
              <p className="mt-4 flex gap-2 rounded-2xl bg-muted/50 p-4 text-sm text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                This links the two accounts only. Care records and private assessment results are
                not shared through account linking. The connection can be ended at any time.
              </p>
              {invite.relationship && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Relationship: <strong className="text-foreground">{invite.relationship}</strong>
                </p>
              )}
              {invite.requested_permission && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Requested preference:{" "}
                  <strong className="text-foreground">{invite.requested_permission}</strong> (does
                  not enable access to care records).
                </p>
              )}
              {invite.status !== "pending" ? (
                <p className="mt-6 text-muted-foreground">
                  {invite.status === "expired"
                    ? "This invitation has expired. Ask the inviter to create a new link."
                    : `This invitation is already ${invite.status}.`}
                </p>
              ) : !roleOk ? (
                <div className="mt-8 space-y-3">
                  <FormAlert
                    message={`This invitation is for a ${needed} account. You're signed in as ${user?.email}. Switch to an account registered with the invited email and the matching account type.`}
                  />
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={async () => {
                      await signOut();
                      setUser(null);
                      setInvite(null);
                      setState("signed-out");
                    }}
                  >
                    Use a different account
                  </Button>
                </div>
              ) : (
                <div className="mt-8 grid gap-3">
                  <FormAlert message={error} />
                  <Button size="lg" disabled={busy} onClick={() => respond(true)}>
                    {busy && <Loader2 className="animate-spin" aria-hidden />} Accept connection
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    disabled={busy}
                    onClick={() => respond(false)}
                  >
                    Decline
                  </Button>
                </div>
              )}
            </>
          )}

          {state === "error" && (
            <>
              <h1 className="mt-7 text-3xl">Couldn't check the invitation</h1>
              <p className="mt-3 text-muted-foreground">{error}</p>
              <Button size="lg" className="mt-8 w-full" onClick={() => window.location.reload()}>
                Try again
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
