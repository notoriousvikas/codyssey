import React from "react";

interface DifficultyBadgeProps {
  difficulty: string;
}

export const DifficultyBadge: React.FC<DifficultyBadgeProps> = ({ difficulty }) => {
  const styles: Record<string, string> = {
    Easy: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    Medium: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
    Hard: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${
        styles[difficulty] || "text-slate-400 bg-slate-500/10 border-slate-500/20"
      }`}
    >
      {difficulty}
    </span>
  );
};
