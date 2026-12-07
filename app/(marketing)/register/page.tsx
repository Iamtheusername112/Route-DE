import type { Metadata } from "next";
import { RegisterForm } from "@/components/register-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isGermanLevel, isPathwayId } from "@/lib/pathways";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a RouteDE account and choose your pathway.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ pathway?: string; level?: string }>;
}) {
  const params = await searchParams;
  const pathway = isPathwayId(params.pathway) ? params.pathway : "anerkennung";
  const germanLevel = isGermanLevel(params.level) ? params.level : "B1";

  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-[#0F5132]">Create account</CardTitle>
          <CardDescription className="text-stone-700">
            Your pathway checklist is created with the account. You can change the pathway before you submit.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm pathway={pathway} germanLevel={germanLevel} />
        </CardContent>
      </Card>
    </main>
  );
}
