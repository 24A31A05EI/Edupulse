import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  Minus,
} from "lucide-react";
import type {
  AlertCategory,
  AlertReviewStatus,
  InterventionStatus,
  ProgressStatus,
} from "../types/edupulse";

export function AlertCategoryIndicator({ category }: { category: AlertCategory }) {
  if (category === "Needs Review") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
        Needs Review
      </span>
    );
  }
  if (category === "Monitor") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        Monitor
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
      No Current Alert
    </span>
  );
}

export function ReviewStatusText({ status }: { status: AlertReviewStatus }) {
  const colorMap: Record<AlertReviewStatus, string> = {
    "Pending Review": "text-amber-700",
    Acknowledged: "text-blue-700",
    "Intervention Created": "text-emerald-700",
    Dismissed: "text-slate-500",
  };
  return <span className={`text-xs font-medium whitespace-nowrap ${colorMap[status]}`}>{status}</span>;
}

export function InterventionStatusText({ status }: { status: InterventionStatus }) {
  const colorMap: Record<InterventionStatus, string> = {
    Pending: "text-amber-700",
    Contacted: "text-indigo-700",
    "In Progress": "text-blue-700",
    Resolved: "text-emerald-700",
    Closed: "text-slate-600",
  };
  return <span className={`text-xs font-semibold whitespace-nowrap ${colorMap[status]}`}>{status}</span>;
}

export function ProgressStatusIndicator({ status }: { status: ProgressStatus }) {
  if (status === "Improving") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        Improving
      </span>
    );
  }
  if (status === "Declining") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap">
        <ArrowDownRight className="w-3.5 h-3.5 text-red-600 shrink-0" />
        Declining
      </span>
    );
  }
  if (status === "Insufficient data") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 whitespace-nowrap">
        <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        Insufficient data
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Minus className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      Stable
    </span>
  );
}
