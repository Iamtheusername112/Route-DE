export type PlanCode = "free" | "pro_monthly" | "sprint_quarterly";

export type Plan = {
  code: PlanCode;
  name: string;
  eur: number;
  ngn: number;
  cadence: string;
  summary: string;
  features: string[];
  highlighted: boolean;
};

export const plans: Plan[] = [
  {
    code: "free",
    name: "Free",
    eur: 0,
    ngn: 0,
    cadence: "No charge",
    summary: "Try the drills before you commit.",
    features: [
      "2 lifetime AI reviews",
      "Free-preview Fallbeispiele",
      "Visa checklist for your pathway",
    ],
    highlighted: false,
  },
  {
    code: "pro_monthly",
    name: "Pro",
    eur: 29,
    ngn: 45000,
    cadence: "per month",
    summary: "Steady practice while you prepare the file.",
    features: [
      "250 AI requests every 30 days",
      "Full Fallbeispiele studio",
      "Lebenslauf and Anschreiben builder",
      "Visa checklist for your pathway",
    ],
    highlighted: true,
  },
  {
    code: "sprint_quarterly",
    name: "Sprint",
    eur: 79,
    ngn: 120000,
    cadence: "every 90 days",
    summary: "A quarter of focused preparation.",
    features: [
      "250 AI requests per cycle",
      "Full Fallbeispiele studio",
      "Lebenslauf and Anschreiben builder",
      "Visa checklist for your pathway",
    ],
    highlighted: false,
  },
];

export const paidPlanCodes = ["pro_monthly", "sprint_quarterly"] as const;

export type PaidPlanCode = (typeof paidPlanCodes)[number];

export function isPaidPlanCode(value: string): value is PaidPlanCode {
  return paidPlanCodes.some((code) => code === value);
}

export function paidPlan(code: PaidPlanCode): Plan {
  const plan = plans.find((item) => item.code === code);
  if (!plan) throw new Error("Unknown plan");
  return plan;
}

export function euroMinor(code: PaidPlanCode): number {
  return paidPlan(code).eur * 100;
}

export function nairaAmount(code: PaidPlanCode): number {
  return paidPlan(code).ngn;
}

export function formatPlanPrice(plan: Plan, currency: "EUR" | "NGN"): string {
  if (currency === "EUR") {
    return plan.eur === 0 ? "€0" : `€${plan.eur}`;
  }
  if (plan.ngn === 0) return "₦0";
  const grouped = plan.ngn.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `₦${grouped}`;
}
