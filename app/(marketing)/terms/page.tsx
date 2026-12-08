import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for using RouteDE.",
};

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-sm font-medium text-[#0F5132]">Terms</p>
      <h1 className="mt-2 text-4xl font-semibold text-stone-950">Terms of use</h1>
      <p className="mt-3 text-sm text-stone-600">8 December 2026</p>
      <div className="mt-8 grid gap-6 text-base leading-relaxed text-stone-800">
        <p>
          RouteDE is a study product for people preparing a nursing pathway to Germany. These terms cover the
          account, the practice tools, and the paid plans. Questions about them go to{" "}
          <a className="font-medium text-[#0F5132] underline-offset-4 hover:underline" href="mailto:iwufrancis56@gmail.com">
            iwufrancis56@gmail.com
          </a>
          .
        </p>
        <section className="grid gap-2">
          <h2 className="text-xl font-semibold text-stone-950">The product</h2>
          <p>
            Exam Studio grades practice answers. The CV builder drafts a Lebenslauf or Anschreiben. The visa
            tracker is a personal checklist. RouteDE is a study aid. Recognition bodies, language examiners,
            employers, and embassies make their own decisions. Check every draft before you send it.
          </p>
        </section>
        <section className="grid gap-2">
          <h2 className="text-xl font-semibold text-stone-950">Accounts</h2>
          <p>
            You need an account to use the dashboard. Keep the password private. You can ask for a reset link
            from the log-in page. The link expires after one hour and works once. You are responsible for the
            answers and career details you submit.
          </p>
        </section>
        <section className="grid gap-2">
          <h2 className="text-xl font-semibold text-stone-950">Plans and payment</h2>
          <p>
            Free includes 2 AI reviews for the life of the account and the preview exercises. Pro is the monthly
            plan. Sprint covers 90 days. Each paid plan includes 250 AI requests in a 30-day cycle. Prices are
            shown on the <Link className="font-medium text-[#0F5132] underline-offset-4 hover:underline" href="/pricing">pricing page</Link>{" "}
            in euro and naira. Stripe checks out in euro. Flutterwave checks out in naira.
          </p>
          <p>
            A plan that is already active cannot be bought again until that period ends. The other plan stays
            available. Paying starts a period from the day the payment is confirmed. The end date is shown on
            Billing.
          </p>
        </section>
        <section className="grid gap-2">
          <h2 className="text-xl font-semibold text-stone-950">Acceptable use</h2>
          <p>
            Use RouteDE for your own preparation. Do not attempt to break the service, take another person’s
            account, or submit material you do not have the right to use. We may suspend an account that abuses
            the AI allowance or the payment flow.
          </p>
        </section>
      </div>
    </main>
  );
}
