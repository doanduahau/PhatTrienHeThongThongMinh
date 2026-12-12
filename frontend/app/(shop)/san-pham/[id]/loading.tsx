import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-shell px-5 py-6 sm:py-8 lg:px-10">
      <Skeleton className="mb-6 h-4 w-full max-w-72" />
      <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2 lg:gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_19rem]">
        <Skeleton className="aspect-[4/3] w-full" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-full max-w-40" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-full max-w-40" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    </div>
  );
}
