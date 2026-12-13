import { Suspense } from "react";
import { HomeClient } from "@/components/HomeClient";
import { ListingGridSkeleton } from "@/components/ListingGridSkeleton";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1760px] mx-auto px-6 md:px-10 lg:px-20 py-24">
          <ListingGridSkeleton count={12} />
        </div>
      }
    >
      <HomeClient />
    </Suspense>
  );
}
