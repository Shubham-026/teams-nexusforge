import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export const KanbanSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {[1, 2, 3, 4].map((colIndex) => (
        <div
          key={colIndex}
          className="flex flex-col rounded-xl border border-hairline bg-surface p-3.5"
        >
          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-hairline">
            <div className="flex items-center gap-2">
              <Skeleton className="h-2.5 w-2.5 rounded-sm" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="h-5 w-6" />
          </div>

          <div className="flex flex-col gap-2.5">
            {[1, 2].map((cardIndex) => (
              <div key={cardIndex} className="nf-card flex flex-col justify-between p-3.5">
                <div>
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="mt-3 h-4 w-4/5" />
                  <Skeleton className="mt-1.5 h-3 w-3/5" />
                  <Skeleton className="mt-2.5 h-3 w-full" />
                </div>

                <div className="mt-3.5 pt-3 border-t border-hairline flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-7 w-7" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                  <Skeleton className="h-7 w-12" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
