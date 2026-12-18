import { AuthLayout } from "@/components/layouts/auth-layout";
import { PageSeo } from "@/components/common/page-seo";
import { ForgotPasswordForm } from "@/components/auth/forgot-password";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout>
      <PageSeo title="Forgot Password" description="Reset your WareFlow account password." />
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
