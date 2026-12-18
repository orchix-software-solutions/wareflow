"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useCreateUser } from "@/hooks/users";
import { toast } from "@/lib/toast";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { errMsg, useRoleOptions } from "../_components/role-select-options";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CreateUserPage() {
  usePageHeader("New User", "Add a team member and assign a role.");
  useSeo("New User", "Add a new user.");
  const router = useRouter();
  const createUser = useCreateUser();
  const roleOptions = useRoleOptions();
  const [v, setV] = useState({
    firstName: "",
    lastName: "",
    email: "",
    roleId: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof v) => (val: string) => setV((p) => ({ ...p, [k]: val }));

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!v.firstName.trim()) e.firstName = "First name is required";
    if (!v.lastName.trim()) e.lastName = "Last name is required";
    if (!EMAIL_RE.test(v.email.trim())) e.email = "Enter a valid email";
    if (!v.roleId) e.roleId = "Select a role";
    if (v.password.length < 8) e.password = "Password must be at least 8 characters";
    if (v.confirm !== v.password) e.confirm = "Passwords do not match";
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      await createUser.mutateAsync({
        firstName: v.firstName.trim(),
        lastName: v.lastName.trim(),
        email: v.email.trim(),
        roleId: v.roleId,
        password: v.password,
      });
      toast.success({
        title: "User Created",
        description: `${v.firstName.trim()} has been added.`,
      });
      router.push("/dashboard/users");
    } catch (error) {
      toast.error({ title: "Could Not Create User", description: errMsg(error) });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">User Details</h2>
        <p className="mt-0.5 text-[13px] text-slate-500">Name, email, role and initial password.</p>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="First Name"
            required
            value={v.firstName}
            error={errors.firstName}
            onChange={(e) => set("firstName")(e.target.value)}
          />
          <Input
            label="Last Name"
            required
            value={v.lastName}
            error={errors.lastName}
            onChange={(e) => set("lastName")(e.target.value)}
          />
          <Input
            label="Email"
            type="email"
            required
            value={v.email}
            error={errors.email}
            onChange={(e) => set("email")(e.target.value)}
          />
          <Select
            label="Role"
            required
            options={roleOptions}
            value={v.roleId}
            onValueChange={set("roleId")}
            placeholder="Select a role"
            error={errors.roleId}
          />
          <Input
            label="Password"
            type="password"
            required
            value={v.password}
            error={errors.password}
            hint="At least 8 characters."
            onChange={(e) => set("password")(e.target.value)}
          />
          <Input
            label="Confirm Password"
            type="password"
            required
            value={v.confirm}
            error={errors.confirm}
            onChange={(e) => set("confirm")(e.target.value)}
          />
        </div>
      </Card>
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => router.push("/dashboard/users")}>
          Cancel
        </Button>
        <Button
          onClick={submit}
          isLoading={createUser.isPending}
          leftIcon={<Save className="h-4 w-4" />}
        >
          Create User
        </Button>
      </div>
    </div>
  );
}
