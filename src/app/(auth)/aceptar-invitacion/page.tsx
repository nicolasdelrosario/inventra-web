import { AuthLayout } from "@/app/(auth)/auth-layout";
import { InvitationAcceptance } from "@/models/invitations/components/invitation-acceptance";

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token: value } = await searchParams;
  const token = typeof value === "string" ? value : "";
  return <AuthLayout><InvitationAcceptance key={token} token={token} /></AuthLayout>;
}
