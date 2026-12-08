"use client";

import { useState } from "react";
import { toast } from "sonner";
import { milestoneCategoryLabel, milestoneCategoryLabels } from "@/lib/labels";

export type VisaStep = {
  id: number;
  title: string;
  category: string;
  completed: boolean;
};

export function VisaChecklist({ steps }: { steps: VisaStep[] }) {
  const [items, setItems] = useState(steps);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const done = items.filter((step) => step.completed).length;

  async function toggle(step: VisaStep) {
    const next = !step.completed;
    setPendingId(step.id);
    setItems((current) => current.map((item) => (item.id === step.id ? { ...item, completed: next } : item)));
    try {
      const response = await fetch("/api/visa/milestones", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: step.id, completed: next }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        setItems((current) => current.map((item) => (item.id === step.id ? { ...item, completed: step.completed } : item)));
        toast.error(body.error ?? "Could not update this step");
        return;
      }
      toast.success(next ? "Step marked done" : "Step marked open");
    } catch {
      setItems((current) => current.map((item) => (item.id === step.id ? { ...item, completed: step.completed } : item)));
      toast.error("Could not update this step");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div>
      <p className="text-sm text-stone-700">
        {done} of {items.length} steps done
      </p>
      {items.find((step) => !step.completed) ? (
        <button
          type="button"
          onClick={() => {
            const next = items.find((step) => !step.completed);
            if (next) toggle(next);
          }}
          className="mt-4 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-[#0F5132] px-4 py-3 text-left text-white"
        >
          <span>
            <span className="block text-xs font-medium text-emerald-100">Next step</span>
            <span className="mt-1 block text-sm font-medium">{items.find((step) => !step.completed)?.title}</span>
          </span>
          <span className="text-sm font-medium">Mark done</span>
        </button>
      ) : (
        <p className="mt-4 text-sm font-medium text-[#0F5132]">Every step is marked done.</p>
      )}
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-200" aria-hidden="true">
        <div
          className="h-full rounded-full bg-[#059669]"
          style={{ width: items.length === 0 ? "0%" : `${Math.round((done / items.length) * 100)}%` }}
        />
      </div>
      <div className="mt-6 grid gap-6">
        {Object.entries(milestoneCategoryLabels).map(([category, label]) => {
          const group = items.filter((step) => step.category === category);
          if (group.length === 0) return null;
          return (
            <section key={category}>
              <h2 className="text-lg font-semibold text-stone-950">{label}</h2>
              <ul className="mt-3 grid gap-2">
                {group.map((step) => (
                  <li key={step.id}>
                    <label className="flex min-h-11 items-start gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-stone-200">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-5 accent-[#0F5132]"
                        checked={step.completed}
                        disabled={pendingId === step.id}
                        onChange={() => toggle(step)}
                      />
                      <span>
                        <span className="block text-sm font-medium text-stone-950">{step.title}</span>
                        <span className="mt-1 block text-xs text-stone-600">{milestoneCategoryLabel(step.category)}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
