import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Layers } from "lucide-react";

interface CategoryPlaceholderProps {
  title: string;
  phase: string;
  description: string;
}

export const CategoryPlaceholderPage: React.FC<CategoryPlaceholderProps> = ({
  title,
  phase,
  description,
}) => {
  return (
    <div className="p-8 max-w-3xl mx-auto mt-10">
      <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] space-y-4">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-500 text-xs font-mono">
          <Layers className="w-3.5 h-3.5" />
          <span>{phase}</span>
        </div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
        <div className="pt-2 flex items-center gap-3">
          <Link
            to="/arena"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
          >
            <span>Open Coding Arena</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/"
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};
