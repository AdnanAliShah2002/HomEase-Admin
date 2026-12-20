import React, { useState, useMemo } from 'react';
import { Search, FileText, ExternalLink } from 'lucide-react';
import { IssueReport, Job, JobDispute } from '../../types';
import { useData } from '../../context/DataContext';
import { StatusBadge } from '../common/StatusBadge';
import { ResolveIssueModal } from './ResolveIssueModal';

export type UnifiedException =
  | { source: 'job_disputes'; record: JobDispute }
  | { source: 'issue_reports'; record: IssueReport };

interface IssueReportsViewProps {
  onSelectJob?: (job: Job) => void;
}

export const IssueReportsView: React.FC<IssueReportsViewProps> = ({ onSelectJob }) => {
  const { jobDisputes, issueReports, jobs, providers, customers, resolveAdminLabel, loading } = useData();

  const [sourceFilter, setSourceFilter] = useState<'all' | 'job_disputes' | 'issue_reports'>('all');
  const [bucketFilter, setBucketFilter] = useState<'all' | 'open' | 'in_review' | 'closed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeException, setActiveException] = useState<UnifiedException | null>(null);

  const jobById = useMemo(() => new Map(jobs.map((j) => [j.id, j])), [jobs]);
  const providerById = useMemo(() => new Map(providers.map((p) => [p.id, p])), [providers]);
  const customerById = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const combined: UnifiedException[] = useMemo(() => {
    const items: UnifiedException[] = [
      ...jobDisputes.map((record) => ({ source: 'job_disputes' as const, record })),
      ...issueReports.map((record) => ({ source: 'issue_reports' as const, record })),
    ];
    return items.sort(
      (a, b) =>
        new Date(b.record.created_at).getTime() - new Date(a.record.created_at).getTime()
    );
  }, [issueReports, jobDisputes]);

  const filtered = useMemo(() => {
    return combined.filter((item) => {
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      const st = item.record.status;
      if (bucketFilter === 'open' && st !== 'open') return false;
      if (bucketFilter === 'in_review' && st !== 'under_review' && st !== 'investigating') {
        return false;
      }
      if (bucketFilter === 'closed' && st !== 'resolved' && st !== 'dismissed') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const linkedJob = item.record.job_id ? jobById.get(item.record.job_id) : undefined;
        const hit =
          item.record.id.toLowerCase().includes(q) ||
          item.record.category.toLowerCase().includes(q) ||
          item.record.description.toLowerCase().includes(q) ||
          (item.record.job_id?.toLowerCase().includes(q) ?? false) ||
          (linkedJob?.service_title.toLowerCase().includes(q) ?? false) ||
          (item.source === 'issue_reports' &&
            (item.record.reporter_name.toLowerCase().includes(q) ||
              item.record.reporter_phone.toLowerCase().includes(q)));
        if (!hit) return false;
      }
      return true;
    });
  }, [bucketFilter, combined, jobById, searchQuery, sourceFilter]);

  const counts = useMemo(() => {
    return {
      all: combined.length,
      open: combined.filter((x) => x.record.status === 'open').length,
      inReview: combined.filter(
        (x) => x.record.status === 'under_review' || x.record.status === 'investigating'
      ).length,
      closed: combined.filter(
        (x) => x.record.status === 'resolved' || x.record.status === 'dismissed'
      ).length,
    };
  }, [combined]);

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#141E1A] tracking-tight">
            Exceptions & Disputes
          </h2>
          <p className="text-xs text-[#52605A]">
            Combined human-in-the-loop triage for <code className="font-mono">job_disputes</code> and{' '}
            <code className="font-mono">issue_reports</code>
          </p>
        </div>
        <div className="text-xs text-[#52605A] tabular-nums">
          Open: <strong className="text-rose-700">{counts.open}</strong> · In review:{' '}
          <strong className="text-amber-800">{counts.inReview}</strong> · Total: {counts.all}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All exceptions', count: counts.all },
              { id: 'open', label: 'Open', count: counts.open },
              { id: 'in_review', label: 'Under review', count: counts.inReview },
              { id: 'closed', label: 'Resolved / Dismissed', count: counts.closed },
            ] as const
          ).map((tab) => {
            const active = bucketFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBucketFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#183E34] text-white'
                    : 'bg-white border border-[#DDE2D8] text-[#52605A] hover:text-[#141E1A]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-[#F0F2EC] text-[#141E1A]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sourceFilter}
            onChange={(e) =>
              setSourceFilter(e.target.value as 'all' | 'job_disputes' | 'issue_reports')
            }
            className="py-1.5 px-3 text-xs bg-white border border-[#CFD6C8] rounded-xl text-[#141E1A]"
          >
            <option value="all">Both tables</option>
            <option value="job_disputes">job_disputes ({jobDisputes.length})</option>
            <option value="issue_reports">issue_reports ({issueReports.length})</option>
          </select>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-[#DDE2D8] shadow-2xs">
        <div className="relative">
          <Search className="w-4 h-4 text-[#708078] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search dispute category, description, job ID, or reporter..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#183E34]/20 focus:border-[#183E34]"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#DDE2D8] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Source & ID</th>
                <th className="py-3 px-4">Reporter & Job</th>
                <th className="py-3 px-4">Category & Narrative</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Resolution & Reviewer UUID</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EA]">
              {loading && combined.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-[#52605A]">
                    Loading disputes and issue reports...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-[#52605A]">
                    No exceptions match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const rec = item.record;
                  const linkedJob = rec.job_id ? jobById.get(rec.job_id) : undefined;
                  const note =
                    item.source === 'job_disputes'
                      ? item.record.resolution_note
                      : item.record.internal_note;

                  return (
                    <tr key={`${item.source}:${rec.id}`} className="hover:bg-[#F9FAF6]">
                      <td className="py-3 px-4">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#F0F2EC] text-[#183E34] border border-[#D4DFD5]">
                          {item.source}
                        </span>
                        <div className="font-mono text-[10px] text-[#78867F] mt-1">
                          {rec.id.slice(0, 8)} ·{' '}
                          {new Date(rec.created_at).toLocaleDateString()}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {item.source === 'issue_reports' ? (
                          <>
                            <div className="font-bold text-[#141E1A]">
                              {item.record.reporter_name}{' '}
                              <span className="text-[10px] uppercase text-[#52605A]">
                                ({item.record.reporter_type})
                              </span>
                            </div>
                            <div className="font-mono text-[10px] text-[#52605A]">
                              {item.record.reporter_phone || '—'}
                            </div>
                          </>
                        ) : (
                          (() => {
                            const prov = providerById.get(item.record.reporter_id);
                            const cust = customerById.get(item.record.reporter_id);
                            const linked = item.record.job_id ? jobById.get(item.record.job_id) : undefined;
                            const name =
                              item.record.reporter_role === 'provider'
                                ? prov?.full_name || linked?.provider_name || 'Provider'
                                : cust?.full_name || linked?.customer_name || 'Customer';
                            const phone =
                              item.record.reporter_role === 'provider'
                                ? prov?.phone || linked?.provider_phone
                                : cust?.phone || linked?.customer_phone;
                            return (
                              <>
                                <div className="font-bold text-[#141E1A]">
                                  {name}{' '}
                                  <span className="text-[10px] uppercase text-[#52605A]">
                                    ({item.record.reporter_role})
                                  </span>
                                </div>
                                <div className="font-mono text-[10px] text-[#52605A]">
                                  {phone || item.record.reporter_id.slice(0, 8)}
                                </div>
                              </>
                            );
                          })()
                        )}

                        {rec.job_id && (
                          <button
                            type="button"
                            onClick={() => linkedJob && onSelectJob?.(linkedJob)}
                            className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#183E34] hover:underline cursor-pointer"
                          >
                            <span>Job {rec.job_id.slice(0, 8)}</span>
                            {linkedJob && <ExternalLink className="w-2.5 h-2.5" />}
                          </button>
                        )}
                      </td>

                      <td className="py-3 px-4 max-w-sm">
                        <div className="font-bold text-[#141E1A]">{rec.category}</div>
                        <p className="text-[11px] text-[#52605A] line-clamp-2 mt-0.5">
                          {rec.description}
                        </p>
                      </td>

                      <td className="py-3 px-4">
                        <StatusBadge status={rec.status} pulse={rec.status === 'open'} />
                      </td>

                      <td className="py-3 px-4 max-w-xs">
                        {note ? (
                          <div className="bg-[#F9FAF6] p-2 rounded-lg border border-[#DDE2D8]">
                            <div className="text-[10px] font-semibold text-[#183E34]">
                              {resolveAdminLabel(rec.resolved_by)}
                            </div>
                            <div className="text-[11px] text-[#141E1A] mt-0.5 line-clamp-2">
                              {note}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#78867F] italic">Unresolved</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setActiveException(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#183E34] bg-[#F4F7F3] hover:bg-[#E7EFE8] border border-[#D4DFD5] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Triage</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeException && (
        <ResolveIssueModal
          exceptionItem={activeException}
          onClose={() => setActiveException(null)}
        />
      )}
    </div>
  );
};
