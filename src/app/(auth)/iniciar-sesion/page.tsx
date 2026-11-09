import { AuthLayout } from "@/app/(auth)/auth-layout";
import { LoginForm } from "@/models/auth/components/login-form";

export default function Page() {
  return (
    <AuthLayout variant="login">
      <LoginForm />
    </AuthLayout>
  );
}
