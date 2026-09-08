import React from 'react';
import { ProviderStatus, JobStatus, IssueStatus } from '../../types';

interface StatusBadgeProps {
  status: ProviderStatus | JobStatus | IssueStatus | string;
  size?: 'sm' | 'md';
  pulse?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm', pulse = false }) => {
  const normalized = status.toLowerCase();

  let styles = 'bg-slate-100 text-slate-700 border-slate-200';
  let dotColor = 'bg-slate-400';
  let label = status.replace('_', ' ');

  switch (normalized) {
    // Provider statuses
    case 'pending':
      styles = 'bg-amber-50 text-amber-800 border-amber-200';
      dotColor = 'bg-amber-500';
      label = 'Pending Approval';
      break;
    case 'approved':
      styles = 'bg-emerald-50 text-emerald-800 border-emerald-200';
      dotColor = 'bg-emerald-500';
      label = 'Approved';
      break;
    case 'rejected':
      styles = 'bg-rose-50 text-rose-800 border-rose-200';
      dotColor = 'bg-rose-500';
      label = 'Rejected';
      break;

    // Job statuses
    case 'searching':
      styles = 'bg-amber-50 text-amber-900 border-amber-200';
      dotColor = 'bg-amber-500';
      label = 'Searching Provider';
      break;
    case 'accepted':
      styles = 'bg-blue-50 text-blue-800 border-blue-200';
      dotColor = 'bg-blue-500';
      label = 'Accepted';
      break;
    case 'in_progress':
      styles = 'bg-indigo-50 text-indigo-800 border-indigo-200';
      dotColor = 'bg-indigo-500';
      label = 'In Progress';
      break;
    case 'awaiting_confirmation':
      styles = 'bg-purple-50 text-purple-800 border-purple-200';
      dotColor = 'bg-purple-500';
      label = 'Awaiting Confirm';
      break;
    case 'completed':
      styles = 'bg-emerald-50 text-emerald-800 border-emerald-200';
      dotColor = 'bg-emerald-500';
      label = 'Completed';
      break;
    case 'cancelled':
      styles = 'bg-slate-100 text-slate-600 border-slate-300';
      dotColor = 'bg-slate-400';
      label = 'Cancelled';
      break;

    // Issue statuses
    case 'open':
      styles = 'bg-rose-50 text-rose-800 border-rose-200';
      dotColor = 'bg-rose-500';
      label = 'Open Dispute';
      break;
    case 'investigating':
      styles = 'bg-amber-50 text-amber-800 border-amber-200';
      dotColor = 'bg-amber-500';
      label = 'Investigating';
      break;
    case 'resolved':
      styles = 'bg-emerald-50 text-emerald-800 border-emerald-200';
      dotColor = 'bg-emerald-500';
      label = 'Resolved';
      break;

    // Category / generic active
    case 'active':
    case 'true':
      styles = 'bg-emerald-50 text-emerald-800 border-emerald-200';
      dotColor = 'bg-emerald-500';
      label = 'Active';
      break;
    case 'inactive':
    case 'false':
      styles = 'bg-slate-100 text-slate-600 border-slate-200';
      dotColor = 'bg-slate-400';
      label = 'Inactive';
      break;
  }

  const sizeClasses = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full border tracking-wide uppercase ${sizeClasses} ${styles} whitespace-nowrap`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dotColor} ${
          pulse ? 'animate-pulse' : ''
        }`}
      />
      {label}
    </span>
  );
};
