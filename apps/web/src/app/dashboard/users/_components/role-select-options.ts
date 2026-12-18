import { useRoles } from "@/hooks/roles";

export function useRoleOptions() {
  const { data } = useRoles();
  return (data ?? []).map((r) => ({ label: r.name, value: r.id }));
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
