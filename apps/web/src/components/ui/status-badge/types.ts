export interface StatusBadgeProps {
  status: "active" | "inactive" | "pending" | "suspended" | "draft";
  size?: "sm" | "md";
}
