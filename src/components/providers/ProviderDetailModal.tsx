import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle,
  XCircle,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CreditCard,
  Briefcase,
  User,
  Shield,
  FileText,
  Eye,
  ExternalLink,
  AlertTriangle,
  ZoomIn,
} from 'lucide-react';
import { ServiceProvider } from '../../types';
import { useData } from '../../context/DataContext';
import { StatusBadge } from '../common/StatusBadge';

interface ProviderDetailModalProps {
  provider: ServiceProvider;
  onClose: () => void;
}

export const ProviderDetailModal: React.FC<ProviderDetailModalProps> = ({ provider, onClose }) => {
  const { approveProvider, rejectProvider, fetchSignedCnicUrls } = useData();

  const [frontCnicUrl, setFrontCnicUrl] = useState<string | null>(provider.cnic_front_url || null);
  const [backCnicUrl, setBackCnicUrl] = useState<string | null>(provider.cnic_back_url || null);
  const [loadingUrls, setLoadingUrls] = useState<boolean>(false);
  const [zoomedImage, setZoomedImage] = useState<{ url: string; title: string } | null>(null);

  // Reject state
  const [showRejectForm, setShowRejectForm] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Fetch signed URLs for private storage bucket
  useEffect(() => {
    let mounted = true;
    async function loadUrls() {
      setLoadingUrls(true);
      const urls = await fetchSignedCnicUrls(provider);
      if (mounted) {
        if (urls.frontUrl) setFrontCnicUrl(urls.frontUrl);
        if (urls.backUrl) setBackCnicUrl(urls.backUrl);
        setLoadingUrls(false);
      }
    }
    loadUrls();
    return () => {
      mounted = false;
    };
  }, [provider, fetchSignedCnicUrls]);

  const handleApprove = async () => {
    setActionError(null);
    setSubmitting(true);
    const result = await approveProvider(provider.id);
    setSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setActionError(result.error || 'Failed to approve provider.');
    }
  };

  const handleReject = async () => {
    setActionError(null);
    if (!rejectionReason.trim() || rejectionReason.trim().length < 5) {
      setActionError('Please provide a specific rejection reason of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    const result = await rejectProvider(provider.id, rejectionReason);
    setSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setActionError(result.error || 'Failed to reject provider.');
    }
  };

  // Rejection reason quick templates
  const presets = [
    'CNIC front or back photo is illegible, blurry, or cut off. Please re-upload clear photos.',
    'Provided reference contact could not be verified or was unreachable after repeated attempts.',
    'Skill qualifications or experience do not meet minimum platform verification threshold.',
    'Provided address does not match service coverage area.',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-800 border-2 border-slate-700 shrink-0">
              <img
                src={provider.profile_photo_url}
                alt={provider.full_name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">{provider.full_name}</h2>
                <StatusBadge status={provider.status} size="sm" />
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Provider ID: {provider.id} • Submitted: {new Date(provider.created_at).toLocaleString()}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-xs text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>{actionError}</div>
            </div>
          )}

          {/* If currently rejected, display the stored rejection reason */}
          {provider.status === 'rejected' && provider.rejection_reason && (
            <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-lg">
              <div className="text-xs font-bold text-rose-900 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-rose-600" />
                <span>Existing Rejection Reason (Visible to provider in mobile app)</span>
              </div>
              <p className="text-xs text-rose-800 leading-relaxed font-medium">
                "{provider.rejection_reason}"
              </p>
            </div>
          )}

          {/* Grid of details: Left column (Personal & Professional), Right column (CNIC Signed URLs) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Info Sections (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              {/* Personal Information */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <User className="w-4 h-4 text-teal-700" />
                  <span>Personal Identity Information</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">CNIC Number</span>
                    <span className="font-mono font-bold text-slate-900">{provider.cnic_number}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Date of Birth</span>
                    <span className="font-medium text-slate-800">{provider.dob}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Primary Phone</span>
                    <span className="font-bold text-slate-900 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {provider.phone}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Email</span>
                    <span className="font-medium text-slate-800 truncate block">
                      {provider.email}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block text-[11px]">City & Address</span>
                    <span className="font-medium text-slate-800 flex items-start gap-1">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                      {provider.address}, {provider.city}
                    </span>
                  </div>
                </div>
              </div>

              {/* Professional Qualifications */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-teal-700" />
                  <span>Trade & Experience Profile</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs mb-3">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Service Category</span>
                    <span className="font-bold text-teal-900 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 inline-block">
                      {provider.category_name}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Experience</span>
                    <span className="font-bold text-slate-900">{provider.years_experience} Years Active</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Payout Details</span>
                    <span className="font-bold text-slate-900">{provider.payout_method} ({provider.payout_account || 'Account on file'})</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Total Completed Jobs</span>
                    <span className="font-bold text-slate-900">{provider.total_completed_jobs}</span>
                  </div>
                </div>

                <div className="mb-3">
                  <span className="text-slate-500 block text-[11px] mb-1">Declared Sub-Skills</span>
                  <div className="flex flex-wrap gap-1.5">
                    {provider.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="bg-white border border-slate-200 text-slate-700 text-[11px] px-2 py-0.5 rounded font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block text-[11px] mb-0.5">Bio / Experience Summary</span>
                  <p className="text-xs text-slate-700 italic bg-white p-2.5 rounded border border-slate-200 leading-relaxed">
                    "{provider.bio}"
                  </p>
                </div>
              </div>

              {/* Reference Contact */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-teal-700" />
                  <span>Vetting Reference Contact</span>
                </div>
                <div className="bg-white p-3 rounded border border-slate-200 text-xs grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Name</span>
                    <span className="font-bold text-slate-900">{provider.reference_name}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Relation</span>
                    <span className="font-medium text-slate-700">{provider.reference_relation}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Phone</span>
                    <span className="font-bold text-teal-800">{provider.reference_phone}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: CNIC Documents Preview (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-teal-700" />
                    <span>Government CNIC Verification</span>
                  </div>
                  <span className="text-[10px] text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono">
                    Private Bucket Signed URL
                  </span>
                </div>

                {loadingUrls ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    Generating signed document access tokens...
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* CNIC Front */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1 font-semibold">
                        <span>CNIC Front Document</span>
                        {frontCnicUrl && (
                          <button
                            onClick={() => setZoomedImage({ url: frontCnicUrl, title: `${provider.full_name} - CNIC Front` })}
                            className="text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <ZoomIn className="w-3 h-3" />
                            Zoom In
                          </button>
                        )}
                      </div>
                      <div
                        onClick={() => frontCnicUrl && setZoomedImage({ url: frontCnicUrl, title: `${provider.full_name} - CNIC Front` })}
                        className="h-36 rounded-lg border-2 border-dashed border-slate-300 bg-white overflow-hidden relative cursor-pointer hover:border-teal-500 transition-colors group"
                      >
                        {frontCnicUrl ? (
                          <>
                            <img
                              src={frontCnicUrl}
                              alt="CNIC Front"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                            <div className="absolute inset-0 bg-slate-900/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-xs font-bold gap-1">
                              <Eye className="w-4 h-4" /> Click to Inspect
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                            <FileText className="w-6 h-6 mb-1" />
                            <span>Document URL: {provider.cnic_front_url || 'Not available'}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* CNIC Back */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1 font-semibold">
                        <span>CNIC Back Document</span>
                        {backCnicUrl && (
                          <button
                            onClick={() => setZoomedImage({ url: backCnicUrl, title: `${provider.full_name} - CNIC Back` })}
                            className="text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <ZoomIn className="w-3 h-3" />
                            Zoom In
                          </button>
                        )}
                      </div>
                      <div
                        onClick={() => backCnicUrl && setZoomedImage({ url: backCnicUrl, title: `${provider.full_name} - CNIC Back` })}
                        className="h-36 rounded-lg border-2 border-dashed border-slate-300 bg-white overflow-hidden relative cursor-pointer hover:border-teal-500 transition-colors group"
                      >
                        {backCnicUrl ? (
                          <>
                            <img
                              src={backCnicUrl}
                              alt="CNIC Back"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                            <div className="absolute inset-0 bg-slate-900/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-xs font-bold gap-1">
                              <Eye className="w-4 h-4" /> Click to Inspect
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                            <FileText className="w-6 h-6 mb-1" />
                            <span>Document URL: {provider.cnic_back_url || 'Not available'}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-500 bg-teal-50 p-2.5 rounded border border-teal-100 leading-relaxed">
                      💡 <strong>Verification Checklist:</strong> Confirm CNIC expiry date, matching name spelling with mobile account, and verify that the photo matches the submitted profile picture.
                    </div>
                  </div>
                )}
              </div>

              {/* Rejection Form Box (Expandable) */}
              {showRejectForm && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-900 uppercase tracking-wider">
                      Specify Rejection Reason (Mandatory)
                    </span>
                    <button
                      onClick={() => setShowRejectForm(false)}
                      className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <p className="text-[11px] text-rose-700 leading-tight">
                    This reason will be stored in Supabase and shown to the provider in the HomEase mobile app with an option to resubmit.
                  </p>

                  {/* Preset quick buttons */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase">
                      Quick Templates:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {presets.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setRejectionReason(preset)}
                          className="text-[10px] text-left bg-white border border-rose-200 hover:border-rose-400 text-rose-950 p-1.5 rounded transition-colors cursor-pointer"
                        >
                          {preset.slice(0, 48)}...
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Enter detailed reason for rejection..."
                    className="w-full text-xs p-2.5 border border-rose-300 rounded-md focus:ring-1 focus:ring-rose-500 focus:border-rose-500 bg-white"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRejectForm(false)}
                      className="px-3 py-1.5 text-xs text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submitting || !rejectionReason.trim()}
                      onClick={handleReject}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-50 rounded-md shadow-xs transition-colors cursor-pointer"
                    >
                      {submitting ? 'Rejecting...' : 'Confirm Rejection'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-3.5 bg-slate-100 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            {provider.status === 'approved' ? (
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Approved & Active on Mobile Platform
              </span>
            ) : provider.status === 'rejected' ? (
              <span className="text-rose-700 font-semibold flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" /> Provider Rejected
              </span>
            ) : (
              <span className="text-amber-700 font-semibold">
                Pending Verification Review
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Close
            </button>

            {provider.status !== 'rejected' && !showRejectForm && (
              <button
                type="button"
                onClick={() => setShowRejectForm(true)}
                className="px-4 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject Provider</span>
              </button>
            )}

            {provider.status !== 'approved' && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleApprove}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{submitting ? 'Approving...' : 'Approve Provider'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full-screen Zoom Modal for CNIC */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-60 bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
        >
          <div className="max-w-3xl w-full flex items-center justify-between text-white mb-2 px-2">
            <span className="text-sm font-bold">{zoomedImage.title}</span>
            <button
              onClick={() => setZoomedImage(null)}
              className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={zoomedImage.url}
            alt={zoomedImage.title}
            className="max-h-[80vh] max-w-full rounded-lg object-contain border border-slate-700 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <p className="text-xs text-slate-400 mt-2">Click outside to dismiss preview</p>
        </div>
      )}
    </div>
  );
};
