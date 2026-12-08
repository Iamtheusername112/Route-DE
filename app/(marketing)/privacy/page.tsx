import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How RouteDE stores and uses account data.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="text-sm font-medium text-[#0F5132]">Privacy</p>
      <h1 className="mt-2 text-4xl font-semibold text-stone-950">Privacy</h1>
      <p className="mt-3 text-sm text-stone-600">8 December 2026</p>
      <div className="mt-8 grid gap-6 text-base leading-relaxed text-stone-800">
        <p>
          RouteDE stores the information needed to run your account, your practice, and your subscription.
          Questions and deletion requests go to{" "}
          <a className="font-medium text-[#0F5132] underline-offset-4 hover:underline" href="mailto:iwufrancis56@gmail.com">
            iwufrancis56@gmail.com
          </a>
          .
        </p>
        <section className="grid gap-2">
          <h2 className="text-xl font-semibold text-stone-950">What we store</h2>
          <p>
            The account holds your name, email, password hash, pathway, and German level. Practice holds the
            German answers you submit and the scores and corrections returned for them. The CV builder holds
            the Lebenslauf or Anschreiben drafts you generate. The visa tracker holds which checklist steps
            you have marked done. Billing holds the plan, the provider, the period end, and a record of each
            payment reference, amount, and status.
          </p>
        </section>
        <section className="grid gap-2">
          <h2 className="text-xl font-semibold text-stone-950">Who receives it</h2>
          <p>
            Stripe receives the euro checkout, and Flutterwave receives the naira checkout. Those providers
            process the card payment on their own pages. When you ask for a review or a document draft, the
            text of that request is sent to the Neon AI Gateway so the model can answer. A password reset
            email goes to the address on the account.
          </p>
        </section>
        <section className="grid gap-2">
          <h2 className="text-xl font-semibold text-stone-950">Session cookie</h2>
          <p>
            After you log in, the browser stores a cookie named <span className="font-medium">routede_session</span>.
            It is httpOnly, lasts 7 days, and is how the app knows the request is yours. Logging out clears it.
          </p>
        </section>
        <section className="grid gap-2">
          <h2 className="text-xl font-semibold text-stone-950">How long it stays</h2>
          <p>
            Account, practice, document, checklist, and payment rows stay while the account exists. A password
            reset link expires after one hour. Email{" "}
            <a className="font-medium text-[#0F5132] underline-offset-4 hover:underline" href="mailto:iwufrancis56@gmail.com">
              iwufrancis56@gmail.com
            </a>{" "}
            to ask for the account and its rows to be deleted. Payment records may be kept where a provider or
            a tax rule requires a copy of the transaction.
          </p>
          <p>
            The <Link className="font-medium text-[#0F5132] underline-offset-4 hover:underline" href="/terms">terms</Link>{" "}
            explain what the product does and how plans are billed.
          </p>
        </section>
      </div>
    </main>
  );
}
