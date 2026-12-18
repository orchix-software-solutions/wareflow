"use client";

import { use } from "react";
import { ItemDetailPage } from "@/components/products/items";

export default function ViewConsumablePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ItemDetailPage itemCategory="consumable" id={id} />;
}
