import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { ApplicationFormData, AdminUser } from '../types/index';
import {
  MARATHA_SEVA_SANGH_WINGS,
  MAHARASHTRA_DISTRICTS,
  EXECUTIVE_BODIES,
} from '../utils/constants';
import {
  APPLICATION_EXPORT_HEADERS,
  applicationToExportRow,
  summarizeApplications,
} from '../utils/logic';
import {
  fetchApplicationsFromFirestore,
  deleteApplicationsFromFirestore,
} from '../utils/firestoreService';
import { FormPrintReplica } from './FormPrintReplica';
import {
  FileSpreadsheet,
  Search,
  Users,
  Eye,
  LogOut,
  Phone,
  Mail,
  ArrowLeft,
  Building2,
  Share2,
  Check,
  AlertCircle,
  CheckCircle2,
  X,
  RefreshCw,
  Trash2,
} from 'lucide-react';

interface AdminDashboardProps {
  user: AdminUser;
  onLogout: () => void;
  onBackToForm: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onLogout,
  onBackToForm,
}) => {
  const [applications, setApplications] = useState<ApplicationFormData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null);
  const [fetchError, setFetchError] = useState('');
  const [selectedApp, setSelectedApp] = useState<ApplicationFormData | null>(
    null
  );
  const [linkCopied, setLinkCopied] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [selectedWing, setSelectedWing] = useState('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteErrorInModal, setDeleteErrorInModal] = useState('');
  const [deleteMessage, setDeleteMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadApplications = async (forceRefresh = false) => {
    if (forceRefresh) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    setFetchError('');
    try {
      const result = await fetchApplicationsFromFirestore(forceRefresh);
      setApplications(result.apps);
      setLastFetchedAt(result.fetchedAt);
    } catch (err) {
      console.error('Firestore list error:', err);
      setFetchError(
        'अर्ज माहिती लोड करताना अडचण आली. कृपया इंटरनेट कनेक्शन तपासून पुन्हा प्रयत्न करा.'
      );
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadApplications(false);
  }, []);

  const filteredApps = applications.filter((app) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const match =
        app.fullName?.toLowerCase().includes(q) ||
        app.mobile?.includes(q) ||
        app.id?.toLowerCase().includes(q) ||
        app.village?.toLowerCase().includes(q) ||
        app.district?.toLowerCase().includes(q) ||
        app.division?.toLowerCase().includes(q) ||
        app.targetWing?.toLowerCase().includes(q) ||
        app.targetPost?.toLowerCase().includes(q);
      if (!match) return false;
    }

    if (selectedDistrict !== 'all' && app.district !== selectedDistrict) {
      return false;
    }

    if (selectedWing !== 'all' && app.targetWing !== selectedWing) {
      return false;
    }

    if (selectedLevel !== 'all' && app.targetLevel !== selectedLevel) {
      return false;
    }

    return true;
  });

  const selectedIdSet = new Set(selectedIds);
  const selectableFilteredIds = filteredApps
    .map((app) => app.id)
    .filter((id): id is string => Boolean(id));
  const allFilteredSelected =
    selectableFilteredIds.length > 0 &&
    selectableFilteredIds.every((id) => selectedIdSet.has(id));

  const toggleSelectOne = (id?: string) => {
    if (!id) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(selectableFilteredIds);
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...selectableFilteredIds]))
      );
    }
  };

  const openDeleteModal = (ids: string[]) => {
    const clean = Array.from(new Set(ids.filter(Boolean)));
    if (clean.length === 0) return;
    setDeleteErrorInModal('');
    setPendingDeleteIds(clean);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteIds || pendingDeleteIds.length === 0) return;
    setIsDeleting(true);
    setDeleteErrorInModal('');
    setDeleteMessage(null);

    try {
      const deletedIds = await deleteApplicationsFromFirestore(pendingDeleteIds);
      const deletedSet = new Set(deletedIds);

      setApplications((prev) =>
        prev.filter((app) => !app.id || !deletedSet.has(app.id))
      );
      setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      if (selectedApp?.id && deletedSet.has(selectedApp.id)) {
        setSelectedApp(null);
      }

      setPendingDeleteIds(null);
      setDeleteMessage({
        type: 'success',
        text: `${deletedIds.length} अर्ज यशस्वीरित्या डिलीट केले आहेत.`,
      });
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : '';
      let friendlyMsg = 'अर्ज डिलीट करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.';
      if (rawMsg.includes('Missing or insufficient permissions')) {
        friendlyMsg = 'डिलीट करताना डेटाबेस परवानगी त्रुटी आली. कृपया पुन्हा प्रयत्न करा.';
      }
      setDeleteErrorInModal(friendlyMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  const pendingDeleteApps = pendingDeleteIds
    ? applications.filter((a) => a.id && pendingDeleteIds.includes(a.id))
    : [];

  const summary = summarizeApplications(applications);

  const getLevelCount = (body: string) => {
    if (body === 'राज्य कार्यकारिणी') return summary.byLevel.state;
    if (body === 'विभागीय कार्यकारिणी') return summary.byLevel.division;
    if (body === 'जिल्हा कार्यकारिणी') return summary.byLevel.district;
    if (body === 'इतर कक्ष कार्यकारिणी') return summary.byLevel.wings;
    return summary.total;
  };

  const handleExportExcel = () => {
    const dataToExport = applications;
    const sheetRows = [
      APPLICATION_EXPORT_HEADERS,
      ...dataToExport.map((appItem) => applicationToExportRow(appItem)),
    ];

    const workbook = XLSX.utils.book_new();
    const mainWorksheet = XLSX.utils.aoa_to_sheet(sheetRows);
    mainWorksheet['!cols'] = APPLICATION_EXPORT_HEADERS.map((header, idx) => ({
      wch: idx === 25 || idx === 27 ? 45 : idx >= 30 ? 42 : Math.max(header.length + 6, 18),
    }));
    XLSX.utils.book_append_sheet(workbook, mainWorksheet, 'अर्ज यादी');

    const familyHeaders = [
      'नोंदणी क्र.',
      'अर्जदाराचे नाव',
      'सदस्य अ.क्र.',
      'सदस्याचे संपूर्ण नाव',
      'नाते',
      'जन्म दिनांक / वय',
      'शिक्षण',
      'व्यवसाय',
    ];
    const familyRows: (string | number)[][] = [familyHeaders];
    dataToExport.forEach((appItem) => {
      (appItem.familyMembers || []).forEach((member, idx) => {
        familyRows.push([
          appItem.id || '',
          appItem.fullName || '',
          idx + 1,
          member.fullName || '',
          member.relation || '',
          member.dob || '',
          member.education || '',
          member.occupation || '',
        ]);
      });
    });

    const familyWorksheet = XLSX.utils.aoa_to_sheet(familyRows);
    familyWorksheet['!cols'] = familyHeaders.map((h) => ({
      wch: Math.max(h.length + 6, 18),
    }));
    XLSX.utils.book_append_sheet(workbook, familyWorksheet, 'कौटुंबिक माहिती');

    XLSX.writeFile(
      workbook,
      `maratha_seva_sangh_applications_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/#maratha-seva-sangh`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleAdminLogout = () => {
    onLogout();
  };

  return (
    <div className="min-h-screen bhagwa-canvas text-[#29150b] pb-16 font-noto">
      {/* Top Admin Navigation */}
      <nav className="no-print bhagwa-texture-medium text-[#431407] border-b-2 border-[#e5ab75] px-4 py-3 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToForm}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#fff4e6] text-[#7c2d12] border border-[#df9c5c] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              सार्वजनिक अर्ज फॉर्मवर जा
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-[#5c1d05] flex items-center gap-2">
                <span>मराठा सेवा संघ</span>
                <span className="text-xs bhagwa-texture-deep text-white border border-[#9a3412] px-2.5 py-0.5 rounded font-bold">
                  प्रशासक माहिती कक्ष
                </span>
              </h1>
              <p className="text-xs text-[#7c2d12] font-semibold">
                {user.name || 'केंद्रीय कार्यालयीन प्रशासक कक्ष'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 bhagwa-texture-deep hover:brightness-95 text-white rounded-lg text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer border border-[#9a3412]"
              title="शेअर करण्यासाठी अर्ज लिंक कॉपी करा"
            >
              {linkCopied ? (
                <Check className="w-4 h-4 text-emerald-300" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              {linkCopied ? 'लिंक कॉपी झाली!' : 'अर्ज लिंक कॉपी करा'}
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
              title="सर्व माहिती Excel मध्ये डाउनलोड करा"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Excel डाउनलोड करा
            </button>

            <button
              type="button"
              onClick={handleAdminLogout}
              className="inline-flex items-center gap-1 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              बाहेर पडा
            </button>
          </div>
        </div>
      </nav>

      <div className="no-print max-w-7xl mx-auto px-4 py-6 space-y-6">

        {/* 4 कार्यकारिणी विभाग व एकूण अर्ज गोषवारा */}
        <section
          aria-label="कार्यकारिणी विभागानुसार अर्ज गोषवारा"
          className="bg-white rounded-xl border border-[#e9bd92] p-4 sm:p-5 shadow-2xs space-y-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2 pb-2.5 border-b border-[#f3d4b4]">
            <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#c2410c]" />
              प्राप्त अर्जांचा गोषवारा व कार्यकारिणी विभाग निवड
            </h3>
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#7c2d12] font-semibold">
              <span className="inline-flex items-center gap-1 bhagwa-texture-soft border border-[#e9bd92] px-3 py-1 rounded-lg">
                <Users className="w-4 h-4 text-[#c2410c]" />
                एकूण अर्ज:{' '}
                <strong className="font-mono text-[#5c1d05]">
                  {summary.total}
                </strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedLevel('all')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                selectedLevel === 'all'
                  ? 'bhagwa-texture-deep text-white border-[#9a3412] shadow-xs'
                  : 'bhagwa-texture-soft text-[#5c1d05] border-[#e9bd92] hover:brightness-97'
              }`}
            >
              <span>सर्व कार्यकारिणी</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-mono ${
                  selectedLevel === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#fed7aa] text-[#5c1d05]'
                }`}
              >
                {summary.total}
              </span>
            </button>

            {EXECUTIVE_BODIES.map((body) => {
              const active = selectedLevel === body;
              return (
                <button
                  key={body}
                  type="button"
                  onClick={() => setSelectedLevel(body)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm font-bold transition-all cursor-pointer text-left ${
                    active
                      ? 'bhagwa-texture-deep text-white border-[#9a3412] shadow-xs'
                      : 'bhagwa-texture-soft text-[#5c1d05] border-[#e9bd92] hover:brightness-97'
                  }`}
                >
                  <span className="truncate pr-1">{body}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-mono flex-shrink-0 ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#fed7aa] text-[#5c1d05]'
                    }`}
                  >
                    {getLevelCount(body)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Filter and Search Bar */}
        <div className="bg-white p-4 rounded-xl border border-[#e9bd92] shadow-2xs space-y-3">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#c2410c]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="नाव, मोबाईल, गाव, नोंदणी क्र., कक्ष किंवा पदाने शोधा..."
              className="w-full pl-9 pr-3 py-2 border border-[#e7b587] rounded-lg text-xs sm:text-sm focus:outline-none focus:border-[#c2410c] focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#f3d4b4] text-xs">
            <div>
              <label className="text-[11px] text-[#7c2d12] font-semibold block mb-0.5">
                जिल्हा:
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#e7b587] rounded-md bg-white text-xs font-medium focus:outline-none focus:border-[#c2410c]"
              >
                <option value="all">सर्व जिल्हे</option>
                {MAHARASHTRA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] text-[#7c2d12] font-semibold block mb-0.5">
                मराठा सेवा संघ कक्ष:
              </label>
              <select
                value={selectedWing}
                onChange={(e) => setSelectedWing(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#e7b587] rounded-md bg-white text-xs font-medium focus:outline-none focus:border-[#c2410c]"
              >
                <option value="all">सर्व 34 कक्ष</option>
                {MARATHA_SEVA_SANGH_WINGS.map((w, idx) => (
                  <option key={w} value={w}>
                    {idx + 1}) {w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] text-[#7c2d12] font-semibold block mb-0.5">
                कार्यकारिणी स्तर:
              </label>
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-[#e7b587] rounded-md bg-white text-xs font-medium focus:outline-none focus:border-[#c2410c]"
              >
                <option value="all">सर्व कार्यकारिणी</option>
                {EXECUTIVE_BODIES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Applications Table */}
        <div className="bg-white rounded-xl border border-[#e9bd92] shadow-2xs overflow-hidden">
          <div className="p-4 bhagwa-texture-soft border-b border-[#e5ab75] flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="font-bold text-[#5c1d05] font-noto flex items-center gap-2 text-base">
                <span>प्राप्त अर्जांची यादी</span>
                <span className="text-xs bg-[#fed7aa] text-[#5c1d05] px-2.5 py-0.5 rounded-full font-mono font-bold border border-[#df9c5c]">
                  {filteredApps.length} / {summary.total}
                </span>
              </h3>
              <p className="text-xs text-[#7c2d12] font-medium mt-0.5">
                अर्जदाराच्या नावावर क्लिक करून उभ्या फॉरमॅटमध्ये संपूर्ण अर्ज पाहता येईल व प्रिंट करता येईल.
                {lastFetchedAt && (
                  <span className="ml-2 text-[#5c1d05]">
                    (अखेरचे लोड: {new Date(lastFetchedAt).toLocaleTimeString('en-IN')})
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedIds.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => openDeleteModal(selectedIds)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    निवडलेले डिलीट करा ({selectedIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="inline-flex items-center gap-1 px-3 py-2 bg-white hover:bg-[#fff4e6] text-[#7c2d12] border border-[#df9c5c] rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                  >
                    निवड रद्द करा
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => loadApplications(true)}
                disabled={isRefreshing || loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bhagwa-texture-deep hover:brightness-95 text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer disabled:opacity-60 border border-[#9a3412]"
                title="नवीन आलेले अर्ज लोड करा"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'तपासत आहे...' : 'नवीन अर्ज पहा'}
              </button>
            </div>
          </div>

          {deleteMessage && (
            <div
              className={`mx-4 mt-3 flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm font-semibold border ${
                deleteMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {deleteMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{deleteMessage.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteMessage(null)}
                aria-label="बंद करा"
                className="p-0.5 hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {fetchError ? (
            <div className="p-8 text-center text-rose-700 font-semibold text-sm">
              {fetchError}
            </div>
          ) : loading ? (
            <div className="p-12 text-center text-[#c2410c]">
              <div className="w-8 h-8 border-4 border-[#c2410c] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-sm font-medium">माहिती लोड होत आहे...</p>
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="p-12 text-center text-[#5c1d05]">
              <p className="text-base font-bold">
                अद्याप या विभागामध्ये कोणताही अर्ज प्राप्त झालेला नाही.
              </p>
              <p className="text-xs sm:text-sm text-[#8c5a3c] mt-1">
                नवीन अर्ज भरताच ते येथे आपोआप दिसतील.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bhagwa-texture-medium text-[#431407] font-bold border-b border-[#df9c5c]">
                    <th className="p-3 text-center w-10">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAllFiltered}
                        aria-label="सर्व अर्ज निवडा"
                        title="सर्व अर्ज निवडा"
                        className="w-4 h-4 accent-[#c2410c] cursor-pointer rounded"
                      />
                    </th>
                    <th className="p-3 text-center whitespace-nowrap">नोंदणी क्र.</th>
                    <th className="p-3 whitespace-nowrap">अर्जदाराचे नाव</th>
                    <th className="p-3 whitespace-nowrap">मोबाईल व संपर्क</th>
                    <th className="p-3 whitespace-nowrap">जिल्हा व गाव</th>
                    <th className="p-3 whitespace-nowrap">कार्यकारिणी, कक्ष व पद</th>
                    <th className="p-3 whitespace-nowrap">निधी नियोजन</th>
                    <th className="p-3 text-center whitespace-nowrap">कृती</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3d4b4]">
                  {filteredApps.map((app) => {
                    const isChecked = Boolean(app.id && selectedIdSet.has(app.id));
                    return (
                      <tr
                        key={app.id}
                        className={`transition-colors ${
                          isChecked ? 'bg-[#fff3e4]' : 'hover:bg-[#fff7ed]'
                        }`}
                      >
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectOne(app.id)}
                            aria-label={`${app.fullName} निवडा`}
                            className="w-4 h-4 accent-[#c2410c] cursor-pointer rounded"
                          />
                        </td>

                        <td className="p-3 text-center font-mono font-bold text-[#9a3412] whitespace-nowrap">
                          {app.id}
                          <span className="block text-[11px] text-[#8c5a3c] font-sans">
                            {app.submissionDate}
                          </span>
                        </td>

                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full border border-[#df9c5c] bg-[#fff5e8] overflow-hidden flex items-center justify-center flex-shrink-0">
                              {app.photoUrl ? (
                                <img
                                  src={app.photoUrl}
                                  alt={app.fullName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-xs font-bold text-[#9a3412]">
                                  {app.fullName?.charAt(0) || 'म'}
                                </span>
                              )}
                            </div>
                            <div>
                              <button
                                type="button"
                                onClick={() => setSelectedApp(app)}
                                className="text-left font-bold text-[#431407] hover:text-[#c2410c] hover:underline text-sm sm:text-base cursor-pointer focus:outline-none"
                                title="उभ्या फॉरमॅटमध्ये संपूर्ण माहिती पहा"
                              >
                                {app.fullName}
                              </button>
                              <div className="text-xs text-[#8c5a3c]">
                                {app.gender} • वय: {app.age || '-'} वर्षे •{' '}
                                {app.occupationType}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="p-3 space-y-0.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 font-mono text-[#29150b] font-semibold">
                            <Phone className="w-3.5 h-3.5 text-[#c2410c]" />
                            <span>{app.mobile}</span>
                          </div>
                          {app.email && (
                            <div className="flex items-center gap-1.5 text-[#7c2d12] text-xs truncate max-w-[170px]">
                              <Mail className="w-3.5 h-3.5 text-[#c2783e]" />
                              <span>{app.email}</span>
                            </div>
                          )}
                        </td>

                        <td className="p-3">
                          <div className="font-semibold text-[#29150b]">
                            {app.district}
                          </div>
                          <div className="text-xs text-[#7c2d12]">
                            {app.village}
                            {app.taluka ? `, ता. ${app.taluka}` : ''}
                          </div>
                        </td>

                        <td className="p-3">
                          <div className="font-bold text-[#9a3412]">
                            {app.targetLevel}
                          </div>
                          <div className="text-xs font-semibold text-[#431407]">
                            पद: {app.targetPost}
                            {app.targetLevel === 'विभागीय कार्यकारिणी' &&
                            app.division
                              ? ` • ${app.division}`
                              : app.targetLevel === 'इतर कक्ष कार्यकारिणी' &&
                                app.targetWing
                              ? ` • ${app.targetWing}`
                              : ''}
                          </div>
                        </td>

                        <td className="p-3 max-w-[230px] space-y-1">
                          {typeof app.monthlyContribution === 'number' && app.monthlyContribution > 0 && (
                            <div className="font-bold font-mono text-[#9a3412] text-xs sm:text-sm">
                              ₹{app.monthlyContribution.toLocaleString('en-IN')}/-
                              {app.paymentFrequency ? (
                                <span className="ml-1 font-sans text-[11px] font-semibold text-[#5c1d05]">
                                  ({app.paymentFrequency})
                                </span>
                              ) : null}
                            </div>
                          )}
                          {app.fundingPlan && app.fundingPlan.trim() ? (
                            <div className="text-xs text-[#29150b] line-clamp-2 font-medium">
                              {app.fundingPlan}
                            </div>
                          ) : !(typeof app.monthlyContribution === 'number' && app.monthlyContribution > 0) ? (
                            <div className="text-[#a1785a] text-xs italic">-</div>
                          ) : null}
                        </td>

                        <td className="p-3 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedApp(app)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bhagwa-texture-deep hover:brightness-95 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer border border-[#9a3412]"
                              title="उभ्या फॉरमॅटमध्ये संपूर्ण अर्ज पहा व प्रिंट करा"
                              aria-label={`${app.fullName} संपूर्ण अर्ज पहा`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              पहा
                            </button>
                            <button
                              type="button"
                              onClick={() => app.id && openDeleteModal([app.id])}
                              className="inline-flex items-center justify-center p-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 rounded-lg transition-colors cursor-pointer"
                              title="हा अर्ज डिलीट करा"
                              aria-label={`${app.fullName} डिलीट करा`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDeleteIds && pendingDeleteIds.length > 0 && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#291003]/65 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border-2 border-rose-600 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center flex-shrink-0 border border-rose-200">
                  <Trash2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-[#5c1d05]">
                  निवडलेले अर्ज डिलीट करायचे का?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isDeleting) {
                    setPendingDeleteIds(null);
                    setDeleteErrorInModal('');
                  }
                }}
                aria-label="बंद करा"
                className="text-[#8c5a3c] hover:text-[#431407] p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3.5 text-sm text-[#29150b] space-y-2">
              <p className="font-semibold">
                एकूण <strong className="font-mono text-rose-700">{pendingDeleteIds.length}</strong> अर्ज कायमचे डिलीट केले जातील. ही कृती पूर्ववत करता येणार नाही.
              </p>
              {pendingDeleteApps.length > 0 && (
                <ul className="text-xs text-[#431407] space-y-1 max-h-32 overflow-y-auto border-t border-rose-200 pt-2">
                  {pendingDeleteApps.slice(0, 5).map((item) => (
                    <li key={item.id} className="truncate font-medium">
                      • {item.fullName} - {item.targetPost} (<span className="font-mono">{item.id}</span>)
                    </li>
                  ))}
                  {pendingDeleteApps.length > 5 && (
                    <li className="text-[#7c2d12] font-bold">
                      ...आणि इतर {pendingDeleteApps.length - 5} अर्ज
                    </li>
                  )}
                </ul>
              )}
            </div>

            {deleteErrorInModal && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{deleteErrorInModal}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setPendingDeleteIds(null);
                  setDeleteErrorInModal('');
                }}
                className="px-4 py-2 bg-[#fff4e6] hover:bg-[#ffe8cf] text-[#5c1d05] rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                रद्द करा
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                {isDeleting ? 'डिलीट होत आहे...' : 'होय, कायमचे डिलीट करा'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Full Vertical Format Replica Modal */}
      {selectedApp && (
        <FormPrintReplica
          application={selectedApp}
          onClose={() => setSelectedApp(null)}
        />
      )}
    </div>
  );
};
