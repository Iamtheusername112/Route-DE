"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BrandLoader, holdBrandLoader } from "@/components/brand-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  germanLevels,
  pathways,
  pathwayTitle,
  type GermanLevel,
  type PathwayId,
} from "@/lib/pathways";

export function AccountForms({
  email,
  pathway,
  germanLevel,
}: {
  email: string;
  pathway: PathwayId;
  germanLevel: GermanLevel;
}) {
  return (
    <div className="mt-8 grid gap-4">
      <ProfileForm email={email} pathway={pathway} germanLevel={germanLevel} />
      <PasswordForm />
    </div>
  );
}

function ProfileForm({
  email,
  pathway: initialPathway,
  germanLevel: initialLevel,
}: {
  email: string;
  pathway: PathwayId;
  germanLevel: GermanLevel;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [pathway, setPathway] = useState(initialPathway);
  const [germanLevel, setGermanLevel] = useState(initialLevel);
  const [savedPathway, setSavedPathway] = useState(initialPathway);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const started = Date.now();
    setPending(true);
    try {
      const response = await fetch("/api/account/profile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pathway, germanLevel }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        toast.error(body.error ?? "Could not save your account");
        return;
      }
      setSavedPathway(pathway);
      toast.success(
        pathway === savedPathway
          ? "German level saved"
          : `Pathway saved. The visa checklist now follows ${pathwayTitle(pathway)}.`,
      );
      router.refresh();
    } catch {
      toast.error("Could not save your account");
    } finally {
      await holdBrandLoader(started);
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-xl bg-white p-5 ring-1 ring-stone-200">
      {pending ? <BrandLoader label="Saving your account" /> : null}
      <div>
        <h2 className="text-lg font-semibold text-stone-950">Pathway and German level</h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-700">
          The visa checklist uses your pathway. Saving a different pathway starts that route from the first step.
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={email} readOnly className="h-11 bg-stone-50" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="pathway">Pathway</Label>
        <select
          id="pathway"
          name="pathway"
          value={pathway}
          onChange={(event) => setPathway(event.target.value as PathwayId)}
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
          value={germanLevel}
          onChange={(event) => setGermanLevel(event.target.value as GermanLevel)}
          className="h-11 rounded-lg border border-input bg-white px-3 text-base text-stone-950"
        >
          {germanLevels.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </div>
      {pathway !== savedPathway ? (
        <p className="text-sm leading-relaxed text-stone-700">
          Saving replaces the current visa checklist with the steps for {pathwayTitle(pathway)}. Steps already marked done are cleared.
        </p>
      ) : null}
      <Button type="submit" className="h-11" disabled={pending}>
        {pending ? "Saving…" : "Save pathway and level"}
      </Button>
    </form>
  );
}

function PasswordForm() {
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get("currentPassword") ?? "");
    const newPassword = String(data.get("newPassword") ?? "");
    const confirm = String(data.get("confirmPassword") ?? "");

    if (newPassword.length < 8) {
      toast.error("Use at least 8 characters for your new password");
      return;
    }
    if (newPassword !== confirm) {
      toast.error("Passwords do not match");
      return;
    }

    const started = Date.now();
    setPending(true);
    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        toast.error(body.error ?? "Could not update the password");
        return;
      }
      form.reset();
      toast.success("Password updated");
    } catch {
      toast.error("Could not update the password");
    } finally {
      await holdBrandLoader(started);
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-xl bg-white p-5 ring-1 ring-stone-200">
      {pending ? <BrandLoader label="Updating your password" /> : null}
      <div>
        <h2 className="text-lg font-semibold text-stone-950">Password</h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-700">
          Enter the password you use now, then choose a new one.
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="currentPassword">Current password</Label>
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className="h-11"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="newPassword">New password</Label>
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="h-11"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="h-11"
        />
      </div>
      <Button type="submit" className="h-11" disabled={pending}>
        {pending ? "Updating password…" : "Update password"}
      </Button>
    </form>
  );
}
