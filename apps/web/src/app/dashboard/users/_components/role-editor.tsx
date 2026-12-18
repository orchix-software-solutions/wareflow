"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Save, Trash2 } from "lucide-react";
import { ALL_PERMISSIONS, OWNER_ROLE_NAME, PERMISSION_AREAS } from "@wareflow/shared";
import { useCreateRole, useDeleteRole, useUpdateRole } from "@/hooks/roles";
import { useCan } from "@/hooks/use-can";
import { toast } from "@/lib/toast";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import type { Role } from "@/types/roles";
import { errMsg } from "./role-select-options";

const ACTIONS = ["view", "create", "edit", "delete", "adjust", "deliver", "manage"] as const;
const BACK = "/dashboard/users/roles";

export function RoleEditor({ role }: { role?: Role }) {
  const router = useRouter();
  const isOwner = role?.name === OWNER_ROLE_NAME && role.isSystem;
  const { can } = useCan();
  // Read-only for the Owner role, and for anyone without roles.manage.
  const locked = isOwner || !can("roles.manage");
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [perms, setPerms] = useState<Set<string>>(
    () => new Set(isOwner ? ALL_PERMISSIONS : (role?.permissions ?? [])),
  );
  const [nameError, setNameError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const create = useCreateRole();
  const update = useUpdateRole(role?.id ?? "");
  const del = useDeleteRole();

  const toggle = (keys: string[], on: boolean) =>
    setPerms((prev) => {
      const next = new Set(prev);
      keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
      return next;
    });
  const all = ALL_PERMISSIONS as readonly string[];

  const save = async () => {
    if (!name.trim()) return setNameError("Name is required");
    setNameError("");
    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      permissions: all.filter((p) => perms.has(p)),
    };
    try {
      if (role) await update.mutateAsync(payload);
      else await create.mutateAsync(payload);
      toast.success({
        title: role ? "Role Updated" : "Role Created",
        description: `"${payload.name}" saved.`,
      });
      router.push(BACK);
    } catch (e) {
      toast.error({ title: "Could Not Save Role", description: errMsg(e) });
    }
  };

  const remove = async () => {
    if (!role) return;
    try {
      await del.mutateAsync(role.id);
      toast.success({ title: "Role Deleted", description: `"${role.name}" has been deleted.` });
      router.push(BACK);
    } catch (e) {
      setDeleteOpen(false);
      toast.error({ title: "Could Not Delete Role", description: errMsg(e) });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {isOwner && (
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] text-slate-600">
          <Lock className="h-4 w-4" /> The Owner role always has every permission and cannot be
          edited.
        </div>
      )}
      <Card className="p-6">
        <h2 className="text-[15px] font-semibold text-slate-900">Role Details</h2>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="Name"
            required
            value={name}
            error={nameError}
            disabled={locked}
            onChange={(e) => setName(e.target.value)}
          />
          <Textarea
            label="Description"
            value={description}
            disabled={locked}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Permissions</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              {perms.size} of {all.length} selected.
            </p>
          </div>
          <Checkbox
            label="Select all"
            disabled={locked}
            checked={perms.size === all.length}
            onChange={(c) => toggle([...all], c)}
          />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-2 pr-4 font-medium">Area</th>
                {ACTIONS.map((a) => (
                  <th key={a} className="px-2 py-2 text-center font-medium capitalize">
                    {a}
                  </th>
                ))}
                <th className="px-2 py-2 text-center font-medium">All</th>
              </tr>
            </thead>
            <tbody>
              {PERMISSION_AREAS.map((area) => {
                const keys = area.actions.map((a) => `${area.key}.${a}`);
                return (
                  <tr key={area.key} className="border-b border-slate-100 align-top">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-900">{area.label}</div>
                      {"description" in area && area.description && (
                        <div className="text-[12px] text-slate-500">{area.description}</div>
                      )}
                    </td>
                    {ACTIONS.map((a) => (
                      <td key={a} className="px-2 py-3 text-center">
                        {(area.actions as readonly string[]).includes(a) && (
                          <div className="flex justify-center">
                            <Checkbox
                              disabled={locked}
                              checked={perms.has(`${area.key}.${a}`)}
                              onChange={(c) => toggle([`${area.key}.${a}`], c)}
                            />
                          </div>
                        )}
                      </td>
                    ))}
                    <td className="px-2 py-3">
                      <div className="flex justify-center">
                        <Checkbox
                          disabled={locked}
                          checked={keys.every((k) => perms.has(k))}
                          onChange={(c) => toggle(keys, c)}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <div>
          {role && !role.isSystem && !locked && (
            <Button
              variant="destructive"
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => setDeleteOpen(true)}
            >
              Delete Role
            </Button>
          )}
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => router.push(BACK)}>
            {locked ? "Back" : "Cancel"}
          </Button>
          {!locked && (
            <Button
              onClick={save}
              isLoading={create.isPending || update.isPending}
              leftIcon={<Save className="h-4 w-4" />}
            >
              {role ? "Save Changes" : "Create Role"}
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Role"
        description={`Are you sure you want to delete "${role?.name}"?`}
        warning="A role can only be deleted when no users have it."
        variant="destructive"
        confirmLabel="Delete Role"
        loading={del.isPending}
        onConfirm={remove}
      />
    </div>
  );
}
