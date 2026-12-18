"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Bell, Check, CheckCircle2, PackageX, Truck, Clock } from "lucide-react";
import { HeaderBtn } from "./header-btn";
import { apiClient, type ApiError } from "@/services/api-client";
import { cn } from "@/lib/utils";

interface InboxItem {
  id: string;
  kind: "out_of_stock" | "low_stock" | "so_overdue" | "so_to_ship" | "po_late";
  severity: "critical" | "warning" | "info";
  title: string;
  body: string;
  href: string;
  at: string;
}

const KIND_ICON: Record<InboxItem["kind"], React.ElementType> = {
  out_of_stock: PackageX,
  low_stock: AlertTriangle,
  so_overdue: Clock,
  so_to_ship: Truck,
  po_late: Clock,
};

const SEVERITY_STYLE: Record<InboxItem["severity"], string> = {
  critical: "text-red-600 bg-red-50",
  warning: "text-amber-600 bg-amber-50",
  info: "text-brand-600 bg-brand-50",
};

const FILTERS = [
  { id: "all", label: "All" },
  { id: "stock", label: "Stock" },
  { id: "orders", label: "Orders" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

const isStock = (i: InboxItem) => i.kind === "out_of_stock" || i.kind === "low_stock";

// ponytail: "seen" lives in this browser only; move to a per-user table if it must sync across devices.
const SEEN_KEY = "wareflow-inbox-seen";
const loadSeen = () => new Set<string>(JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"));

function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return days < 30
    ? `${days}d ago`
    : new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function HeaderNotifications() {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [seen, setSeen] = useState<Set<string>>(new Set());

  useEffect(() => setSeen(loadSeen()), []);

  const { data: items = [], isLoading } = useQuery<InboxItem[], ApiError>({
    queryKey: ["dashboard", "inbox"],
    queryFn: () => apiClient.get<InboxItem[]>("/dashboard/inbox"),
    refetchInterval: 60_000,
  });

  const persist = (next: Set<string>) => {
    setSeen(next);
    localStorage.setItem(SEEN_KEY, JSON.stringify([...next]));
  };

  const unread = items.filter((i) => !seen.has(i.id)).length;
  const visible = items.filter(
    (i) => filter === "all" || (filter === "stock" ? isStock(i) : !isStock(i)),
  );
  const critical = items.filter((i) => i.severity === "critical").length;

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <HeaderBtn tooltip="Inbox" badge={unread} active={open}>
          <Bell className="h-[18px] w-[18px]" />
        </HeaderBtn>
      </DropdownMenu.Trigger>

      <AnimatePresence>
        {open && (
          <DropdownMenu.Portal forceMount>
            <DropdownMenu.Content align="end" sideOffset={6} asChild>
              <motion.div
                className="z-50 w-[380px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                transition={{ duration: 0.15 }}
              >
                <div className="px-4 pb-2 pt-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[14px] font-semibold text-slate-900">Inbox</p>
                    {unread > 0 && (
                      <button
                        type="button"
                        onClick={() => persist(new Set([...seen, ...items.map((i) => i.id)]))}
                        className="flex items-center gap-1 text-[12px] font-medium text-brand-600 hover:text-brand-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <p className="text-[12px] text-slate-500">
                    {items.length === 0
                      ? "Nothing needs attention"
                      : `${items.length} need attention${critical ? ` · ${critical} urgent` : ""}`}
                  </p>
                  <div className="mt-2.5 flex gap-1">
                    {FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilter(f.id)}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors",
                          filter === f.id
                            ? "bg-slate-900 text-white"
                            : "text-slate-500 hover:bg-slate-100",
                        )}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <ul className="max-h-[400px] overflow-y-auto border-t border-slate-100">
                  {isLoading && (
                    <li className="px-4 py-8 text-center text-[13px] text-slate-400">Loading…</li>
                  )}
                  {!isLoading && visible.length === 0 && (
                    <li className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                      <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                      <p className="text-[13px] font-medium text-slate-700">All clear</p>
                      <p className="text-[12px] text-slate-400">
                        Nothing here needs your attention.
                      </p>
                    </li>
                  )}
                  {visible.map((item) => {
                    const Icon = KIND_ICON[item.kind];
                    const isUnread = !seen.has(item.id);
                    return (
                      <li key={item.id} className="border-b border-slate-50 last:border-0">
                        <Link
                          href={item.href}
                          onClick={() => {
                            persist(new Set([...seen, item.id]));
                            setOpen(false);
                          }}
                          className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50"
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                              SEVERITY_STYLE[item.severity],
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                className={cn(
                                  "truncate text-[13px] leading-snug",
                                  isUnread ? "font-semibold text-slate-900" : "text-slate-700",
                                )}
                              >
                                {item.title}
                              </p>
                              <span className="shrink-0 text-[11px] text-slate-400">
                                {timeAgo(item.at)}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[12px] text-slate-500">
                              {item.body}
                            </p>
                          </div>
                          {isUnread && (
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        )}
      </AnimatePresence>
    </DropdownMenu.Root>
  );
}
