"use client";

import { Suspense, type ReactNode } from "react";
import { AccessPending } from "@/components/AccessPending";
import { LandingPage } from "@/components/LandingPage";
import { LoadingView } from "@/components/lesson/LoadingView";
import { useAuth } from "@/lib/auth-context";
import { hasAppAccess } from "@/lib/auth-guard";
import { useAccessStatus } from "@/lib/useAccessStatus";

function AccessCheckFailed({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-4">
      <pre role="alert" className="max-w-lg whitespace-pre-wrap rounded-sm bg-rust-soft p-3 text-xs text-rust select-all">Could not check your access: {message}</pre>
      <button type="button" onClick={() => window.location.reload()} className="rounded-button border-2 border-border px-3 py-1.5 text-sm font-extrabold text-fg-muted hover:border-accent">Try again</button>
    </div>
  );
}

// `user` is null both for a signed-out visitor and while Firebase Auth is still
// restoring a session, so the signed-out page is rendered underneath but
// covered by a loading overlay until auth reports. It stays in the DOM so
// Google's OAuth-verification crawler still reads the app's purpose in the
// HTML. After that, a blocking spinner covers waiting on the user's access status.
export function AccessGate({ children, signedOut = <LandingPage /> }: { children: ReactNode; signedOut?: ReactNode }) {
  const { user, claims, loading: authLoading } = useAuth();
  const { status, loading, error } = useAccessStatus(user, claims);

  if (!user && authLoading) {
    // Firebase Auth is still restoring the session. The signed-out page stays in
    // the DOM (so the server HTML and crawlers still carry it) but is covered by
    // an overlay until onAuthStateChanged fires, so a returning user never sees it.
    return (
      <>
        {signedOut}
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg">
          <LoadingView text="Loading" />
        </div>
      </>
    );
  }

  if (!user) return <>{signedOut}</>;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingView text="Loading" />
      </div>
    );
  }

  if (status === null && error) return <AccessCheckFailed message={error} />;

  if (!hasAppAccess(status ?? "pending")) {
    return <AccessPending status={status === "revoked" ? "revoked" : "pending"} />;
  }

  // Screens keep state in the URL (`useSearchParams`), which needs a Suspense boundary above it.
  return <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><LoadingView text="Loading" /></div>}>{children}</Suspense>;
}
