import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export const CMSTableSkeleton: React.FC = () => {
  return (
    <div className="divide-y divide-hairline border-y border-hairline">
      {[1, 2, 3, 4, 5].map((idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-3.5 animate-pulse">
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="hidden sm:block h-5 w-20" />
          <Skeleton className="hidden sm:block h-5 w-20" />
          <Skeleton className="h-8 w-16" />
        </div>
      ))}
    </div>
  );
};
