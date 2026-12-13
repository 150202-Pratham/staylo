export function ListingGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-x-6 gap-y-10">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="space-y-3 animate-pulse">
          <div className="aspect-[20/19] w-full rounded-xl bg-[#ebebeb]" />
          <div className="space-y-2">
            <div className="flex justify-between gap-4">
              <div className="h-4 w-2/3 rounded bg-[#ebebeb]" />
              <div className="h-4 w-10 rounded bg-[#ebebeb]" />
            </div>
            <div className="h-3.5 w-4/5 rounded bg-[#f2f2f2]" />
            <div className="h-3.5 w-1/2 rounded bg-[#f2f2f2]" />
            <div className="h-4 w-20 rounded bg-[#ebebeb] pt-1" />
          </div>
        </div>
      ))}
    </div>
  );
}
