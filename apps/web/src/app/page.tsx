import { AuthLayout } from "@/components/layouts/auth-layout";
import { PageSeo } from "@/components/common/page-seo";
import { LoginForm } from "@/components/auth/login-form";

export default function RootPage() {
  return (
    <AuthLayout>
      <PageSeo
        title="Sign In"
        description="Sign in to WareFlow to manage inventory, purchases, sales, and reports across your warehouses."
      />
      <LoginForm />
    </AuthLayout>
  );
}
