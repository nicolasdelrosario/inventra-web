import { verifySession } from "@/lib/dal";
import { RBACProvider } from "@/components/providers/rbac-provider";

type Props = {
  children: React.ReactNode;
};

export default async function DashboardLayout({ children }: Props) {
  const session = await verifySession();

  return <RBACProvider session={session}>{children}</RBACProvider>;
}
