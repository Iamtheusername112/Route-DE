"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BrandLoader, holdBrandLoader } from "@/components/brand-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const started = Date.now();
    let delivered = false;
    setPending(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: form.get("email") }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        toast.error(body.error ?? "Could not send the reset email");
        return;
      }
      delivered = true;
    } catch {
      toast.error("Could not send the reset email");
    } finally {
      await holdBrandLoader(started);
      setPending(false);
      if (delivered) setSent(true);
    }
  }

  if (sent) {
    return (
      <div className="grid gap-4">
        <p className="text-sm leading-relaxed text-stone-700">
          If an account exists for that email, a reset link is on its way. The link expires in one hour.
        </p>
        <Link href="/login" className="text-sm font-medium text-[#0F5132] underline-offset-4 hover:underline">
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      {pending ? <BrandLoader label="Sending the reset link" /> : null}
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" />
      </div>
      <Button type="submit" className="h-11" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
      <p className="text-sm text-stone-700">
        <Link href="/login" className="font-medium text-[#0F5132] underline-offset-4 hover:underline">
          Back to log in
        </Link>
      </p>
    </form>
  );
}
