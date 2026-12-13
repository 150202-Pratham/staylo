import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const listingId = Number(id);
  if (Number.isNaN(listingId) || listingId <= 0) {
    notFound();
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ListingDetailClient listingId={listingId} />
    </Suspense>
  );
}
