import { AuthLayout } from "@/app/(auth)/auth-layout";
import { InvitationAcceptance } from "@/models/invitations/components/invitation-acceptance";

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <AuthLayout><InvitationAcceptance token={token} /></AuthLayout>;
}
