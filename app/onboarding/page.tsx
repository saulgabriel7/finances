import { redirect } from "next/navigation";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { requireAuthorizedUser } from "@/lib/auth";

export default async function OnboardingPage() {
  const authorized = await requireAuthorizedUser({ allowIncomplete: true });
  if (authorized.onboardingCompleted) redirect("/dashboard");
  return <OnboardingFlow firstName={authorized.name.split(" ")[0]} />;
}
