"use client";

import { useParams, useRouter } from "next/navigation";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { WebhookForm, webhookFormValuesToPayload } from "@/components/settings/webhooks";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { useWebhook, useUpdateWebhook } from "@/hooks/webhooks";
import { toast } from "@/lib/toast";

export default function EditWebhookPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: webhook, isLoading, isError } = useWebhook(id);
  const updateWebhook = useUpdateWebhook(id);

  usePageHeader(
    webhook ? `Edit — ${webhook.name}` : "Edit Webhook",
    "Update the configuration for this webhook.",
    undefined,
    [
      { label: "Settings", href: "/dashboard/settings" },
      { label: "Webhooks", href: "/dashboard/settings/webhooks" },
      { label: webhook?.name ?? id, href: `/dashboard/settings/webhooks/${id}` },
      { label: "Edit" },
    ],
  );
  useSeo(
    webhook ? `Edit — ${webhook.name}` : "Edit Webhook",
    "Update the configuration for this webhook.",
  );

  if (isLoading) {
    return <p className="text-[14px] text-slate-500">Loading webhook…</p>;
  }

  if (isError || !webhook) {
    return (
      <EmptyState
        title="Webhook Not Found"
        description="This webhook does not exist or has been deleted."
        action={
          <Button variant="outline" onClick={() => router.push("/dashboard/settings/webhooks")}>
            Back to Webhooks
          </Button>
        }
      />
    );
  }

  return (
    <WebhookForm
      defaultValues={webhook}
      onCancel={() => router.push(`/dashboard/settings/webhooks/${webhook.id}`)}
      submitLabel="Save Changes"
      isSubmitting={updateWebhook.isPending}
      onSubmit={async (values) => {
        try {
          await updateWebhook.mutateAsync(webhookFormValuesToPayload(values));
          toast.success({ title: "Webhook Updated", description: "Your changes have been saved." });
          router.push(`/dashboard/settings/webhooks/${webhook.id}`);
        } catch (error) {
          toast.error({
            title: "Could Not Update Webhook",
            description: error instanceof Error ? error.message : "Something went wrong.",
          });
        }
      }}
    />
  );
}
