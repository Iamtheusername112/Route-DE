"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BrandLoader, holdBrandLoader } from "@/components/brand-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pathways, type PathwayId } from "@/lib/pathways";

type Section = { heading: string; body: string };

export type SavedDocument = {
  id: number;
  title: string;
  docType: string;
  sections: Section[];
};

const fieldClass =
  "min-h-36 w-full rounded-lg border border-input bg-white px-3 py-2 text-base text-stone-950 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

export function CvBuilder({
  pathway,
  unlocked,
  documents,
}: {
  pathway: PathwayId;
  unlocked: boolean;
  documents: SavedDocument[];
}) {
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(documents);
  const [current, setCurrent] = useState<SavedDocument | null>(documents[0] ?? null);
  const [writing, setWriting] = useState(documents.length === 0);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!unlocked) return;
    const form = new FormData(event.currentTarget);
    const started = Date.now();
    setPending(true);
    try {
      const response = await fetch("/api/ai/generate-cv", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          docType: form.get("docType"),
          targetRole: form.get("targetRole"),
          pathway: form.get("pathway"),
          backgroundSummary: form.get("backgroundSummary"),
        }),
      });
      const body = (await response.json()) as {
        ok?: boolean;
        error?: string;
        documentId?: number;
        title?: string;
        sections?: Section[];
      };
      if (!response.ok || !body.ok || !body.documentId || !body.title || !body.sections) {
        toast.error(body.error ?? "Could not draft the document");
        return;
      }
      const next: SavedDocument = {
        id: body.documentId,
        title: body.title,
        docType: String(form.get("docType") ?? ""),
        sections: body.sections,
      };
      setSaved((items) => [next, ...items]);
      setCurrent(next);
      setWriting(false);
      toast.success("Document drafted");
    } catch {
      toast.error("Could not draft the document");
    } finally {
      await holdBrandLoader(started);
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {pending ? <BrandLoader label="Drafting your document" /> : null}
      <section className={writing ? "rounded-xl bg-white p-5 ring-1 ring-stone-200" : "hidden rounded-xl bg-white p-5 ring-1 ring-stone-200 lg:block"}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-stone-950">New draft</h2>
          {current ? (
            <button
              type="button"
              onClick={() => setWriting(false)}
              className="text-sm font-medium text-[#0F5132] lg:hidden"
            >
              Back to the draft
            </button>
          ) : null}
        </div>
        {unlocked ? (
          <form onSubmit={onSubmit} className="mt-4 grid gap-4">
            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium text-stone-800">Document</legend>
              <label className="flex items-center gap-2 text-sm text-stone-800">
                <input type="radio" name="docType" value="lebenslauf" defaultChecked />
                Lebenslauf
              </label>
              <label className="flex items-center gap-2 text-sm text-stone-800">
                <input type="radio" name="docType" value="anschreiben" />
                Anschreiben
              </label>
            </fieldset>
            <div className="grid gap-2">
              <Label htmlFor="targetRole">Target role</Label>
              <Input id="targetRole" name="targetRole" required maxLength={120} className="h-11" placeholder="Pflegefachkraft" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pathway">Pathway</Label>
              <select
                id="pathway"
                name="pathway"
                defaultValue={pathway}
                className="h-11 w-full rounded-lg border border-input bg-white px-3 text-sm text-stone-950"
              >
                {pathways.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="backgroundSummary">Your background</Label>
              <textarea
                id="backgroundSummary"
                name="backgroundSummary"
                required
                maxLength={4000}
                className={fieldClass}
                placeholder="Qualification, years of practice, wards, and the German you already have."
              />
            </div>
            <Button type="submit" className="h-11" disabled={pending}>
              {pending ? "Drafting…" : "Draft document"}
            </Button>
          </form>
        ) : (
          <div className="mt-4 rounded-lg bg-emerald-50 px-4 py-4">
            <p className="text-sm leading-relaxed text-stone-800">
              The Lebenslauf and Anschreiben builder is part of Pro and Sprint.
            </p>
            <Link
              href="/billing"
              className="mt-3 inline-flex h-11 items-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128]"
            >
              Go to billing
            </Link>
          </div>
        )}
      </section>

      <section className={writing ? "hidden gap-4 lg:grid" : "grid gap-4"}>
        {current ? (
          <button
            type="button"
            onClick={() => setWriting(true)}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128] lg:hidden"
          >
            Edit what I wrote
          </button>
        ) : null}
        {current ? (
          <article className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
            <h2 className="text-lg font-semibold text-stone-950">{current.title}</h2>
            <div className="mt-4 grid gap-4">
              {current.sections.map((section) => (
                <div key={`${current.id}-${section.heading}`}>
                  <h3 className="text-sm font-semibold text-[#0F5132]">{section.heading}</h3>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-stone-800">{section.body}</p>
                </div>
              ))}
            </div>
          </article>
        ) : (
          <article className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
            <h2 className="text-lg font-semibold text-stone-950">Saved drafts</h2>
            <p className="mt-2 text-sm text-stone-700">Drafts you create will appear here.</p>
          </article>
        )}
        {saved.length > 1 ? (
          <ul className="grid gap-2">
            {saved.map((document) => (
              <li key={document.id}>
                <button
                  type="button"
                  onClick={() => setCurrent(document)}
                  className="w-full rounded-lg bg-white px-3 py-3 text-left text-sm ring-1 ring-stone-200 hover:ring-[#059669]"
                >
                  <span className="font-medium text-stone-950">{document.title}</span>
                  <span className="mt-1 block text-xs text-stone-600">
                    {document.docType === "anschreiben" ? "Anschreiben" : "Lebenslauf"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
