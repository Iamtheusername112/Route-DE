import { AccountForms } from "@/components/account-forms";
import { getSessionUser } from "@/lib/auth";
import { isGermanLevel, isPathwayId } from "@/lib/pathways";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user || !isPathwayId(user.pathway) || !isGermanLevel(user.germanLevel)) return null;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold text-stone-950">Account</h1>
      <p className="mt-2 max-w-2xl text-base text-stone-700">
        Keep your pathway and German level current, and change your password while you are signed in.
      </p>
      <AccountForms email={user.email} pathway={user.pathway} germanLevel={user.germanLevel} />
    </main>
  );
}
