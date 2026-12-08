"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPlanPrice, plans } from "@/lib/plans";

type Currency = "EUR" | "NGN";

export function PricingBoard({ signedIn }: { signedIn: boolean }) {
  const [currency, setCurrency] = useState<Currency>("EUR");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-700">Prices are listed in euro and naira. The amount does not change with a live exchange rate.</p>
        <div role="group" aria-label="Currency" className="inline-flex rounded-lg bg-white p-1 ring-1 ring-stone-200">
          <CurrencyButton currency="EUR" current={currency} onSelect={setCurrency} label="EUR €" />
          <CurrencyButton currency="NGN" current={currency} onSelect={setCurrency} label="NGN ₦" />
        </div>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.code}
            className={plan.highlighted ? "ring-2 ring-[#0F5132]" : undefined}
          >
            <CardHeader>
              <CardTitle className="text-xl text-[#0F5132]">{plan.name}</CardTitle>
              <CardDescription className="text-stone-700">{plan.summary}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold text-stone-950">{formatPlanPrice(plan, currency)}</p>
              <p className="mt-1 text-sm text-stone-700">{plan.cadence}</p>
              <ul className="mt-4 space-y-2 text-sm text-stone-800">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Link
                href={planHref(plan.code, signedIn)}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128]"
              >
                {planLabel(plan.code, plan.name, signedIn)}
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}

function planHref(code: string, signedIn: boolean): string {
  if (!signedIn) return "/register";
  if (code === "free") return "/dashboard";
  return `/billing#plan-${code}`;
}

function planLabel(code: string, name: string, signedIn: boolean): string {
  if (!signedIn) return code === "free" ? "Create a free account" : `Continue with ${name}`;
  if (code === "free") return "Go to your dashboard";
  return `Continue with ${name}`;
}

function CurrencyButton({
  currency,
  current,
  onSelect,
  label,
}: {
  currency: Currency;
  current: Currency;
  onSelect: (currency: Currency) => void;
  label: string;
}) {
  const selected = currency === current;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(currency)}
      className={`h-11 rounded-md px-4 text-sm font-medium ${
        selected ? "bg-[#0F5132] text-white" : "text-stone-800 hover:bg-stone-100"
      }`}
    >
      {label}
    </button>
  );
}
