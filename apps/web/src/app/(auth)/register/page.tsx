import { AuthLayout } from "@/components/layouts/auth-layout";
import { PageSeo } from "@/components/common/page-seo";
import { RegisterForm } from "@/components/auth/register-form";

export default function RegisterPage() {
  return (
    <AuthLayout>
      <PageSeo title="Create Account" description="Create your WareFlow workspace." />
      <RegisterForm />
    </AuthLayout>
  );
}
