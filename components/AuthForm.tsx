"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const isLogin = mode === "login";

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    if (String(d.get("password")).length < 8) return setError("Use a password with at least 8 characters.");
    // Step 2 replaces this with a real call to /api/auth/*
    router.push("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <form onSubmit={onSubmit} className="glass w-full max-w-sm space-y-4 rounded-3xl p-8">
        <Link href="/" className="mb-2 flex items-center gap-2 font-display font-semibold"><Logo size={24} /> ORBIT</Link>
        <h1 className="font-display text-2xl font-semibold">{isLogin ? "Log in" : "Create your account"}</h1>
        {!isLogin && (<label className="block text-sm">Name<input name="name" required className="field mt-1.5" autoComplete="name" /></label>)}
        <label className="block text-sm">Email<input name="email" type="email" required className="field mt-1.5" autoComplete="email" /></label>
        <label className="block text-sm">Password<input name="password" type="password" required className="field mt-1.5" autoComplete={isLogin ? "current-password" : "new-password"} /></label>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button className="btn-primary w-full">{isLogin ? "Log in" : "Create account"}</button>
        <p className="text-center text-sm text-mist">
          {isLogin ? <>New here? <Link href="/register" className="text-white underline">Create an account</Link></> : <>Already registered? <Link href="/login" className="text-white underline">Log in</Link></>}
        </p>
      </form>
    </main>
  );
}
