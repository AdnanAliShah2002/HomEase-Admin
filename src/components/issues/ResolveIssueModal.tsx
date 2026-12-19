import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { IssueStatus, JobDisputeStatus } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { canReviewProvidersAndDisputes } from '../../lib/domain';
import { UnifiedException } from './IssueReportsView';

interface ResolveIssueModalProps {
  exceptionItem: UnifiedException;
  onClose: () => void;
}

export const ResolveIssueModal: React.FC<ResolveIssueModalProps> = ({
  exceptionItem,
  onClose,
}) => {
  const { admin } = useAuth();
  const { resolveJobDispute, resolveIssueReport, resolveAdminLabel } = useData();
  const canReview = canReviewProvidersAndDisputes(admin?.role);

  const isDispute = exceptionItem.source === 'job_disputes';
  const rec = exceptionItem.record;
  const initialNote = isDispute
    ? exceptionItem.record.resolution_note || ''
    : exceptionItem.record.internal_note || '';

  const [status, setStatus] = useState<string>(rec.status);
  const [note, setNote] = useState<string>(initialNote);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const requiresNote = status === 'resolved' || status === 'dismissed';
    if (requiresNote && note.trim().length < 5) {
      setError('Closing an exception requires a resolution note of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    const result = isDispute
      ? await resolveJobDispute(rec.id, status as JobDisputeStatus, note)
      : await resolveIssueReport(rec.id, status as IssueStatus, note);
    setSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || 'Database did not confirm exception update.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141E1A]/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#DDE2D8] w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 bg-[#183E34] text-white flex items-center justify-between border-b border-[#235246]">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#C2D4CB]">
              {exceptionItem.source} · {rec.id.slice(0, 8)}
            </div>
            <h2 className="text-sm font-bold">{rec.category}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#C2D4CB] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-[#F9FAF6] p-3.5 rounded-xl border border-[#DDE2D8] space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#52605A]">
              <span>
                Reported:{' '}
                <strong className="text-[#141E1A]">
                  {isDispute
                    ? `${exceptionItem.record.reporter_role} (${exceptionItem.record.reporter_id.slice(0, 8)})`
                    : `${exceptionItem.record.reporter_name} (${exceptionItem.record.reporter_type})`}
                </strong>
              </span>
              <span className="font-mono">{new Date(rec.created_at).toLocaleString()}</span>
            </div>
            <p className="text-[#141E1A] bg-white p-2.5 rounded-lg border border-[#DDE2D8] leading-relaxed">
              {rec.description}
            </p>
            {rec.resolved_by && (
              <div className="text-[11px] text-[#52605A]">
                Resolved by UUID <span className="font-mono">{rec.resolved_by}</span> (
                {resolveAdminLabel(rec.resolved_by)})
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#52605A] mb-1.5">
              Status
            </label>
            <select
              disabled={!canReview}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl text-[#141E1A]"
            >
              {isDispute ? (
                <>
                  <option value="open">Open</option>
                  <option value="under_review">Under review</option>
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                </>
              ) : (
                <>
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="resolved">Resolved</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#52605A] mb-1.5">
              Resolution / Investigation Note
            </label>
            <textarea
              disabled={!canReview}
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Document investigation findings, outcome, and customer/provider follow-up..."
              className="w-full p-3 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#183E34]/20 focus:border-[#183E34]"
            />
          </div>

          <div className="pt-3 border-t border-[#E4E8DF] flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#141E1A] bg-white border border-[#CFD6C8] rounded-xl hover:bg-[#F5F6F1] cursor-pointer"
            >
              Cancel
            </button>
            {canReview && (
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-bold text-white bg-[#183E34] hover:bg-[#112C25] disabled:opacity-50 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Saving...' : 'Save & Record Audit'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
