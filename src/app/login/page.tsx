import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth-forms.tsx";
import { DemoAccounts } from "@/components/demo-accounts.tsx";
import { Logo } from "@/components/logo.tsx";
import { Card, Skeleton } from "@/components/ui.tsx";
import { DEMO_PASSWORD, DEMO_USERS, demoEnabled } from "@/lib/demo.ts";
import { safeRedirectPath } from "@/lib/validation.ts";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo className="size-12" />
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-stone-600">
          Sign in to book seats and manage your rides.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        {searchParams.then(({ next }) => {
          const target = safeRedirectPath(next);
          return (
            <>
              <Card className="p-6">
                <LoginForm
                  next={target}
                  demo={
                    demoEnabled()
                      ? { email: DEMO_USERS[0].email, password: DEMO_PASSWORD }
                      : undefined
                  }
                />
              </Card>
              <DemoAccounts next={target} />
            </>
          );
        })}
      </Suspense>
    </div>
  );
}
