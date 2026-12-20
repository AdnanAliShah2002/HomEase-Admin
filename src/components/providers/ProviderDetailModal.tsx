import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Phone,
  MapPin,
  CreditCard,
  Briefcase,
  User,
  Shield,
  FileText,
  AlertTriangle,
  ZoomIn,
} from 'lucide-react';
import { ServiceProvider } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { canReviewProvidersAndDisputes, resolveCategoryDisplayName } from '../../lib/domain';
import { StatusBadge } from '../common/StatusBadge';

interface ProviderDetailModalProps {
  provider: ServiceProvider;
  onClose: () => void;
}

export const ProviderDetailModal: React.FC<ProviderDetailModalProps> = ({
  provider,
  onClose,
}) => {
  const { admin } = useAuth();
  const { reviewProvider, fetchSignedCnicUrls, resolveAdminLabel, categories } = useData();

  const [frontCnicUrl, setFrontCnicUrl] = useState<string | null>(null);
  const [backCnicUrl, setBackCnicUrl] = useState<string | null>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [businessPhotoUrl, setBusinessPhotoUrl] = useState<string | null>(null);
  const [frontError, setFrontError] = useState<string | null>(null);
  const [backError, setBackError] = useState<string | null>(null);
  const [loadingUrls, setLoadingUrls] = useState<boolean>(true);
  const [zoomedImage, setZoomedImage] = useState<{ url: string; title: string } | null>(null);

  const [reviewActionMode, setReviewActionMode] = useState<'rejected' | 'suspended' | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const canReview = canReviewProvidersAndDisputes(admin?.role);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadingUrls(true);
      const res = await fetchSignedCnicUrls(provider);
      if (!active) return;
      setFrontCnicUrl(res.frontUrl);
      setBackCnicUrl(res.backUrl);
      setProfilePhotoUrl(res.profileUrl);
      setBusinessPhotoUrl(res.businessUrl);
      setFrontError(res.frontError);
      setBackError(res.backError);
      setLoadingUrls(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [fetchSignedCnicUrls, provider]);

  const handleApprove = async () => {
    setActionError(null);
    setSubmitting(true);
    const result = await reviewProvider(provider.id, 'approved');
    setSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setActionError(result.error || 'Server rejected provider approval.');
    }
  };

  const handleNegativeDecision = async () => {
    if (!reviewActionMode) return;
    setActionError(null);
    if (!rejectionReason.trim() || rejectionReason.trim().length < 5) {
      setActionError('A reason of at least 5 characters is required.');
      return;
    }

    setSubmitting(true);
    const result = await reviewProvider(provider.id, reviewActionMode, rejectionReason.trim());
    setSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setActionError(result.error || 'Server rejected provider review action.');
    }
  };

  const presets = [
    'CNIC front or back image is unreadable or incomplete; please upload clear photos.',
    'Reference contact could not be verified.',
    'Declared experience or trade category could not be validated.',
    'Submitted service area is outside active operations coverage.',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141E1A]/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#DDE2D8] w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-[#183E34] text-white flex items-center justify-between border-b border-[#235246]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold truncate">{provider.full_name}</h2>
              <StatusBadge status={provider.status} size="sm" />
            </div>
            <p className="text-[11px] text-[#C2D4CB] font-mono mt-0.5">
              {provider.id} · Submitted {new Date(provider.created_at).toLocaleString()}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#C2D4CB] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 p-6 overflow-y-auto space-y-5 text-xs">
          {actionError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          {provider.reviewed_at && (
            <div className="p-3.5 rounded-xl bg-[#F4F7F3] border border-[#D4DFD5] flex flex-wrap items-center justify-between gap-2 text-[#141E1A]">
              <span>
                Last reviewed by{' '}
                <strong>{resolveAdminLabel(provider.reviewed_by)}</strong>
              </span>
              <span className="font-mono text-[11px] text-[#52605A]">
                {new Date(provider.reviewed_at).toLocaleString()}
              </span>
            </div>
          )}

          {(provider.status === 'rejected' || provider.status === 'suspended') && provider.rejection_reason && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-900 mb-1">
                {provider.status === 'suspended' ? 'Recorded Suspension Reason' : 'Recorded Rejection Reason'}
              </div>
              <p className="text-rose-950 font-medium">{provider.rejection_reason}</p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              {/* Identity */}
              <div className="bg-[#F9FAF6] rounded-xl p-4 border border-[#DDE2D8] space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#52605A] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#183E34]" />
                  <span>Identity & Contact</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[#52605A] block text-[11px]">CNIC Number</span>
                    <span className="font-mono font-bold text-[#141E1A]">
                      {provider.cnic_number || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#52605A] block text-[11px]">Date of Birth</span>
                    <span className="font-medium text-[#141E1A]">
                      {provider.date_of_birth || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#52605A] block text-[11px]">Phone</span>
                    <span className="font-mono font-bold text-[#141E1A] flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#708078]" />
                      {provider.phone || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#52605A] block text-[11px]">Business Name</span>
                    <span className="font-medium text-[#141E1A]">
                      {provider.business_name || '—'}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[#52605A] block text-[11px]">Home Address & Area</span>
                    <span className="font-medium text-[#141E1A] flex items-start gap-1">
                      <MapPin className="w-3 h-3 text-[#708078] shrink-0 mt-0.5" />
                      <span>
                        {[provider.home_address, provider.city_area || provider.service_area]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Trade & Payout */}
              <div className="bg-[#F9FAF6] rounded-xl p-4 border border-[#DDE2D8] space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#52605A] flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-[#183E34]" />
                  <span>Verticals & Payout Configuration</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {provider.service_categories.length > 0 ? (
                    provider.service_categories.map((slug) => (
                      <span
                        key={slug}
                        className="px-2.5 py-0.5 rounded-lg bg-[#E9F3EE] text-[#183E34] border border-[#BFD6CA] font-semibold"
                      >
                        {resolveCategoryDisplayName(slug, categories)}
                      </span>
                    ))
                  ) : (
                    <span className="text-[#78867F] italic">No verticals selected</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-[#52605A] block text-[11px]">Experience</span>
                    <span className="font-semibold text-[#141E1A]">
                      {provider.years_of_experience || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#52605A] block text-[11px]">Service Radius</span>
                    <span className="font-mono font-semibold text-[#141E1A]">
                      {provider.service_radius_km ? `${provider.service_radius_km} km` : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#52605A] block text-[11px]">Payout Method</span>
                    <span className="font-semibold text-[#141E1A]">
                      {provider.payout_method || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#52605A] block text-[11px]">Presence & GPS</span>
                    <span className="font-mono font-semibold text-[#141E1A]">
                      {provider.is_online ? 'Online' : 'Offline'} · {provider.availability_window || 'all_day'}
                      {provider.last_lat != null && provider.last_lng != null
                        ? ` (${provider.last_lat.toFixed(3)}, ${provider.last_lng.toFixed(3)})`
                        : ' (No GPS fix)'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#52605A] block text-[11px]">Payout Account</span>
                    <span className="font-mono font-semibold text-[#141E1A]">
                      {provider.payout_account_number || '—'}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[#52605A] block text-[11px] mb-1">Applicant Bio</span>
                  <p className="bg-white p-2.5 rounded-lg border border-[#DDE2D8] text-[#141E1A]">
                    {provider.bio || 'No bio submitted.'}
                  </p>
                </div>
              </div>

              {/* Reference */}
              <div className="bg-[#F9FAF6] rounded-xl p-4 border border-[#DDE2D8] space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#52605A] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#183E34]" />
                  <span>Submitted Reference Contact</span>
                </div>
                <div className="grid grid-cols-2 gap-3 bg-white p-3 rounded-lg border border-[#DDE2D8]">
                  <div>
                    <span className="text-[11px] text-[#52605A] block">Reference Name</span>
                    <span className="font-semibold text-[#141E1A]">
                      {provider.reference_name || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#52605A] block">Reference Phone</span>
                    <span className="font-mono font-semibold text-[#183E34]">
                      {provider.reference_phone || '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Private CNIC Signed URLs */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#F9FAF6] rounded-xl p-4 border border-[#DDE2D8] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#52605A] flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#183E34]" />
                    <span>CNIC Documents</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#52605A] bg-white px-2 py-0.5 rounded border border-[#DDE2D8]">
                    provider-documents (signed)
                  </span>
                </div>

                {loadingUrls ? (
                  <div className="py-10 text-center text-[#52605A]">
                    Signing private document URLs...
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[
                      {
                        label: 'CNIC Front',
                        url: frontCnicUrl,
                        err: frontError,
                        raw: provider.cnic_front_url,
                      },
                      {
                        label: 'CNIC Back',
                        url: backCnicUrl,
                        err: backError,
                        raw: provider.cnic_back_url,
                      },
                      ...(provider.profile_photo_url
                        ? [{
                            label: 'Profile Photo',
                            url: profilePhotoUrl,
                            err: null,
                            raw: provider.profile_photo_url,
                          }]
                        : []),
                      ...(provider.business_photo_url
                        ? [{
                            label: 'Workshop / Business Photo',
                            url: businessPhotoUrl,
                            err: null,
                            raw: provider.business_photo_url,
                          }]
                        : []),
                    ].map((doc) => (
                      <div key={doc.label}>
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#141E1A] mb-1">
                          <span>{doc.label}</span>
                          {doc.url && (
                            <button
                              type="button"
                              onClick={() =>
                                setZoomedImage({
                                  url: doc.url!,
                                  title: `${provider.full_name} — ${doc.label}`,
                                })
                              }
                              className="text-[#183E34] hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <ZoomIn className="w-3 h-3" />
                              <span>Inspect</span>
                            </button>
                          )}
                        </div>
                        <div
                          onClick={() =>
                            doc.url &&
                            setZoomedImage({
                              url: doc.url,
                              title: `${provider.full_name} — ${doc.label}`,
                            })
                          }
                          className="h-36 rounded-xl border border-dashed border-[#C7CFC0] bg-white overflow-hidden flex items-center justify-center cursor-pointer hover:border-[#183E34]"
                        >
                          {doc.url ? (
                            <img
                              src={doc.url}
                              alt={doc.label}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="p-3 text-center text-[11px] text-[#52605A] space-y-1">
                              <FileText className="w-5 h-5 mx-auto text-[#78867F]" />
                              <div>{doc.err || (doc.raw ? 'Signing unavailable' : 'No file uploaded')}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {reviewActionMode && canReview && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-900">
                      {reviewActionMode === 'suspended' ? 'Mandatory Suspension Reason' : 'Mandatory Rejection Reason'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReviewActionMode(null)}
                      className="text-xs text-rose-700 hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {presets.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRejectionReason(preset)}
                        className="text-[10px] text-left bg-white border border-rose-200 hover:border-rose-400 text-rose-950 px-2 py-1 rounded-lg cursor-pointer"
                      >
                        {preset.slice(0, 44)}...
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Provide clear, actionable reasoning..."
                    className="w-full p-2.5 text-xs bg-white border border-rose-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={submitting || rejectionReason.trim().length < 5}
                      onClick={handleNegativeDecision}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-50 cursor-pointer"
                    >
                      {submitting
                        ? 'Submitting...'
                        : reviewActionMode === 'suspended'
                        ? 'Confirm Suspension'
                        : 'Confirm Rejection'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-[#F9FAF6] border-t border-[#E4E8DF] flex items-center justify-between gap-3">
          <span className="text-xs text-[#52605A]">
            {canReview
              ? 'Actions write to service_providers and admin_audit_logs atomically.'
              : 'Read-only view for your role.'}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#141E1A] bg-white border border-[#CFD6C8] rounded-xl hover:bg-[#F5F6F1] cursor-pointer"
            >
              Close
            </button>

            {canReview && provider.status === 'approved' && !reviewActionMode && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setReviewActionMode('suspended')}
                className="px-4 py-2 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Suspend</span>
              </button>
            )}

            {canReview && provider.status !== 'rejected' && !reviewActionMode && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setReviewActionMode('rejected')}
                className="px-4 py-2 text-xs font-bold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject</span>
              </button>
            )}

            {canReview && provider.status !== 'approved' && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleApprove}
                className="px-4 py-2 text-xs font-bold text-white bg-[#183E34] hover:bg-[#112C25] disabled:opacity-50 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Approving...' : 'Approve Provider'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {zoomedImage && (
        <div
          className="fixed inset-0 z-60 bg-[#141E1A]/90 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
        >
          <div className="max-w-3xl w-full flex items-center justify-between text-white mb-2">
            <span className="text-sm font-bold">{zoomedImage.title}</span>
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={zoomedImage.url}
            alt={zoomedImage.title}
            className="max-h-[82vh] max-w-full rounded-xl object-contain border border-white/20"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
