"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "cn";
import { BrandLoader, holdBrandLoader } from "@/components/brand-loader";
import { Button } from "@/components/ui/button";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onLogout() {
    const started = Date.now();
    let leave = false;
    setPending(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        toast.error(body.error ?? "Could not log out");
        return;
      }
      leave = true;
      toast.success("Logged out");
      await holdBrandLoader(started);
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not log out");
    } finally {
      if (!leave) {
        await holdBrandLoader(started);
        setPending(false);
      }
    }
  }

  return (
    <>
      {pending ? <BrandLoader label="Signing out" /> : null}
      <Button
        type="button"
        variant="outline"
        size="lg"
        className={cn("h-11", className)}
        disabled={pending}
        onClick={onLogout}
      >
      {pending ? "Logging out…" : "Log out"}
    </Button>
    </>
  );
}
