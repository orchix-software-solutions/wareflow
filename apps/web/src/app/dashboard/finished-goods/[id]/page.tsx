"use client";

import { use } from "react";
import { ItemDetailPage } from "@/components/products/items";

export default function ViewFinishedGoodPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ItemDetailPage itemCategory="finished_good" id={id} />;
}
