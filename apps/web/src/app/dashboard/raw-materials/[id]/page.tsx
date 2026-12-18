"use client";

import { use } from "react";
import { ItemDetailPage } from "@/components/products/items";

export default function ViewRawMaterialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ItemDetailPage itemCategory="raw_material" id={id} />;
}
