"use client";

import { use } from "react";
import { ItemDetailPage } from "@/components/products/items";

export default function ViewSemiFinishedGoodPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ItemDetailPage itemCategory="semi_finished_good" id={id} />;
}
