import React, { useState } from 'react';
import { X, CheckCircle, AlertTriangle, User, Phone, FileText } from 'lucide-react';
import { IssueReport } from '../../types';
import { useData } from '../../context/DataContext';

interface ResolveIssueModalProps {
  issue: IssueReport;
  onClose: () => void;
}

export const ResolveIssueModal: React.FC<ResolveIssueModalProps> = ({ issue, onClose }) => {
  const { resolveIssueReport, updateIssueStatus } = useData();
  const [internalNote, setInternalNote] = useState(issue.internal_note || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!internalNote.trim() || internalNote.trim().length < 5) {
      setError('Please provide an internal resolution note explaining how this dispute was handled.');
      return;
    }

    setSubmitting(true);
    const result = await resolveIssueReport(issue.id, internalNote);
    setSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || 'Failed to resolve issue report.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <h2 className="text-sm font-bold">Investigate & Resolve Issue #{issue.id}</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800">
              {error}
            </div>
          )}

          {/* Issue summary */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-sm">{issue.category}</span>
              <span className="font-mono text-[10px] text-slate-400">
                {new Date(issue.created_at).toLocaleString()}
              </span>
            </div>

            <div className="flex items-center gap-4 text-slate-600">
              <span className="flex items-center gap-1 font-semibold text-slate-900">
                <User className="w-3.5 h-3.5 text-teal-600" />
                {issue.reporter_name} ({issue.reporter_type})
              </span>
              <span className="font-mono text-slate-500 flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400" />
                {issue.reporter_phone}
              </span>
              {issue.job_id && (
                <span className="font-mono text-teal-800 font-bold bg-teal-50 px-1.5 py-0.2 rounded border border-teal-200">
                  Job: {issue.job_id}
                </span>
              )}
            </div>

            <p className="text-slate-800 italic bg-white p-2.5 rounded border border-slate-200 leading-relaxed">
              "{issue.description}"
            </p>
          </div>

          {/* Set investigating button */}
          {issue.status === 'open' && (
            <div className="flex items-center justify-between p-2.5 bg-amber-50 border border-amber-200 rounded-lg">
              <span className="text-amber-900 font-medium">
                Want to mark this under investigation first?
              </span>
              <button
                type="button"
                onClick={() => updateIssueStatus(issue.id, 'investigating')}
                className="px-2.5 py-1 bg-white text-amber-900 font-bold border border-amber-300 rounded hover:bg-amber-100 cursor-pointer"
              >
                Mark Investigating
              </button>
            </div>
          )}

          {/* Internal Resolution Note */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
              Internal Resolution Note & Action Taken (Required)
            </label>
            <textarea
              required
              rows={4}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Detail actions taken, customer compensation, provider warning, refund amount, or conciliation notes..."
              className="w-full text-xs p-3 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 bg-white"
            />
            <span className="text-[11px] text-slate-500 block mt-1">
              Internal notes are only visible to the admin operations team.
            </span>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{submitting ? 'Resolving...' : 'Mark as Resolved'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
