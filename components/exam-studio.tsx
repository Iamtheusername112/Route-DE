"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { scenarioCategoryLabel, scenarioCategoryLabels } from "@/lib/labels";

export type StudioScenario = {
  id: number;
  title: string;
  category: string;
  level: string;
  promptDe: string;
  promptEnHint: string;
  isFreePreview: boolean;
  locked: boolean;
};

type Correction = {
  original: string;
  corrected: string;
  reasonEn: string;
};

type GradeResponse = {
  ok: true;
  submissionId: number;
  overallScore: number;
  grammarScore: number;
  clinicalScore: number;
  encouragement: string;
  corrections: Correction[];
  modelAnswerDe: string;
};

const fieldClass =
  "min-h-40 w-full rounded-lg border border-input bg-white px-3 py-2 text-base text-stone-950 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

export function ExamStudio({ scenarios }: { scenarios: StudioScenario[] }) {
  const [filter, setFilter] = useState<string>("all");
  const visible = useMemo(
    () => (filter === "all" ? scenarios : scenarios.filter((scenario) => scenario.category === filter)),
    [filter, scenarios],
  );
  const [selectedId, setSelectedId] = useState<number>(scenarios.find((item) => !item.locked)?.id ?? scenarios[0]?.id ?? 0);
  const selected = scenarios.find((scenario) => scenario.id === selectedId) ?? visible[0] ?? null;
  const [answer, setAnswer] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<GradeResponse | null>(null);

  function choose(id: number) {
    setSelectedId(id);
    setResult(null);
    setAnswer("");
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || selected.locked) return;
    const submittedDe = answer.trim();
    if (!submittedDe) {
      toast.error("Write your answer in German first");
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/ai/grade-exercise", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ scenarioId: selected.id, submittedDe }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string } & Partial<GradeResponse>;
      if (!response.ok || !body.ok || !body.submissionId) {
        toast.error(body.error ?? "Could not review this answer");
        return;
      }
      setResult(body as GradeResponse);
      toast.success("Review ready");
    } catch {
      toast.error("Could not review this answer");
    } finally {
      setPending(false);
    }
  }

  if (!selected) {
    return <p className="text-stone-700">No Fallbeispiele are available yet.</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div>
        <label htmlFor="category" className="text-sm font-medium text-stone-800">
          Category
        </label>
        <select
          id="category"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="mt-2 h-11 w-full rounded-lg border border-input bg-white px-3 text-sm text-stone-950"
        >
          <option value="all">All categories</option>
          {Object.entries(scenarioCategoryLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <ul className="mt-3 grid gap-2">
          {visible.map((scenario) => {
            const active = scenario.id === selected.id;
            return (
              <li key={scenario.id}>
                <button
                  type="button"
                  onClick={() => choose(scenario.id)}
                  aria-pressed={active}
                  className={
                    active
                      ? "w-full rounded-xl bg-[#0F5132] px-3 py-3 text-left text-white"
                      : "w-full rounded-xl bg-white px-3 py-3 text-left ring-1 ring-stone-200 hover:ring-[#059669]"
                  }
                >
                  <span className="block text-sm font-medium">{scenario.title}</span>
                  <span className={`mt-1 block text-xs ${active ? "text-emerald-100" : "text-stone-600"}`}>
                    {scenario.level} · {scenarioCategoryLabel(scenario.category)}
                    {scenario.isFreePreview ? " · Free preview" : ""}
                    {scenario.locked ? " · Full studio" : ""}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <section className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
        <p className="text-sm font-medium text-[#059669]">
          {selected.level} · {scenarioCategoryLabel(selected.category)}
        </p>
        <h2 className="mt-1 text-xl font-semibold text-stone-950">{selected.title}</h2>
        <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-stone-900">{selected.promptDe}</p>
        <p className="mt-3 text-sm leading-relaxed text-stone-700">Hint: {selected.promptEnHint}</p>

        {selected.locked ? (
          <div className="mt-6 rounded-lg bg-emerald-50 px-4 py-4">
            <p className="text-sm leading-relaxed text-stone-800">
              This scenario is part of the full studio. Free accounts can practice the preview drills.
            </p>
            <Link
              href="/billing"
              className="mt-3 inline-flex h-11 items-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128]"
            >
              Go to billing
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 grid gap-3">
            <label htmlFor="submittedDe" className="text-sm font-medium text-stone-800">
              Your answer in German
            </label>
            <textarea
              id="submittedDe"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              maxLength={4000}
              required
              className={fieldClass}
              placeholder="Schreiben Sie Ihre Antwort auf Deutsch."
            />
            <Button type="submit" className="h-11 w-full sm:w-auto" disabled={pending}>
              {pending ? "Reviewing…" : "Review my German"}
            </Button>
          </form>
        )}

        {result ? (
          <div className="mt-6 grid gap-4 border-t border-stone-200 pt-6">
            <h3 className="text-lg font-semibold text-stone-950">Review</h3>
            <dl className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-stone-50 p-3">
                <dt className="text-xs font-medium text-stone-600">Overall</dt>
                <dd className="text-2xl font-semibold text-[#0F5132]">{result.overallScore}</dd>
              </div>
              <div className="rounded-lg bg-stone-50 p-3">
                <dt className="text-xs font-medium text-stone-600">Grammar</dt>
                <dd className="text-2xl font-semibold text-stone-950">{result.grammarScore}</dd>
              </div>
              <div className="rounded-lg bg-stone-50 p-3">
                <dt className="text-xs font-medium text-stone-600">Clinical</dt>
                <dd className="text-2xl font-semibold text-stone-950">{result.clinicalScore}</dd>
              </div>
            </dl>
            <p className="text-sm leading-relaxed text-stone-800">{result.encouragement}</p>
            {result.corrections.length > 0 ? (
              <ul className="grid gap-3">
                {result.corrections.map((item) => (
                  <li key={`${item.original}-${item.corrected}`} className="rounded-lg bg-stone-50 p-3 text-sm">
                    <p className="text-stone-500 line-through">{item.original}</p>
                    <p className="mt-1 font-medium text-stone-950">{item.corrected}</p>
                    <p className="mt-1 text-stone-700">{item.reasonEn}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            <div>
              <h4 className="text-sm font-semibold text-stone-950">Model answer</h4>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-stone-800">{result.modelAnswerDe}</p>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
