"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BrandLoader, holdBrandLoader } from "@/components/brand-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  germanLevels,
  pathways,
  type GermanLevel,
  type PathwayId,
} from "@/lib/pathways";

export function RegisterForm({
  pathway,
  germanLevel,
}: {
  pathway: PathwayId;
  germanLevel: GermanLevel;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password.length < 8) {
      toast.error("Use at least 8 characters for your password");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }

    const started = Date.now();
    let leave = false;
    setPending(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: form.get("fullName"),
          email: form.get("email"),
          password,
          pathway: form.get("pathway"),
          germanLevel: form.get("germanLevel"),
        }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        toast.error(body.error ?? "Could not create the account");
        return;
      }
      leave = true;
      toast.success("Account created");
      await holdBrandLoader(started);
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Could not create the account");
    } finally {
      if (!leave) {
        await holdBrandLoader(started);
        setPending(false);
      }
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {pending ? <BrandLoader label="Creating your account" /> : null}
      <div className="grid gap-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" name="fullName" autoComplete="name" required maxLength={120} className="h-11" />
      </div>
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
          autoComplete="new-password"
          required
          minLength={8}
          className="h-11"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirm">Confirm password</Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="h-11"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="pathway">Pathway</Label>
        <select
          id="pathway"
          name="pathway"
          defaultValue={pathway}
          className="h-11 rounded-lg border border-input bg-white px-3 text-base text-stone-950"
        >
          {pathways.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="germanLevel">German level</Label>
        <select
          id="germanLevel"
          name="germanLevel"
          defaultValue={germanLevel}
          className="h-11 rounded-lg border border-input bg-white px-3 text-base text-stone-950"
        >
          {germanLevels.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </div>
      <p className="text-sm text-stone-700">
        Creating an account means you agree to the{" "}
        <Link href="/terms" className="font-medium text-[#0F5132] underline-offset-4 hover:underline">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="font-medium text-[#0F5132] underline-offset-4 hover:underline">
          privacy page
        </Link>
        .
      </p>
      <Button type="submit" className="h-11" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-sm text-stone-700">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-[#0F5132] underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
