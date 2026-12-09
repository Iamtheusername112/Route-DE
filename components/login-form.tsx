"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BrandLoader, holdBrandLoader } from "@/components/brand-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const started = Date.now();
    let leave = false;
    setPending(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        toast.error(body.error ?? "Could not log in");
        return;
      }
      leave = true;
      toast.success("Logged in");
      await holdBrandLoader(started);
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Could not log in");
    } finally {
      if (!leave) {
        await holdBrandLoader(started);
        setPending(false);
      }
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      {pending ? <BrandLoader label="Signing in" /> : null}
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="h-11"
        />
      </div>
      <Button type="submit" className="h-11" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </Button>
      <p className="text-sm text-stone-700">
        <Link href="/forgot-password" className="font-medium text-[#0F5132] underline-offset-4 hover:underline">
          Forgot your password?
        </Link>
      </p>
      <p className="text-sm text-stone-700">
        New to RouteDE?{" "}
        <Link href="/register" className="font-medium text-[#0F5132] underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
