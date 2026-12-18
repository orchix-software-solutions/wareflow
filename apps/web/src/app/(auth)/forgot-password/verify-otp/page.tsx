import { Suspense } from "react";
import { AuthLayout } from "@/components/layouts/auth-layout";
import { PageSeo } from "@/components/common/page-seo";
import { VerifyOtpForm } from "@/components/auth/forgot-password";

export default function VerifyOtpPage() {
  return (
    <AuthLayout>
      <PageSeo
        title="Verify Code"
        description="Enter the verification code sent to your account."
      />
      <Suspense>
        <VerifyOtpForm />
      </Suspense>
    </AuthLayout>
  );
}
