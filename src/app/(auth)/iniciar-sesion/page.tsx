import { AuthLayout } from "@/app/(auth)/auth-layout";
import { LoginForm } from "@/models/auth/components/login-form";

export default async function Page({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const { returnTo } = await searchParams;
  return (
    <AuthLayout>
      <LoginForm returnTo={returnTo} />
    </AuthLayout>
  );
}
