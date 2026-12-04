import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignupForm } from "@/components/auth-forms.tsx";
import { Logo } from "@/components/logo.tsx";
import { Card, Skeleton } from "@/components/ui.tsx";
import { safeRedirectPath } from "@/lib/validation.ts";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo className="size-12" />
        <h1 className="text-2xl font-semibold tracking-tight">Join Eco-Ride</h1>
        <p className="text-stone-600">
          Offer seats or book rides in minutes. Just looking?{" "}
          <Link
            href="/login"
            className="font-medium text-emerald-800 hover:underline"
          >
            Use a demo account
          </Link>
        </p>
      </div>
      <Card className="p-6">
        <Suspense fallback={<Skeleton className="h-96" />}>
          {searchParams.then(({ next }) => (
            <SignupForm next={safeRedirectPath(next)} />
          ))}
        </Suspense>
      </Card>
    </div>
  );
}
