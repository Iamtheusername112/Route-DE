"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { pathwayTitle, type GermanLevel, type PathwayId } from "@/lib/pathways";

type Qualification = "qualified" | "none" | "degree";
type Goal = PathwayId;

const qualifications: { id: Qualification; label: string; detail: string }[] = [
  {
    id: "qualified",
    label: "I already have a nursing qualification",
    detail: "A diploma or degree earned outside Germany.",
  },
  {
    id: "none",
    label: "I do not have a nursing qualification yet",
    detail: "You want to train, rather than get a license recognized.",
  },
  {
    id: "degree",
    label: "I want a degree from a German university",
    detail: "Admission and a student visa, not a training contract.",
  },
];

const levels: GermanLevel[] = ["A1", "A2", "B1", "B2"];

const goals: { id: Goal; label: string }[] = [
  { id: "ausbildung", label: "Train as a nurse in Germany" },
  { id: "anerkennung", label: "Get my qualification recognized" },
  { id: "chancenkarte", label: "Search for work with the Chancenkarte" },
  { id: "study", label: "Study at a German university" },
];

type Result = {
  pathway: PathwayId;
  adjusted: boolean;
  reason: string;
  language: string;
};

function recommend(qualification: Qualification, goal: Goal, level: GermanLevel): Result {
  let pathway: PathwayId = goal;
  let adjusted = false;
  let reason = "";

  if (qualification === "degree" || goal === "study") {
    pathway = "study";
    adjusted = goal !== "study";
    reason =
      "University study uses its own file: an admission letter, the language proof that letter names, a blocked account, and a student visa.";
  } else if (qualification === "none" && goal === "anerkennung") {
    pathway = "ausbildung";
    adjusted = true;
    reason =
      "Anerkennung is for a qualification you already hold. Without one, Ausbildung is the route that trains you in Germany.";
  } else if (qualification === "qualified" && goal === "ausbildung") {
    pathway = "anerkennung";
    adjusted = true;
    reason =
      "You already hold a nursing qualification. Recognition usually comes before starting a new Ausbildung.";
  } else if (goal === "ausbildung") {
    reason = "Ausbildung pairs a training contract with B1 German, insurance, and a visa for the training period.";
  } else if (goal === "anerkennung") {
    reason =
      "Anerkennung reviews your diploma, then usually asks for B2 German and telc Deutsch B1·B2 Pflege before you can work as a nurse.";
  } else {
    reason =
      "The Chancenkarte is a points-based stay for the job search. You still need funds, health insurance, and evidence of your qualification.";
  }

  return { pathway, adjusted, reason, language: languageNote(pathway, level) };
}

function languageNote(pathway: PathwayId, level: GermanLevel): string {
  if (pathway === "chancenkarte") {
    return level === "A1"
      ? "A1 can count toward opportunity-card points. B1 makes a German-language job search much more realistic."
      : `You marked ${level}. Keep that certificate. Language points matter for the Chancenkarte.`;
  }
  if (pathway === "study") {
    return `You marked ${level}. The admission letter sets the exam, often TestDaF, DSH, or telc. Many health degrees expect about B2.`;
  }
  if (pathway === "anerkennung") {
    return level === "B2"
      ? "B2 matches the usual recognition target, including telc Deutsch B1·B2 Pflege."
      : `You marked ${level}. Recognition usually needs B2, often through telc Deutsch B1·B2 Pflege.`;
  }
  return level === "B1" || level === "B2"
    ? `You marked ${level}. Ausbildung applications commonly ask for B1.`
    : `You marked ${level}. Plan to reach B1 before the Ausbildung visa file.`;
}

export function ReadinessDiagnostic() {
  const [step, setStep] = useState(0);
  const [qualification, setQualification] = useState<Qualification | null>(null);
  const [level, setLevel] = useState<GermanLevel | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);

  const result =
    qualification && level && goal ? recommend(qualification, goal, level) : null;

  function restart() {
    setStep(0);
    setQualification(null);
    setLevel(null);
    setGoal(null);
  }

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200 sm:p-8">
      <p className="text-sm font-medium text-[#0F5132]">Readiness diagnostic</p>
      <h2 id="diagnostic-heading" className="mt-2 text-2xl font-semibold text-stone-950">
        Which pathway fits you?
      </h2>
      <p className="mt-2 text-base text-stone-700">
        Three questions. You get a pathway, a language target, and an account you can open with those answers filled in.
      </p>

      {step < 3 ? (
        <p className="mt-6 text-sm font-medium text-stone-600">Step {step + 1} of 3</p>
      ) : null}

      {step === 0 ? (
        <ChoiceGroup
          label="Where are you starting from?"
          options={qualifications.map((item) => ({
            id: item.id,
            label: item.label,
            detail: item.detail,
          }))}
          value={qualification}
          onChange={setQualification}
        />
      ) : null}

      {step === 1 ? (
        <ChoiceGroup
          label="What German can you use today?"
          hint="If you have not started, choose A1."
          options={levels.map((item) => ({ id: item, label: item }))}
          value={level}
          onChange={setLevel}
        />
      ) : null}

      {step === 2 ? (
        <ChoiceGroup
          label="What do you want to do next?"
          options={goals.map((item) => ({ id: item.id, label: item.label }))}
          value={goal}
          onChange={setGoal}
        />
      ) : null}

      {step === 3 && result && level ? (
        <div className="mt-6 rounded-xl bg-[#ecfdf5] p-5 text-stone-900">
          <p className="text-sm font-medium text-[#0F5132]">Recommended pathway</p>
          <p className="mt-1 text-2xl font-semibold text-[#0F5132]">{pathwayTitle(result.pathway)}</p>
          <p className="mt-3 text-base leading-relaxed">{result.reason}</p>
          {result.adjusted ? (
            <p className="mt-2 text-sm text-stone-700">
              This differs from the goal you picked, because the qualification and the visa route have to match.
            </p>
          ) : null}
          <p className="mt-3 text-base leading-relaxed">{result.language}</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/register?pathway=${result.pathway}&level=${level}`}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128]"
            >
              Create account on this pathway
            </Link>
            <Button type="button" variant="outline" className="h-11" onClick={restart}>
              Start over
            </Button>
          </div>
        </div>
      ) : null}

      {step < 3 ? (
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={step === 0}
            onClick={() => setStep((current) => Math.max(0, current - 1))}
          >
            Back
          </Button>
          <Button
            type="button"
            className="h-11"
            disabled={
              (step === 0 && !qualification) || (step === 1 && !level) || (step === 2 && !goal)
            }
            onClick={() => setStep((current) => current + 1)}
          >
            {step === 2 ? "See my pathway" : "Continue"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ChoiceGroup<T extends string>({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  options: { id: T; label: string; detail?: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="mt-4">
      <legend className="text-base font-medium text-stone-950">{label}</legend>
      {hint ? <p className="mt-1 text-sm text-stone-700">{hint}</p> : null}
      <div className="mt-3 grid gap-2">
        {options.map((option) => {
          const selected = value === option.id;
          return (
            <label
              key={option.id}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 ${
                selected ? "border-[#0F5132] bg-[#ecfdf5]" : "border-stone-200 bg-white"
              }`}
            >
              <input
                type="radio"
                name={label}
                value={option.id}
                checked={selected}
                onChange={() => onChange(option.id)}
                className="mt-1 size-4 accent-[#0F5132]"
              />
              <span>
                <span className="block text-base font-medium text-stone-950">{option.label}</span>
                {option.detail ? (
                  <span className="mt-1 block text-sm text-stone-700">{option.detail}</span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
