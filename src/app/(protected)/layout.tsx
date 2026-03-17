import { verifySession } from "@/lib/dal";

type Props = {
  children: React.ReactNode;
};

export default async function ProtectedLayout({ children }: Props) {
  await verifySession();

  return <>{children}</>;
}
