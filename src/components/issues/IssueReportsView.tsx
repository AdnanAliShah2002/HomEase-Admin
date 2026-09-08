import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  User,
  Phone,
  Search,
  FileText,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { IssueReport, IssueStatus } from '../../types';
import { useData } from '../../context/DataContext';
import { StatusBadge } from '../common/StatusBadge';
import { ResolveIssueModal } from './ResolveIssueModal';

export const IssueReportsView: React.FC = () => {
  const { issueReports } = useData();

  const [selectedStatus, setSelectedStatus] = useState<IssueStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIssue, setActiveIssue] = useState<IssueReport | null>(null);

  const filteredIssues = issueReports.filter((issue) => {
    if (selectedStatus !== 'all' && issue.status !== selectedStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchesReporter = issue.reporter_name.toLowerCase().includes(q);
      const matchesPhone = issue.reporter_phone.toLowerCase().includes(q);
      const matchesCategory = issue.category.toLowerCase().includes(q);
      const matchesDesc = issue.description.toLowerCase().includes(q);
      const matchesJob = issue.job_id?.toLowerCase().includes(q) || false;
      if (!matchesReporter && !matchesPhone && !matchesCategory && !matchesDesc && !matchesJob) {
        return false;
      }
    }
    return true;
  });

  const counts = {
    all: issueReports.length,
    open: issueReports.filter((i) => i.status === 'open').length,
    investigating: issueReports.filter((i) => i.status === 'investigating').length,
    resolved: issueReports.filter((i) => i.status === 'resolved').length,
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Customer & Provider Issue Reports</span>
            {counts.open > 0 && (
              <span className="bg-rose-100 text-rose-800 text-xs px-2.5 py-0.5 rounded-full border border-rose-300 font-bold">
                {counts.open} Open Disputes
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Submitted from the mobile app's "Report an issue" mechanism. Investigate claims, track provider misconduct, and append auditable resolution notes.
          </p>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Total Reports: <strong className="text-slate-900">{issueReports.length}</strong>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {[
          { id: 'all', label: 'All Reports', count: counts.all },
          { id: 'open', label: 'Open / Unresolved', count: counts.open, highlight: true },
          { id: 'investigating', label: 'Under Investigation', count: counts.investigating },
          { id: 'resolved', label: 'Resolved Tickets', count: counts.resolved },
        ].map((tab) => {
          const isActive = selectedStatus === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSelectedStatus(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : tab.highlight && tab.count > 0
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search Input */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search reports by complainant name, phone, category, or job ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Issues Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Ticket ID & Time</th>
                <th className="py-3 px-4">Complainant</th>
                <th className="py-3 px-4">Category & Job Ref</th>
                <th className="py-3 px-4">Complaint Details</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Resolution Note</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredIssues.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 text-xs">
                    No issue reports found matching your filter.
                  </td>
                </tr>
              ) : (
                filteredIssues.map((issue) => {
                  const isOpen = issue.status === 'open';
                  return (
                    <tr
                      key={issue.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isOpen ? 'bg-rose-50/20' : ''
                      }`}
                    >
                      {/* Ticket & Time */}
                      <td className="py-3 px-4">
                        <span className="font-mono text-xs font-bold text-slate-900 block">
                          #{issue.id}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(issue.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </td>

                      {/* Complainant */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span>{issue.reporter_name}</span>
                          <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            {issue.reporter_type}
                          </span>
                        </div>
                        <div className="font-mono text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone className="w-2.5 h-2.5 text-slate-400" />
                          {issue.reporter_phone}
                        </div>
                      </td>

                      {/* Category & Job */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-rose-900 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 inline-block text-[11px]">
                          {issue.category}
                        </div>
                        {issue.job_id && (
                          <div className="font-mono text-[10px] text-teal-800 font-bold mt-1">
                            Job: {issue.job_id}
                          </div>
                        )}
                      </td>

                      {/* Description */}
                      <td className="py-3 px-4 max-w-xs">
                        <p className="text-slate-800 text-[11px] leading-relaxed line-clamp-2 italic">
                          "{issue.description}"
                        </p>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <StatusBadge status={issue.status} size="sm" pulse={isOpen} />
                      </td>

                      {/* Resolution Note */}
                      <td className="py-3 px-4 max-w-xs text-[11px]">
                        {issue.internal_note ? (
                          <div className="bg-slate-50 p-2 rounded border border-slate-200">
                            <span className="font-bold text-slate-800 block text-[10px] uppercase text-emerald-800">
                              Resolved by {issue.resolved_by || 'Admin'}:
                            </span>
                            <span className="text-slate-700 italic">
                              "{issue.internal_note}"
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Awaiting resolution</span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setActiveIssue(issue)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-slate-500" />
                          <span>{issue.status === 'resolved' ? 'Edit Note' : 'Investigate'}</span>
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

      {/* Resolve / Investigate Modal */}
      {activeIssue && (
        <ResolveIssueModal
          issue={activeIssue}
          onClose={() => setActiveIssue(null)}
        />
      )}
    </div>
  );
};
