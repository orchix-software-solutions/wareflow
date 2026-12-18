"use client";

import { Sidebar } from "./sidebar";
import { MobileNav } from "./mobile-nav";
import { DashboardHeader } from "./header";
import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { useRoutePermission, useSyncMe } from "@/hooks/use-can";
import { ProductTour } from "@/components/onboarding/product-tour";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

/** Root dashboard layout with responsive sidebar/mobile nav, global page header, and main content area */
export function DashboardLayout({ children }: DashboardLayoutProps) {
  useSyncMe();
  const { allowed } = useRoutePermission();
  return (
    <div className="flex h-screen bg-white">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <DashboardHeader />
        <main className="flex flex-1 flex-col overflow-y-auto px-4 py-6 pb-36 sm:px-6 lg:pb-6">
          {allowed ? (
            children
          ) : (
            <div className="m-auto flex max-w-sm flex-col items-center gap-3 text-center">
              <ShieldOff className="h-10 w-10 text-slate-400" />
              <h1 className="text-lg font-semibold text-slate-900">
                You don&apos;t have access to this page
              </h1>
              <p className="text-sm text-slate-500">
                Ask an administrator to update your role if you need it.
              </p>
              <Link
                href="/dashboard"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Back to dashboard
              </Link>
            </div>
          )}
        </main>
      </div>
      <MobileNav />
      <ProductTour />
    </div>
  );
}
