"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BrandLoader, holdBrandLoader } from "@/components/brand-loader";
import { Button } from "@/components/ui/button";
import { scenarioCategoryLabel, scenarioCategoryLabels } from "@/lib/labels";
import { formatPlanPrice, paidPlan } from "@/lib/plans";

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

function ScenarioButton({
  scenario,
  active,
  onChoose,
  compact = false,
}: {
  scenario: StudioScenario;
  active: boolean;
  onChoose: (id: number) => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onChoose(scenario.id)}
      aria-pressed={active}
      className={
        active
          ? `w-full rounded-xl bg-[#0F5132] px-3 text-left text-white ${compact ? "flex h-11 items-center" : "py-3"}`
          : `w-full rounded-xl bg-white px-3 text-left ring-1 ring-stone-200 hover:ring-[#0F5132] ${compact ? "flex h-11 items-center" : "py-3"}`
      }
    >
      <span className={`block text-sm font-medium ${compact ? "truncate" : ""}`}>{scenario.title}</span>
      {compact ? null : (
        <span className={`mt-1 block text-xs ${active ? "text-emerald-100" : "text-stone-600"}`}>
          {scenario.level} · {scenarioCategoryLabel(scenario.category)}
          {scenario.isFreePreview ? " · Free preview" : ""}
          {scenario.locked ? " · Full studio" : ""}
        </span>
      )}
    </button>
  );
}

function UpgradeNote({ title, body }: { title: string; body: string }) {
  const pro = paidPlan("pro_monthly");
  return (
    <div className="mt-6 rounded-lg bg-emerald-50 px-4 py-4">
      <p className="text-sm font-medium text-stone-950">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-stone-800">{body}</p>
      <Link
        href="/billing#plan-pro_monthly"
        className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#0F5132] px-4 text-center text-sm font-medium text-white hover:bg-[#0c4128] sm:w-auto"
      >
        Continue with Pro · {formatPlanPrice(pro, "NGN")} or {formatPlanPrice(pro, "EUR")}
      </Link>
    </div>
  );
}

function ReviewPanel({ result }: { result: GradeResponse }) {
  return (
    <div className="grid gap-4">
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
  );
}

const fieldClass =
  "min-h-40 w-full rounded-lg border border-input bg-white px-3 py-2 text-base text-stone-950 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

export function ExamStudio({
  scenarios,
  initialId,
  reviews,
}: {
  scenarios: StudioScenario[];
  initialId?: number;
  reviews: { used: number; limit: number; active: boolean };
}) {
  const [filter, setFilter] = useState<string>("all");
  const visible = useMemo(
    () => (filter === "all" ? scenarios : scenarios.filter((scenario) => scenario.category === filter)),
    [filter, scenarios],
  );
  const [selectedId, setSelectedId] = useState<number>(
    scenarios.some((item) => item.id === initialId)
      ? (initialId as number)
      : (scenarios.find((item) => !item.locked)?.id ?? scenarios[0]?.id ?? 0),
  );
  const selected = scenarios.find((scenario) => scenario.id === selectedId) ?? visible[0] ?? null;
  const [answer, setAnswer] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<GradeResponse | null>(null);
  const reviewRef = useRef<HTMLDivElement>(null);
  const outOfReviews = !reviews.active && reviews.used >= reviews.limit;

  useEffect(() => {
    if (!result) return;
    reviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);

  function choose(id: number) {
    setSelectedId(id);
    setResult(null);
    setAnswer("");
  }

  function onFilter(value: string) {
    setFilter(value);
    const next = value === "all" ? scenarios : scenarios.filter((scenario) => scenario.category === value);
    if (next.length > 0 && !next.some((scenario) => scenario.id === selectedId)) {
      choose(next[0].id);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || selected.locked) return;
    const submittedDe = answer.trim();
    if (!submittedDe) {
      toast.error("Write your answer in German first");
      return;
    }
    const started = Date.now();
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
      await holdBrandLoader(started);
      setPending(false);
    }
  }

  if (!selected) {
    return <p className="text-stone-700">No Fallbeispiele are available yet.</p>;
  }

  function categoryField(id: string) {
    return (
      <div>
        <label htmlFor={id} className="text-sm font-medium text-stone-800">
          Category
        </label>
        <select
          id={id}
          value={filter}
          onChange={(event) => onFilter(event.target.value)}
          className="mt-2 h-11 w-full rounded-lg border border-input bg-white px-3 text-sm text-stone-950"
        >
          <option value="all">All categories</option>
          {Object.entries(scenarioCategoryLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      {pending ? <BrandLoader label="Reviewing your German" /> : null}
      <div className="min-w-0 lg:hidden">
        {categoryField("category-mobile")}
        <ul aria-label="Drills" className="mt-3 flex w-full min-w-0 gap-2 overflow-x-auto pb-1">
          {visible.map((scenario) => (
            <li key={scenario.id} className="w-52 shrink-0">
              <ScenarioButton scenario={scenario} active={scenario.id === selected.id} onChoose={choose} compact />
            </li>
          ))}
        </ul>
      </div>

      <div className="hidden lg:block">
        {categoryField("category")}
        <ul className="mt-3 grid gap-2">
          {visible.map((scenario) => (
            <li key={scenario.id}>
              <ScenarioButton scenario={scenario} active={scenario.id === selected.id} onChoose={choose} />
            </li>
          ))}
        </ul>
      </div>

      <section className="min-w-0 rounded-xl bg-white p-5 ring-1 ring-stone-200">
        {result ? (
          <div ref={reviewRef} className="mb-6 scroll-mt-20 border-b border-stone-200 pb-6">
            <ReviewPanel result={result} />
          </div>
        ) : null}
        <p className="text-sm font-medium text-[#0F5132]">
          {selected.level} · {scenarioCategoryLabel(selected.category)}
        </p>
        <h2 className="mt-1 text-xl font-semibold text-stone-950">{selected.title}</h2>
        <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-stone-900">{selected.promptDe}</p>
        <p className="mt-3 hidden text-sm leading-relaxed text-stone-700 lg:block">Hint: {selected.promptEnHint}</p>
        <details className="mt-3 lg:hidden">
          <summary className="cursor-pointer text-sm font-medium text-[#0F5132]">English hint</summary>
          <p className="mt-2 text-sm leading-relaxed text-stone-700">{selected.promptEnHint}</p>
        </details>

        {selected.locked ? (
          <UpgradeNote
            title="This case is in the full studio"
            body="Free accounts can practice the preview drills."
          />
        ) : outOfReviews ? (
          <UpgradeNote
            title={`${reviews.used} of ${reviews.limit} reviews used`}
            body="Pro includes 250 reviews every 30 days, plus the CV builder."
          />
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
            <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-5 border-t border-stone-200 bg-white px-5 py-3 md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:py-0">
              <Button type="submit" className="h-11 w-full md:w-auto" disabled={pending}>
                {pending ? "Reviewing…" : "Review my German"}
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
