import React from 'react';
import { formatBookingTypeLabel, formatJobStatusLabel } from '../../lib/domain';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
  pulse?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'sm',
  pulse = false,
}) => {
  const normalized = (status || '').trim().toLowerCase();

  let styles = 'bg-[#EEF1EB] text-[#425049] border-[#D5DCD0]';
  let dotColor = 'bg-[#6F7E76]';
  let label = normalized.replace(/_/g, ' ');

  switch (normalized) {
    // Provider statuses
    case 'pending':
      styles = 'bg-amber-50 text-amber-900 border-amber-200';
      dotColor = 'bg-amber-500';
      label = 'Pending review';
      break;
    case 'approved':
      styles = 'bg-[#E9F3EE] text-[#183E34] border-[#BFD6CA]';
      dotColor = 'bg-[#183E34]';
      label = 'Approved';
      break;
    case 'rejected':
      styles = 'bg-rose-50 text-rose-900 border-rose-200';
      dotColor = 'bg-rose-600';
      label = 'Rejected';
      break;
    case 'suspended':
      styles = 'bg-rose-100 text-rose-950 border-rose-300';
      dotColor = 'bg-rose-800';
      label = 'Suspended';
      break;

    // Job lifecycle statuses
    case 'searching':
      styles = 'bg-amber-50 text-amber-900 border-amber-200';
      dotColor = 'bg-amber-500';
      label = formatJobStatusLabel('searching');
      break;
    case 'accepted':
      styles = 'bg-sky-50 text-sky-900 border-sky-200';
      dotColor = 'bg-sky-600';
      label = formatJobStatusLabel('accepted');
      break;
    case 'on_the_way':
      styles = 'bg-cyan-50 text-cyan-900 border-cyan-200';
      dotColor = 'bg-cyan-600';
      label = formatJobStatusLabel('on_the_way');
      break;
    case 'arrived':
      styles = 'bg-teal-50 text-teal-900 border-teal-200';
      dotColor = 'bg-teal-600';
      label = formatJobStatusLabel('arrived');
      break;
    case 'in_progress':
      styles = 'bg-[#E8F1EE] text-[#183E34] border-[#B6CEC4]';
      dotColor = 'bg-[#2C6B59]';
      label = formatJobStatusLabel('in_progress');
      break;
    case 'awaiting_customer_confirmation':
    case 'awaiting_confirmation':
      styles = 'bg-violet-50 text-violet-900 border-violet-200';
      dotColor = 'bg-violet-600';
      label = formatJobStatusLabel('awaiting_customer_confirmation');
      break;
    case 'completed':
      styles = 'bg-emerald-50 text-emerald-900 border-emerald-200';
      dotColor = 'bg-emerald-600';
      label = formatJobStatusLabel('completed');
      break;
    case 'cancelled':
      styles = 'bg-[#F0F1EC] text-[#5B6660] border-[#D5D9CE]';
      dotColor = 'bg-[#8A948E]';
      label = formatJobStatusLabel('cancelled');
      break;

    // Exceptions / Disputes / Issues
    case 'open':
      styles = 'bg-rose-50 text-rose-900 border-rose-200';
      dotColor = 'bg-rose-600';
      label = 'Open';
      break;
    case 'under_review':
    case 'investigating':
      styles = 'bg-amber-50 text-amber-900 border-amber-200';
      dotColor = 'bg-amber-500';
      label = normalized === 'under_review' ? 'Under review' : 'Investigating';
      break;
    case 'resolved':
      styles = 'bg-[#E9F3EE] text-[#183E34] border-[#BFD6CA]';
      dotColor = 'bg-[#183E34]';
      label = 'Resolved';
      break;
    case 'dismissed':
      styles = 'bg-[#F0F1EC] text-[#5B6660] border-[#D5D9CE]';
      dotColor = 'bg-[#8A948E]';
      label = 'Dismissed';
      break;

    // Offer withdrawn
    case 'withdrawn':
      styles = 'bg-[#F0F1EC] text-[#5B6660] border-[#D5D9CE]';
      dotColor = 'bg-[#8A948E]';
      label = 'Withdrawn';
      break;

    // Booking types
    case 'instant':
    case 'diagnostic':
    case 'custom_quote':
      styles = 'bg-[#F3F5EF] text-[#294037] border-[#D6DDD0]';
      dotColor = 'bg-[#5C7C6B]';
      label = formatBookingTypeLabel(normalized);
      break;

    case 'active':
    case 'true':
      styles = 'bg-[#E9F3EE] text-[#183E34] border-[#BFD6CA]';
      dotColor = 'bg-[#183E34]';
      label = 'Active';
      break;
    case 'inactive':
    case 'false':
      styles = 'bg-[#F0F1EC] text-[#5B6660] border-[#D5D9CE]';
      dotColor = 'bg-[#8A948E]';
      label = 'Inactive';
      break;
  }

  const sizeClasses = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border tracking-wide ${sizeClasses} ${styles} whitespace-nowrap`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor} ${pulse ? 'animate-pulse' : ''}`} />
      <span>{label}</span>
    </span>
  );
};
