import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth-forms.tsx";
import { DemoAccounts } from "@/components/demo-accounts.tsx";
import { Card, Skeleton } from "@/components/ui.tsx";
import { DEMO_PASSWORD, DEMO_USERS, demoEnabled } from "@/lib/demo.ts";
import { safeRedirectPath } from "@/lib/validation.ts";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-center text-2xl font-semibold">Welcome back</h1>
      <Suspense fallback={<Skeleton className="h-96" />}>
        {searchParams.then(({ next }) => {
          const target = safeRedirectPath(next);
          return (
            <>
              <DemoAccounts next={target} />
              <Card>
                <LoginForm
                  next={target}
                  demo={
                    demoEnabled()
                      ? { email: DEMO_USERS[0].email, password: DEMO_PASSWORD }
                      : undefined
                  }
                />
              </Card>
            </>
          );
        })}
      </Suspense>
    </div>
  );
}
