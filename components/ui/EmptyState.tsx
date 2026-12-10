import React from "react";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  accent?: "lavender" | "mint" | "peach" | "sky";
}

const accentStyles = {
  lavender: {
    iconBox: "border-[var(--tone-lavender-border)] bg-[var(--tone-lavender-bg)] text-[var(--tone-lavender-ink)]",
    btn: "nf-btn-primary",
  },
  mint: {
    iconBox: "border-[var(--tone-mint-border)] bg-[var(--tone-mint-bg)] text-[var(--tone-mint-ink)]",
    btn: "nf-btn-mint",
  },
  peach: {
    iconBox: "border-[var(--tone-peach-border)] bg-[var(--tone-peach-bg)] text-[var(--tone-peach-ink)]",
    btn: "nf-btn-peach",
  },
  sky: {
    iconBox: "border-[var(--tone-sky-border)] bg-[var(--tone-sky-bg)] text-[var(--tone-sky-ink)]",
    btn: "nf-btn-sky",
  },
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  accent = "lavender",
}) => {
  const styles = accentStyles[accent];

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-hairline-strong bg-surface p-10 text-center">
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${styles.iconBox}`}>
        <Icon className="h-5 w-5" />
      </div>

      <h3 className="mt-3.5 text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-ink-2">{description}</p>

      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className={`${styles.btn} mt-4`}>
          {actionLabel}
        </button>
      )}
    </div>
  );
};
