"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onLogout() {
    setPending(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        toast.error(body.error ?? "Could not log out");
        return;
      }
      toast.success("Logged out");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not log out");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button type="button" variant="outline" size="lg" className="h-11" disabled={pending} onClick={onLogout}>
      {pending ? "Logging out…" : "Log out"}
    </Button>
  );
}
