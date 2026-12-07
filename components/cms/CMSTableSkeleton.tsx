import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export const CMSTableSkeleton: React.FC = () => {
  return (
<<<<<<< HEAD
    <div className="overflow-hidden rounded-lg border border-slate-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-soft-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
=======
    <div className="overflow-hidden rounded-lg border border-slate-200/90 dark:border-carbon-800 bg-white dark:bg-carbon-900 shadow-soft-sm">
      {/* Mobile Card Skeletons */}
      <div className="divide-y divide-slate-100 dark:divide-carbon-800 md:hidden">
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="p-4 space-y-3 animate-pulse">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-3/4 rounded-md bg-slate-200 dark:bg-carbon-800" />
                <Skeleton className="h-3 w-1/2 rounded-md bg-slate-100 dark:bg-carbon-800/70" />
              </div>
              <div className="flex gap-1.5">
                <Skeleton className="h-8 w-8 rounded-md bg-slate-100 dark:bg-carbon-800" />
                <Skeleton className="h-8 w-8 rounded-md bg-slate-100 dark:bg-carbon-800" />
              </div>
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-5 w-20 rounded-md bg-slate-100 dark:bg-carbon-800" />
              <Skeleton className="h-5 w-20 rounded-md bg-slate-100 dark:bg-carbon-800" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table Skeleton */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-800/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-carbon-400">
>>>>>>> main
              <th className="py-3.5 pl-6 pr-4">Content Item & Slug</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Author</th>
              <th className="px-4 py-3.5">Metrics</th>
              <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
            </tr>
          </thead>
<<<<<<< HEAD
          <tbody className="divide-y divide-slate-100 dark:divide-neutral-800 text-sm">
            {[1, 2, 3, 4, 5].map((idx) => (
              <tr key={idx} className="animate-pulse">
                <td className="py-4 pl-6 pr-4">
                  <Skeleton className="h-4 w-48 rounded-md" />
                  <Skeleton className="mt-1.5 h-3 w-28 rounded-md" />
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  <Skeleton className="h-6 w-20 rounded-md" />
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  <Skeleton className="h-6 w-20 rounded-md" />
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  <Skeleton className="h-4 w-24 rounded-md" />
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  <Skeleton className="h-4 w-16 rounded-md" />
                </td>
                <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    <Skeleton className="h-8 w-8 rounded-md" />
                    <Skeleton className="h-8 w-8 rounded-md" />
=======
          <tbody className="divide-y divide-slate-100 dark:divide-carbon-800 text-sm">
            {[1, 2, 3, 4, 5].map((idx) => (
              <tr key={idx} className="animate-pulse">
                <td className="py-4 pl-6 pr-4">
                  <Skeleton className="h-4 w-48 rounded-md bg-slate-200 dark:bg-carbon-800" />
                  <Skeleton className="mt-1.5 h-3 w-28 rounded-md bg-slate-100 dark:bg-carbon-800/70" />
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  <Skeleton className="h-6 w-20 rounded-md bg-slate-100 dark:bg-carbon-800" />
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  <Skeleton className="h-6 w-20 rounded-md bg-slate-100 dark:bg-carbon-800" />
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  <Skeleton className="h-4 w-24 rounded-md bg-slate-200 dark:bg-carbon-800" />
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  <Skeleton className="h-4 w-16 rounded-md bg-slate-100 dark:bg-carbon-800" />
                </td>
                <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    <Skeleton className="h-8 w-8 rounded-md bg-slate-100 dark:bg-carbon-800" />
                    <Skeleton className="h-8 w-8 rounded-md bg-slate-100 dark:bg-carbon-800" />
>>>>>>> main
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

