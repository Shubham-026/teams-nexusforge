import React from "react";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

/**
 * Strict soft square/rectangle Skeleton component.
 * STRICT RULE: No pill shapes (rounded-full).
 */
export const Skeleton: React.FC<SkeletonProps> = ({ className = "", ...props }) => {
  return (
    <div
<<<<<<< HEAD
      className={`animate-pulse rounded-md bg-slate-200/70 dark:bg-neutral-800 ${className}`}
=======
      className={`animate-pulse rounded-md bg-slate-200/70 dark:bg-carbon-800 ${className}`}
>>>>>>> main
      {...props}
    />
  );
};

