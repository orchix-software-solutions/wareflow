"use client";

import { useRouter } from "next/navigation";
import { usePageHeader } from "@/hooks/use-page-header";
import { useSeo } from "@/hooks/use-seo";
import { WebhookForm, webhookFormValuesToPayload } from "@/components/settings/webhooks";
import { useCreateWebhook } from "@/hooks/webhooks";
import { toast } from "@/lib/toast";

export default function CreateWebhookPage() {
  const router = useRouter();
  const createWebhook = useCreateWebhook();

  usePageHeader(
    "Create Webhook",
    "Register a new endpoint to receive real-time event notifications.",
    undefined,
    [
      { label: "Settings", href: "/dashboard/settings" },
      { label: "Webhooks", href: "/dashboard/settings/webhooks" },
      { label: "Create" },
    ],
  );
  useSeo("Create Webhook", "Register a new endpoint to receive real-time event notifications.");

  return (
    <WebhookForm
      onCancel={() => router.push("/dashboard/settings/webhooks")}
      submitLabel="Create Webhook"
      isSubmitting={createWebhook.isPending}
      onSubmit={async (values) => {
        try {
          const webhook = await createWebhook.mutateAsync(webhookFormValuesToPayload(values));
          toast.success({
            title: "Webhook Created",
            description: `"${webhook.name}" is now active.`,
          });
          router.push("/dashboard/settings/webhooks");
        } catch (error) {
          toast.error({
            title: "Could Not Create Webhook",
            description: error instanceof Error ? error.message : "Something went wrong.",
          });
        }
      }}
    />
  );
}
