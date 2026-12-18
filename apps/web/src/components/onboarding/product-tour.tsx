"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { renderToStaticMarkup } from "react-dom/server";
import { ArrowRight } from "lucide-react";
import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import { useAuthStore } from "@/store/use-auth-store";

const LOGO_PAGE = "/dashboard/settings/company";

const ARROW = renderToStaticMarkup(<ArrowRight size={14} strokeWidth={2.25} aria-hidden />);

const STEPS: DriveStep[] = [
  {
    element: '[data-tour="logo"]',
    popover: {
      title: "Welcome to WareFlow 👋",
      description:
        "This is your workspace. First things first: let's put your company logo here. A quick look around, then we'll add it.",
      side: "right",
    },
  },
  {
    element: '[data-tour="nav"]',
    popover: {
      title: "Everything in one place",
      description:
        "Products, inventory, warehouses, purchases, sales and bills of materials all live here.",
      side: "right",
    },
  },
  {
    element: '[data-tour="search"]',
    popover: { title: "Search", description: "Find any product, order or supplier." },
  },
  {
    element: '[data-tour="scanner"]',
    popover: {
      title: "Scan a barcode",
      description: "Use your camera or a handheld scanner to jump straight to a product's stock.",
    },
  },
  {
    element: '[data-tour="quick-create"]',
    popover: {
      title: "Quick create",
      description: "Start a new product, purchase order or sales order from anywhere.",
    },
  },
  {
    element: '[data-tour="inbox"]',
    popover: {
      title: "Inbox",
      description: "Low stock, overdue orders and late deliveries show up here automatically.",
    },
  },
  {
    element: '[data-tour="profile"]',
    popover: {
      title: "Your account",
      description: "Your company and profile. Sign out from here.",
      side: "right",
    },
  },
  {
    popover: {
      title: "Now, your logo",
      description:
        "Upload it once and it appears in the sidebar and on your invoices and purchase orders.",
      doneBtnText: `Add my logo ${ARROW}`,
    },
  },
];

const doneKey = (userId: string) => `wareflow-tour-done:${userId}`;

/** First-visit product tour. Runs once per user, ends on the logo upload. */
export function ProductTour() {
  const pathname = usePathname();
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);

  // Main tour: first time this user lands on the dashboard.
  useEffect(() => {
    if (!userId || pathname !== "/dashboard" || localStorage.getItem(doneKey(userId))) return;

    const tour = driver({
      showProgress: true,
      popoverClass: "wareflow-tour",
      steps: STEPS,
      onDestroyed: () => localStorage.setItem(doneKey(userId), "1"),
      onDoneClick: () => {
        tour.destroy();
        router.push(`${LOGO_PAGE}?tour=logo`);
      },
    });
    const t = setTimeout(() => tour.drive(), 600); // let the dashboard paint first
    return () => {
      clearTimeout(t);
      if (tour.isActive()) tour.destroy();
    };
  }, [userId, pathname, router]);

  // Last stop: point at the logo uploader.
  useEffect(() => {
    if (pathname !== LOGO_PAGE || !window.location.search.includes("tour=logo")) return;
    const spot = driver({ popoverClass: "wareflow-tour" });
    const t = setTimeout(
      () =>
        spot.highlight({
          element: '[data-tour="logo-upload"]',
          popover: {
            title: "Drop your logo here",
            description:
              "A square PNG, JPG or SVG works best. Then press Save Changes at the bottom of the page.",
            side: "top",
          },
        }),
      600,
    );
    return () => {
      clearTimeout(t);
      if (spot.isActive()) spot.destroy();
    };
  }, [pathname]);

  return null;
}
