"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Save } from "lucide-react";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { useResetUserPassword, useUpdateUser, useUser } from "@/hooks/users";
import { useAuthStore } from "@/store/use-auth-store";
import { toast } from "@/lib/toast";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FullPageSpinner } from "@/components/common/full-page-spinner";
import { ErrorState } from "@/components/common/error-state";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { errMsg, useRoleOptions } from "../_components/role-select-options";

export default function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  usePageHeader("Edit User", "Update name, role and access.");
  useSeo("Edit User", "Update user details.");
  const router = useRouter();
  const me = useAuthStore((s) => s.user);
  const { data: user, isLoading, error, refetch } = useUser(id);
  const update = useUpdateUser(id);
  const reset = useResetUserPassword(id);
  const roleOptions = useRoleOptions();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [roleId, setRoleId] = useState("");
  const [statusOpen, setStatusOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwError, setPwError] = useState("");

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
      setRoleId(user.role.id);
    }
  }, [user]);

  if (isLoading) return <FullPageSpinner />;
  if (error || !user)
    return <ErrorState title="User not found" message={error?.message} onRetry={() => refetch()} />;

  const isSelf = me?.id === user.id;

  const save = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      toast.error({ title: "Missing Name", description: "First and last name are required." });
      return;
    }
    try {
      await update.mutateAsync({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...(isSelf ? {} : { roleId }),
      });
      toast.success({ title: "User Updated", description: "Your changes have been saved." });
      router.push("/dashboard/users");
    } catch (e) {
      toast.error({ title: "Could Not Update User", description: errMsg(e) });
    }
  };

  const toggleActive = async () => {
    try {
      await update.mutateAsync({ isActive: !user.isActive });
      toast.success({
        title: user.isActive ? "User Deactivated" : "User Reactivated",
        description: `${user.firstName} ${user.lastName} is now ${user.isActive ? "inactive" : "active"}.`,
      });
      setStatusOpen(false);
    } catch (e) {
      toast.error({ title: "Could Not Change Status", description: errMsg(e) });
    }
  };

  const doReset = async () => {
    if (pw.length < 8) return setPwError("Password must be at least 8 characters");
    if (pw !== pwConfirm) return setPwError("Passwords do not match");
    setPwError("");
    try {
      await reset.mutateAsync({ password: pw });
      toast.success({ title: "Password Reset", description: "The new password is active." });
      setPwOpen(false);
      setPw("");
      setPwConfirm("");
    } catch (e) {
      toast.error({ title: "Could Not Reset Password", description: errMsg(e) });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">
          {user.firstName} {user.lastName}
          {isSelf && <span className="ml-2 text-[13px] font-normal text-slate-500">(you)</span>}
        </h2>
        <p className="mt-0.5 text-[13px] text-slate-500">{user.email}</p>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="First Name"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <Input
            label="Last Name"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
          <Select
            label="Role"
            options={roleOptions}
            value={roleId}
            onValueChange={setRoleId}
            disabled={isSelf}
            hint={isSelf ? "You cannot change your own role." : undefined}
          />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Access</h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            leftIcon={<KeyRound className="h-4 w-4" />}
            onClick={() => setPwOpen(true)}
          >
            Reset Password
          </Button>
          <Button
            variant={user.isActive ? "destructive" : "outline"}
            disabled={isSelf}
            onClick={() => setStatusOpen(true)}
          >
            {user.isActive ? "Deactivate User" : "Reactivate User"}
          </Button>
          {isSelf && (
            <span className="text-[13px] text-slate-500">You cannot deactivate yourself.</span>
          )}
        </div>
      </Card>

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => router.push("/dashboard/users")}>
          Cancel
        </Button>
        <Button onClick={save} isLoading={update.isPending} leftIcon={<Save className="h-4 w-4" />}>
          Save Changes
        </Button>
      </div>

      <ConfirmDialog
        open={statusOpen}
        onOpenChange={setStatusOpen}
        title={user.isActive ? "Deactivate User" : "Reactivate User"}
        description={
          user.isActive
            ? `${user.firstName} will no longer be able to sign in.`
            : `${user.firstName} will be able to sign in again.`
        }
        variant={user.isActive ? "destructive" : "default"}
        confirmLabel={user.isActive ? "Deactivate" : "Reactivate"}
        loading={update.isPending}
        onConfirm={toggleActive}
      />

      <Dialog
        open={pwOpen}
        onOpenChange={setPwOpen}
        title="Reset Password"
        description={`Set a new password for ${user.firstName} ${user.lastName}.`}
      >
        <div className="flex flex-col gap-4">
          <Input
            label="New Password"
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <Input
            label="Confirm Password"
            type="password"
            value={pwConfirm}
            onChange={(e) => setPwConfirm(e.target.value)}
            error={pwError}
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setPwOpen(false)}>
              Cancel
            </Button>
            <Button onClick={doReset} isLoading={reset.isPending}>
              Reset Password
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
