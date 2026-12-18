import React, { useState } from 'react';
import { ApplicationFormData } from '../types/index';
import { OFFICIAL_NOTICE } from '../utils/constants';
import { buildWhatsAppShareUrl, buildEmailShareUrl } from '../utils/logic';
import { CheckCircle2, Phone, Mail, Printer, PlusCircle, X } from 'lucide-react';

interface SuccessReceiptModalProps {
  applications: ApplicationFormData[];
  onClose: () => void;
  onViewReplica: (application: ApplicationFormData) => void;
  onNewApplication: () => void;
}

export const SuccessReceiptModal: React.FC<SuccessReceiptModalProps> = ({
  applications,
  onClose,
  onViewReplica,
  onNewApplication,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  if (!applications || applications.length === 0) return null;

  const activeApp = applications[activeIndex] || applications[0];
  const isMulti = applications.length > 1;

  const combinedShareApp: ApplicationFormData = isMulti
    ? {
        ...activeApp,
        id: applications.map((a) => a.id).filter(Boolean).join(', '),
        targetPost: applications.map((a) => a.targetPost).join(', '),
      }
    : activeApp;

  const whatsappUrl = buildWhatsAppShareUrl(
    combinedShareApp,
    OFFICIAL_NOTICE.whatsappNumber
  );
  const emailUrl = buildEmailShareUrl(combinedShareApp, OFFICIAL_NOTICE.email);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#291003]/65 backdrop-blur-sm overflow-y-auto">
      <div className="relative bg-white text-[#29150b] rounded-2xl max-w-xl w-full p-6 shadow-2xl border-2 border-emerald-600 animate-in fade-in zoom-in-95 duration-150 my-auto">
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 text-[#8c5a3c] hover:text-[#431407] p-1 rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Success Header */}
        <div className="text-center">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <span className="text-xs uppercase font-bold tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            नोंदणी यशस्वी !
          </span>

          <h3 className="text-xl sm:text-2xl font-bold font-noto text-[#431407] mt-2">
            {isMulti
              ? `आपले ${applications.length} पदांचे स्वतंत्र अर्ज केंद्रीय कार्यालयाकडे सादर झाले आहेत!`
              : 'आपला अर्ज केंद्रीय कार्यालयाकडे सादर झाला आहे!'}
          </h3>
          <p className="text-xs text-[#7c2d12] mt-1 font-medium">
            मराठा सेवा संघ केंद्रीय कार्यालय पत्र {OFFICIAL_NOTICE.letterNo}
          </p>
        </div>

        {/* Multi-post selector pills if > 1 */}
        {isMulti && (
          <div className="mt-4 space-y-1.5">
            <p className="text-xs font-bold text-[#5c1d05]">
              प्रत्येक पदाचा स्वतंत्र अर्ज नोंदणी क्रमांक (प्रत पाहण्यासाठी निवडा):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {applications.map((item, idx) => (
                <button
                  key={item.id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    idx === activeIndex
                      ? 'bhagwa-texture-deep text-white border-[#9a3412]'
                      : 'bg-[#fff7ed] text-[#5c1d05] border-[#df9c5c] hover:bg-[#ffedd5]'
                  }`}
                >
                  {item.targetPost} ({item.id})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Receipt Box */}
        <div className="mt-4 bhagwa-texture-soft border border-[#e9bd92] rounded-xl p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between border-b border-[#e5ab75] pb-2">
            <span className="text-[#5c1d05] font-medium">अधिकृत नोंदणी क्रमांक:</span>
            <span className="font-mono font-bold text-[#5c1d05] text-base bg-[#ffedd5] px-2.5 py-0.5 rounded border border-[#df9c5c]">
              {activeApp.id}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#5c1d05]">अर्जदाराचे नाव:</span>
            <span className="font-bold text-[#29150b]">{activeApp.fullName}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#5c1d05]">मोबाईल क्रमांक:</span>
            <span className="font-mono text-[#29150b] font-semibold">{activeApp.mobile}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#5c1d05]">कार्यकारिणी व पद:</span>
            <span className="font-semibold text-[#29150b]">
              {activeApp.targetLevel} {activeApp.division ? `- ${activeApp.division}` : ''} - {activeApp.targetPost}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#5c1d05]">जिल्हा:</span>
            <span className="text-[#29150b] font-semibold">{activeApp.district}</span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <span className="text-[#5c1d05] flex-shrink-0">निधी नियोजन:</span>
            <span className="font-semibold text-[#29150b] text-right break-words">
              {activeApp.fundingPlan && activeApp.fundingPlan.trim()
                ? activeApp.fundingPlan.trim()
                : activeApp.monthlyContribution
                ? `रु. ${activeApp.monthlyContribution}/-`
                : '-'}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 space-y-2.5">
          <p className="text-xs font-semibold text-[#431407] text-center">
            पुढील पायरी: केंद्रीय कार्यालयाला व सचिवांना आपल्या अर्जाची प्रत पाठवा:
          </p>

          {/* WhatsApp Direct */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md transition-colors"
          >
            <Phone className="w-4 h-4" />
            केंद्रीय कार्यालयाला WhatsApp वर पाठवा - 8275520397
          </a>

          {/* Email Direct */}
          <a
            href={emailUrl}
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-[#d97706] hover:bg-[#b45309] text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md transition-colors"
          >
            <Mail className="w-4 h-4" />
            सचिवांना ई-मेल द्वारे पाठवा
          </a>

          {/* Print Replica */}
          <button
            type="button"
            onClick={() => onViewReplica(activeApp)}
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bhagwa-texture-deep hover:brightness-95 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer border border-[#9a3412]"
          >
            <Printer className="w-4 h-4" />
            {isMulti
              ? `मूळ फॉरमॅटमध्ये "${activeApp.targetPost}" अर्ज पहा / प्रिंट करा`
              : 'मूळ फॉरमॅटप्रमाणे संपूर्ण अर्ज पहा / प्रिंट करा'}
          </button>

          <button
            type="button"
            onClick={onNewApplication}
            className="flex items-center justify-center gap-2 w-full py-2 px-4 bg-[#fff4e6] hover:bg-[#ffe8cf] text-[#5c1d05] border border-[#df9c5c] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            दुसरा नवा अर्ज भरा
          </button>
        </div>
      </div>
    </div>
  );
};
