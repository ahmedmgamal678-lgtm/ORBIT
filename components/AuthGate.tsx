"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  useEffect(() => { if (!isPending && !session?.user) router.replace("/login"); }, [isPending, session, router]);
  if (isPending || !session?.user) return <div className="flex min-h-screen items-center justify-center text-sm text-mist">Checking your session…</div>;
  return <>{children}</>;
}
