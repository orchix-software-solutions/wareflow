import { Suspense } from "react";
import { AuthLayout } from "@/components/layouts/auth-layout";
import { PageSeo } from "@/components/common/page-seo";
import { ResetPasswordForm } from "@/components/auth/forgot-password";

export default function ResetPasswordPage() {
  return (
    <AuthLayout>
      <PageSeo title="Reset Password" description="Set a new password for your WareFlow account." />
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}
