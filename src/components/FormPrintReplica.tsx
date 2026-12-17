import React, { useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { ApplicationFormData } from '../types/index';
import {
  OFFICIAL_NOTICE,
  CODE_OF_CONDUCT_PART_1,
  PLEDGE_PART_2_CLAUSES,
} from '../utils/constants';
import { Download, X, Loader2 } from 'lucide-react';

interface FormPrintReplicaProps {
  application: ApplicationFormData;
  onClose: () => void;
}

interface ReplicaDocumentBodyProps {
  application: ApplicationFormData;
  isFixedA4?: boolean;
  id?: string;
}

const ReplicaDocumentBody: React.FC<ReplicaDocumentBodyProps> = ({
  application,
  isFixedA4 = false,
  id,
}) => {
  const bodyTitle =
    application.targetLevel === 'इतर कक्ष कार्यकारिणी'
      ? `${application.targetWing} इच्छुक पदाधिकारी माहिती`
      : `${application.targetLevel}वर इच्छुक पदाधिकारी माहिती`;

  const rowPairClass = isFixedA4
    ? 'grid grid-cols-2 divide-x divide-[#7c2d12]/50'
    : 'print-a4-grid-2 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#7c2d12]/50';

  const labelColClass = isFixedA4
    ? 'w-40 flex-shrink-0 bg-[#fff3e4] px-3 py-2 font-bold text-[#5c1d05] border-r border-[#7c2d12]/60 flex items-center text-sm'
    : 'w-36 sm:w-40 flex-shrink-0 bg-[#fff3e4] px-3 py-2 font-bold text-[#5c1d05] border-r border-[#7c2d12]/60 flex items-center text-sm';

  const halfLabelClass = isFixedA4
    ? 'w-40 flex-shrink-0 bg-[#fff3e4] px-3 py-2 font-bold text-[#5c1d05] border-r border-[#7c2d12]/60 flex items-center text-sm'
    : 'w-36 sm:w-40 flex-shrink-0 bg-[#fff3e4] px-3 py-2 font-bold text-[#5c1d05] border-r border-[#7c2d12]/60 flex items-center text-sm';

  const addressGridClass = isFixedA4
    ? 'grid grid-cols-3 gap-x-3 gap-y-1.5 text-sm'
    : 'print-a4-grid-3 grid grid-cols-1 sm:grid-cols-3 gap-x-3 gap-y-1.5 text-sm';

  const organizationalQuestions = [
    {
      question: '1. मराठा सेवा संघात यापूर्वी भूषवलेली पदे',
      answer: application.previousPosts,
      minHeightClass: 'min-h-[30px]',
    },
    {
      question:
        '2. सध्याच्या पदावर काम करताना संघटना बांधणी, संघटना विस्तार आणि मराठा सेवा संघाचे परिवर्तनवादी विचार रूजविण्यासाठी केलेले प्रयत्न आणि राबविलेले उपक्रम. (जयंती, पुण्यतिथी, गुणवंतांचे सत्कार इत्यादी नेहमीचे कार्यक्रम वगळता)',
      answer: application.currentWorkInitiatives,
      minHeightClass: 'min-h-[38px]',
    },
    {
      question:
        '3. नवीन पद स्वीकारल्यानंतर संघटना बांधणी, संघटना विस्तार आणि मराठा सेवा संघाचे परिवर्तनवादी विचार रूजविण्यासाठी करणार असलेल्या प्रयत्न आणि राबविणार असलेले उपक्रम याबाबतचा कालबद्ध कृती आराखडा.',
      answer: application.futureActionPlan,
      minHeightClass: 'min-h-[38px]',
    },
    {
      question: '4. संघटनेच्या कामासाठी निधी उभारण्याचा कृती कार्यक्रम.',
      answer: application.fundraisingPlan,
      minHeightClass: 'min-h-[30px]',
    },
  ];

  return (
    <div
      id={id}
      style={{
        colorScheme: 'light',
        backgroundColor: '#ffffff',
        color: '#29150b',
        width: isFixedA4 ? '860px' : undefined,
        minHeight: isFixedA4 ? '1216px' : undefined,
        boxSizing: 'border-box',
      }}
      className={`bg-white ${
        isFixedA4 ? 'p-4' : 'max-w-[860px] mx-auto p-3 sm:p-5'
      } border-2 border-[#7c2d12] shadow-sm text-[#29150b] text-sm font-['Noto_Sans_Devanagari','Mukta',sans-serif] leading-snug space-y-2 flex flex-col justify-between`}
    >
      <div className="space-y-2.5">
        {/* Compact Header Ribbon */}
        <div className="bhagwa-texture-deep text-white px-4 py-2 rounded-xs flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm sm:text-base font-bold">
          <span className="whitespace-nowrap">जय जिजाऊ !</span>
          <span className="text-center">
            नोंदणी क्रमांक:{' '}
            <strong className="font-mono text-base sm:text-lg whitespace-nowrap">
              {application.id || 'MSS-2026'}
            </strong>
          </span>
          <span className="whitespace-nowrap">जय शिवराय !!</span>
        </div>

        {/* Portraits + Central Emblem + Title */}
        <div className="border-b-2 border-[#7c2d12] pb-2.5 flex items-center justify-between gap-3">
          {/* Jijau Portrait */}
          <div className="w-20 h-24 sm:w-22 sm:h-26 border border-[#df9c5c] p-0.5 bg-[#fff5e8] rounded-xs flex-shrink-0 shadow-xs">
            <img
              src={OFFICIAL_NOTICE.jijauPortraitPath}
              alt="राजमाता जिजाऊ"
              className="w-full h-full object-cover object-top"
            />
          </div>

          <div className="text-center flex-1 min-w-0 leading-tight">
            {/* MSS Logo */}
            <div className="w-16 h-16 sm:w-18 sm:h-18 mx-auto mb-1.5 flex items-center justify-center rounded-full overflow-hidden bg-white border-2 border-[#df9c5c] shadow-xs">
              <img
                src={OFFICIAL_NOTICE.mssLogoPath}
                alt="मराठा सेवा संघ लोगो"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#7c2d12] font-noto tracking-wide leading-tight">
              मराठा सेवा संघ
            </h2>
            <div className="mt-1">
              <span className="inline-block bhagwa-texture-deep text-white font-extrabold text-sm sm:text-base px-4 py-0.5 rounded shadow-2xs tracking-wide">
                कार्यकारिणी निवड प्रक्रिया 2027 - 2030
              </span>
            </div>
            <div className="mt-1.5 bhagwa-texture-medium text-[#431407] border border-[#df9c5c] font-bold text-sm sm:text-base py-1 px-4 rounded inline-block max-w-full">
              {bodyTitle}
            </div>
            <p className="text-xs sm:text-sm text-[#7c2d12] mt-1 font-semibold">
              संदर्भ पत्र: {OFFICIAL_NOTICE.letterNo} | दिनांक: {OFFICIAL_NOTICE.letterDate}
            </p>
          </div>

          {/* Shivaji Maharaj Portrait */}
          <div className="w-20 h-24 sm:w-22 sm:h-26 border border-[#df9c5c] p-0.5 bg-[#fff5e8] rounded-xs flex-shrink-0 shadow-xs">
            <img
              src={OFFICIAL_NOTICE.shivajiPortraitPath}
              alt="छत्रपती शिवाजी महाराज"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>

        {/* Official Details Table */}
        <div className="border border-[#7c2d12] divide-y divide-[#9a3412]/50 text-sm">
          {/* Row 1: कार्यकारिणी व इच्छुक पद */}
          <div className="flex bg-[#fff8ef]">
            <div className={`${labelColClass} bhagwa-texture-medium text-[#431407]`}>
              कार्यकारिणी व पद
            </div>
            <div className="flex-1 min-w-0 px-3 py-2 flex flex-wrap gap-x-4 gap-y-1 items-center font-medium">
              <span>
                स्तर: <strong>{application.targetLevel}</strong>
              </span>
              {application.targetLevel === 'विभागीय कार्यकारिणी' && application.division && (
                <span>
                  विभाग: <strong>{application.division}</strong>
                </span>
              )}
              {application.targetDistrict && application.targetLevel === 'जिल्हा कार्यकारिणी' && (
                <span>
                  जिल्हा: <strong>{application.targetDistrict}</strong>
                </span>
              )}
              {application.targetWing && application.targetLevel === 'इतर कक्ष कार्यकारिणी' && (
                <span>
                  कक्ष: <strong>{application.targetWing}</strong>
                </span>
              )}
              <span>
                08. इच्छुक पद:{' '}
                <strong className="text-[#9a3412] underline">{application.targetPost}</strong>
              </span>
            </div>
          </div>

          {/* Row 2: 01. संपूर्ण नाव */}
          <div className="flex">
            <div className={labelColClass}>01. संपूर्ण नाव</div>
            <div className="flex-1 min-w-0 px-3 py-2 font-bold text-[#29150b] text-base break-words flex items-center">
              {application.fullName || '-'}
            </div>
          </div>

          {/* Row 3: 02. लिंग & 03. जन्म दिनांक व वय */}
          <div className={rowPairClass}>
            <div className="flex min-w-0">
              <div className={labelColClass}>02. लिंग</div>
              <div className="flex-1 min-w-0 px-3 py-2 flex flex-wrap gap-x-3 gap-y-1 items-center font-semibold">
                {(['पुरुष', 'स्त्री', 'इतर'] as const).map((g) => (
                  <span key={g} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      className={`w-4 h-4 border border-[#7c2d12] rounded-xs inline-flex items-center justify-center text-xs font-bold ${
                        application.gender === g ? 'bg-[#c2410c] text-white' : ''
                      }`}
                    >
                      {application.gender === g ? '✓' : ''}
                    </span>
                    {g}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex min-w-0">
              <div className={halfLabelClass}>03. जन्म दिनांक / वय</div>
              <div className="flex-1 min-w-0 px-3 py-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <strong className="font-mono whitespace-nowrap text-sm sm:text-base">{application.dob || '-'}</strong>
                <span className="whitespace-nowrap">
                  वय: <strong>{application.age ? `${application.age} वर्षे` : '-'}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Row 4: 04. मोबाईल नं. & 05. ई मेल */}
          <div className={rowPairClass}>
            <div className="flex min-w-0">
              <div className={labelColClass}>04. मोबाईल नं.</div>
              <div className="flex-1 min-w-0 px-3 py-2 font-mono font-bold flex flex-wrap items-center gap-x-1 text-sm sm:text-base">
                <span className="whitespace-nowrap">{application.mobile || '-'}</span>
                {application.alternateMobile && (
                  <span className="whitespace-nowrap">/ {application.alternateMobile}</span>
                )}
              </div>
            </div>
            <div className="flex min-w-0">
              <div className={halfLabelClass}>05. ई-मेल</div>
              <div className="flex-1 min-w-0 px-3 py-2 font-mono break-all flex items-center text-sm">
                {application.email || '-'}
              </div>
            </div>
          </div>

          {/* Row 5: 06. कायमचा पत्ता */}
          <div className="flex">
            <div className={labelColClass}>06. कायमचा पत्ता</div>
            <div className={`flex-1 min-w-0 px-3 py-2 ${addressGridClass}`}>
              <div className="min-w-0 break-words">
                <span className="text-[#7c2d12]">घर नं: </span>
                <strong>{application.houseNo || '-'}</strong>
              </div>
              <div className={isFixedA4 ? 'col-span-2 min-w-0 break-words' : 'sm:col-span-2 min-w-0 break-words'}>
                <span className="text-[#7c2d12]">गल्ली/नगर: </span>
                <strong>{application.street || '-'}</strong>
              </div>
              <div className="min-w-0 break-words">
                <span className="text-[#7c2d12]">गाव/शहर: </span>
                <strong>{application.village || '-'}</strong>
              </div>
              <div className="min-w-0 break-words">
                <span className="text-[#7c2d12]">पोस्ट: </span>
                <span>{application.post || '-'}</span>
              </div>
              <div className="min-w-0 break-words">
                <span className="text-[#7c2d12]">तालुका: </span>
                <span>{application.taluka || '-'}</span>
              </div>
              <div className="min-w-0 break-words">
                <span className="text-[#7c2d12]">जिल्हा: </span>
                <strong>{application.district || '-'}</strong>
              </div>
              <div className="min-w-0 break-words">
                <span className="text-[#7c2d12]">पिन कोड: </span>
                <strong className="font-mono">{application.pincode || '-'}</strong>
              </div>
            </div>
          </div>

          {/* Row 6: 07. व्यवसाय */}
          <div className="flex">
            <div className={labelColClass}>07. व्यवसाय</div>
            <div className="flex-1 min-w-0 px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="bg-[#ffedd5] px-2.5 py-0.5 rounded font-bold text-[#5c1d05] border border-[#df9c5c]">
                {application.occupationType}
              </span>
              <span className="min-w-0 break-words">
                <span className="text-[#7c2d12]">पदनाम / स्वरूप: </span>
                <strong>{application.designationOrBusiness || '-'}</strong>
              </span>
            </div>
          </div>

          {/* Row 7: 09. आजीवन सभासदत्व & 10. राजकीय सक्रियता */}
          <div className={rowPairClass}>
            <div className="flex min-w-0">
              <div className={labelColClass}>09. आजीवन सभासद</div>
              <div className="flex-1 min-w-0 px-3 py-2 break-words flex items-center">
                <div>
                  <strong>{application.isLifeMember ? 'होय' : 'नाही'}</strong>
                  {application.isLifeMember && (
                    <span className="ml-1.5 text-sm">
                      (क्र: <strong className="font-mono">{application.lifeMemberNo || '-'}</strong>, पासून:{' '}
                      {application.lifeMemberSince || '-'})
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex min-w-0">
              <div className={halfLabelClass}>10. राजकीय सक्रियता</div>
              <div className="flex-1 min-w-0 px-3 py-2 break-words flex items-center">
                <div>
                  <strong>{application.isPoliticalActive ? 'होय' : 'नाही'}</strong>
                  {application.isPoliticalActive && (
                    <span className="ml-1.5 text-sm">
                      ({application.politicalParty || '-'} - {application.politicalDesignation || '-'})
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Row 8: 11. निधी नियोजन */}
          <div className="flex">
            <div className={labelColClass}>11. निधी नियोजन</div>
            <div className="flex-1 min-w-0 px-3 py-2 text-[#29150b] whitespace-pre-wrap break-words font-medium flex items-center">
              {application.fundingPlan && application.fundingPlan.trim()
                ? application.fundingPlan.trim()
                : application.monthlyContribution
                ? `रु. ${application.monthlyContribution}/-`
                : '-'}
            </div>
          </div>
        </div>

        {/* Family Members Table */}
        <div className="pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <h3 className="font-bold text-sm sm:text-base font-noto text-[#7c2d12]">
              ❖ कौटुंबिक माहिती ❖
            </h3>
            <span className="text-xs sm:text-sm text-[#7c2d12] font-medium">
              अर्जदार: {application.fullName} | नोंदणी क्र. {application.id || 'MSS-2026'}
            </span>
          </div>

          <div className={isFixedA4 ? '' : 'overflow-x-auto'}>
            <table className="w-full text-left text-xs sm:text-sm border border-[#7c2d12] border-collapse">
              <thead>
                <tr className="bhagwa-texture-medium border-b border-[#7c2d12] text-[#431407] font-bold">
                  <th className="px-2.5 py-1.5 text-center w-10 border-r border-[#7c2d12]/65">अ.क्र.</th>
                  <th className="px-3 py-1.5 border-r border-[#7c2d12]/65">कुटुंबातील सदस्याचे संपूर्ण नाव</th>
                  <th className="px-2.5 py-1.5 border-r border-[#7c2d12]/65">नाते</th>
                  <th className="px-2.5 py-1.5 border-r border-[#7c2d12]/65">जन्म दिनांक / वय</th>
                  <th className="px-2.5 py-1.5 border-r border-[#7c2d12]/65">व्यवसाय</th>
                  <th className="px-2.5 py-1.5">शिक्षण</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7c2d12]/45 font-medium">
                {application.familyMembers && application.familyMembers.length > 0 ? (
                  application.familyMembers.map((m, idx) => (
                    <tr key={m.id || idx}>
                      <td className="px-2.5 py-1.5 text-center font-bold border-r border-[#7c2d12]/50">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-1.5 font-bold text-[#29150b] border-r border-[#7c2d12]/50">
                        {m.fullName || '-'}
                      </td>
                      <td className="px-2.5 py-1.5 border-r border-[#7c2d12]/50">{m.relation || '-'}</td>
                      <td className="px-2.5 py-1.5 border-r border-[#7c2d12]/50">{m.dob || '-'}</td>
                      <td className="px-2.5 py-1.5 border-r border-[#7c2d12]/50">{m.occupation || '-'}</td>
                      <td className="px-2.5 py-1.5">{m.education || '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-3 py-2 text-center text-[#8c5a3c] italic">
                      कोणतीही कौटुंबिक माहिती नोंदवलेली नाही.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* भाग 4 अंतर्गत संघटनात्मक कार्य व कृती आराखडा */}
        <div className="border border-[#7c2d12] divide-y divide-[#9a3412]/50 text-xs sm:text-sm">
          <div className="bhagwa-texture-medium px-3 py-1.5 font-bold text-[#431407]">
            भाग 4 अंतर्गत संघटनात्मक कार्य व कृती आराखडा
          </div>
          {organizationalQuestions.map((item, idx) => (
            <div key={idx} className="bg-white">
              <div className="bg-[#fff8ef] px-3 py-1.5 font-bold text-[#5c1d05] border-b border-[#7c2d12]/30 leading-snug">
                {item.question}
              </div>
              <div
                className={`px-3 py-2 text-[#29150b] whitespace-pre-wrap break-words font-medium ${item.minHeightClass}`}
              >
                {item.answer && item.answer.trim() ? item.answer.trim() : ''}
              </div>
            </div>
          ))}
        </div>

        {/* Page 1 Footer */}
      </div>
      <div className="pt-2 border-t border-dashed border-[#c2410c]/70 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#7c2d12] font-bold">
        <span>मराठा सेवा संघ केंद्रीय कार्यालय, महाराष्ट्र</span>
        <span>पान 1 | सचिव कार्यालय: {OFFICIAL_NOTICE.secretaryName}</span>
      </div>
    </div>
  );
};

const ReplicaPageTwo: React.FC<ReplicaDocumentBodyProps> = ({
  application,
  isFixedA4 = false,
  id,
}) => {
  const photoSignRowClass = isFixedA4
    ? 'mt-2.5 pt-2.5 border-t-2 border-[#7c2d12] flex flex-row items-end justify-between gap-4'
    : 'print-a4-row-between mt-2.5 pt-2.5 border-t-2 border-[#7c2d12] flex flex-col sm:flex-row sm:items-end justify-between gap-3';

  const executiveLevelShort =
    application.targetLevel === 'इतर कक्ष कार्यकारिणी'
      ? application.targetWing
      : application.targetLevel?.replace(' कार्यकारिणी', '') || '____________';

  const executiveFullLabel =
    application.targetLevel === 'विभागीय कार्यकारिणी' && application.division
      ? `${application.targetLevel} (${application.division})`
      : application.targetLevel === 'जिल्हा कार्यकारिणी' && (application.targetDistrict || application.district)
      ? `${application.targetLevel} (${application.targetDistrict || application.district})`
      : application.targetLevel === 'इतर कक्ष कार्यकारिणी' && application.targetWing
      ? `${application.targetLevel} (${application.targetWing})`
      : application.targetLevel || '____________________';

  return (
    <div
      id={id}
      style={{
        colorScheme: 'light',
        backgroundColor: '#ffffff',
        color: '#29150b',
        width: isFixedA4 ? '860px' : undefined,
        minHeight: isFixedA4 ? '1216px' : undefined,
        boxSizing: 'border-box',
      }}
      className={`bg-white ${
        isFixedA4 ? 'p-4' : 'max-w-[860px] mx-auto p-3 sm:p-5'
      } border-2 border-[#7c2d12] shadow-sm text-[#29150b] text-xs font-['Noto_Sans_Devanagari','Mukta',sans-serif] leading-snug flex flex-col justify-between space-y-2`}
    >
      <div className="space-y-2">
        {/* Compact Page 2 Header Ribbon */}
        <div className="bhagwa-texture-deep text-white px-4 py-1.5 rounded-xs flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
          <span>मराठा सेवा संघ - कार्यकारिणी निवड प्रक्रिया 2027 - 2030</span>
          <span className="font-mono whitespace-nowrap">
            नोंदणी क्र.: {application.id || 'MSS-2026'}
          </span>
        </div>

        {/* 12. मराठा सेवा संघ आदर्श आचारसंहिता व हमीपत्र */}
        <div className="border border-[#7c2d12] bg-[#fffaf4]">
          <div className="bhagwa-texture-medium px-3 py-1.5 font-bold text-[#431407] border-b border-[#7c2d12] text-sm flex flex-wrap items-center justify-between gap-2">
            <span>12. मराठा सेवा संघ आदर्श आचारसंहिता व हमीपत्र</span>
            <strong className="text-[#9a3412] text-xs">[✓] हमीपत्र व आचारसंहिता मान्य आहे.</strong>
          </div>

          <div className="p-2.5 space-y-2 text-[11.5px] leading-[1.42] text-[#29150b]">
            {/* भाग 1 : आदर्श आचारसंहिता */}
            <div className="bg-white border border-[#df9c5c] p-2.5 space-y-1">
              <div className="font-extrabold text-[#7c2d12] text-xs border-b border-[#edc69f] pb-1 mb-1">
                भाग 1 : आदर्श आचारसंहिता
              </div>
              {CODE_OF_CONDUCT_PART_1.map((item) => (
                <div key={item.num}>
                  <p>
                    <strong>
                      {item.num}. {item.title}:
                    </strong>{' '}
                    {item.body}
                  </p>
                  {'subItems' in item && item.subItems && (
                    <div className="pl-4 font-semibold text-[#5c1d05]">
                      {item.subItems.map((sub, i) => (
                        <p key={i}>{sub}</p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* भाग 2 : हमीपत्र */}
            <div className="bg-white border border-[#df9c5c] p-2.5 space-y-1">
              <div className="font-extrabold text-[#7c2d12] text-xs border-b border-[#edc69f] pb-1 mb-1">
                भाग 2 : हमीपत्र
              </div>
              <p className="font-semibold">
                मी, श्री./सौ./कु.{' '}
                <strong className="underline">{application.fullName?.trim() || '______________________________'}</strong>
                , राहणार{' '}
                <strong className="underline">{application.village?.trim() || '____________________'}</strong>
                , ता.{' '}
                <strong className="underline">{application.taluka?.trim() || '____________'}</strong>
                , जि.{' '}
                <strong className="underline">{application.district?.trim() || '____________'}</strong>
                , मराठा सेवा संघाच्या{' '}
                <strong className="underline">{executiveLevelShort}</strong>{' '}
                (तालुका/जिल्हा/विभागीय/राज्य) कार्यकारिणीवर{' '}
                <strong className="underline">{application.targetPost?.trim() || '____________'}</strong>{' '}
                या पदावर माझी निवड झाल्यानिमित्त, या हमीपत्राद्वारे सत्य व गांभीर्यपूर्वक प्रतिज्ञा करतो/करते की:
              </p>

              {PLEDGE_PART_2_CLAUSES.map((clause) => (
                <p key={clause.num}>
                  <strong>
                    {clause.num}. {clause.title}:
                  </strong>{' '}
                  {clause.body}
                </p>
              ))}

              <p className="font-bold text-[#5c1d05] pt-0.5">
                वरील सर्व अटी, नियम व मजकूर मला पूर्णपणे मान्य असून, मी हे हमीपत्र स्वखुशीने व कोणत्याही दबावाशिवाय लिहून देत आहे.
              </p>

              <div className="pt-1.5 mt-1 border-t border-dashed border-[#c2410c]/50 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] text-[#431407]">
                <div>
                  नाव: <strong>{application.fullName?.trim() || '____________________'}</strong>
                </div>
                <div>
                  पद: <strong>{application.targetPost?.trim() || '____________________'}</strong>
                </div>
                <div>
                  कार्यकारिणी: <strong>{executiveFullLabel}</strong>
                </div>
                <div>
                  आजीवन सभासद क्रमांक:{' '}
                  <strong className="font-mono">
                    {application.isLifeMember ? (application.lifeMemberNo?.trim() || 'होय') : '____________________'}
                  </strong>
                </div>
                <div>
                  मोबाईल क्रमांक: <strong className="font-mono">{application.mobile?.trim() || '____________________'}</strong>
                </div>
                <div>
                  ठिकाण: <strong>{application.submissionPlace?.trim() || application.village?.trim() || '____________________'}</strong>
                  {' | '}दिनांक: <strong className="font-mono">{application.submissionDate || '____________'}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Photo, Place/Date & Signature Strip (आदर्श आचारसंहिता व हमीपत्राच्या खाली) */}
        <div className={photoSignRowClass}>
          <div className="flex items-end gap-4">
            <div className="w-22 h-24 sm:w-24 sm:h-26 border-2 border-[#7c2d12] bg-[#fff8f0] flex items-center justify-center overflow-hidden flex-shrink-0 shadow-xs">
              {application.photoUrl ? (
                <img
                  src={application.photoUrl}
                  alt="अर्जदार फोटो"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-sm text-[#8c5a3c] font-bold text-center p-1">
                  फोटो
                </span>
              )}
            </div>
            <div className="text-xs sm:text-sm space-y-1 text-[#431407] min-w-0">
              <div className="break-words">
                ठिकाण: <strong>{application.submissionPlace || application.village || '-'}</strong>
              </div>
              <div>
                दिनांक: <strong className="font-mono">{application.submissionDate}</strong>
              </div>
            </div>
          </div>

          <div className="text-right flex flex-col items-end">
            <div className="w-48 h-18 border-b-2 border-[#7c2d12] flex items-center justify-center p-1 bg-[#fffaf4] shadow-xs">
              {application.signatureUrl ? (
                <img
                  src={application.signatureUrl}
                  alt="स्वाक्षरी"
                  className="max-h-14 max-w-full object-contain"
                />
              ) : (
                <span className="text-sm text-[#8c5a3c]">स्वाक्षरी</span>
              )}
            </div>
            <span className="text-xs sm:text-sm font-bold text-[#5c1d05] mt-1 block">
              अर्जदाराची स्वाक्षरी ({application.fullName || 'अर्जदार'})
            </span>
          </div>
        </div>
      </div>

      {/* Central Office Footer */}
      <div className="pt-1.5 border-t border-dashed border-[#c2410c]/70 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7c2d12] font-bold">
        <span>मराठा सेवा संघ केंद्रीय कार्यालय, महाराष्ट्र</span>
        <span>पान 2 | सचिव कार्यालय: {OFFICIAL_NOTICE.secretaryName}</span>
      </div>
    </div>
  );
};

async function appendElementToPdfPages(
  pdf: jsPDF,
  element: HTMLElement,
  isFirstDocumentPage: boolean
): Promise<boolean> {
  const imgs = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
    })
  );

  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    backgroundColor: '#ffffff',
    width: element.scrollWidth,
    height: element.scrollHeight,
    cacheBust: true,
    skipFonts: true,
  });

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = dataUrl;
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 3;
  const usableWidth = pageWidth - margin * 2;
  const usableHeight = pageHeight - margin * 2;

  const targetRatio = usableHeight / usableWidth;
  const imageRatio = img.height / img.width;

  if (imageRatio <= targetRatio * 1.04) {
    if (!isFirstDocumentPage) {
      pdf.addPage();
    }
    const scale = Math.min(usableWidth / img.width, usableHeight / img.height);
    const renderWidth = img.width * scale;
    const renderHeight = img.height * scale;
    const offsetX = (pageWidth - renderWidth) / 2;
    const offsetY = (pageHeight - renderHeight) / 2;
    pdf.addImage(dataUrl, 'PNG', offsetX, offsetY, renderWidth, renderHeight, undefined, 'FAST');
    return false;
  }

  // Long content slice across consecutive full-width A4 portrait pages
  const slicePixelHeight = Math.floor(img.width * targetRatio);
  let yOffset = 0;
  let first = isFirstDocumentPage;

  while (yOffset < img.height) {
    if (!first) {
      pdf.addPage();
    }
    first = false;

    const currentSliceHeight = Math.min(slicePixelHeight, img.height - yOffset);
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = currentSliceHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        img,
        0,
        yOffset,
        img.width,
        currentSliceHeight,
        0,
        0,
        img.width,
        currentSliceHeight
      );
      const sliceDataUrl = canvas.toDataURL('image/png');
      const renderHeight = (currentSliceHeight / img.width) * usableWidth;
      pdf.addImage(sliceDataUrl, 'PNG', margin, margin, usableWidth, renderHeight, undefined, 'FAST');
    }
    yOffset += currentSliceHeight;
  }

  return false;
}

export const FormPrintReplica: React.FC<FormPrintReplicaProps> = ({ application, onClose }) => {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const page1ExportRef = useRef<HTMLDivElement>(null);
  const page2ExportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleDownloadDirectPdf = async () => {
    const p1 = page1ExportRef.current;
    const p2 = page2ExportRef.current;
    if (!p1 || !p2) return;

    setIsDownloadingPdf(true);
    setPdfError('');

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      await appendElementToPdfPages(pdf, p1, true);
      await appendElementToPdfPages(pdf, p2, false);

      const safeName = (application.fullName || 'अर्जदार').replace(/[^a-zA-Z0-9_\u0900-\u097F_-]/g, '_');
      const safeId = (application.id || 'MSS-2026').replace(/[^a-zA-Z0-9_-]/g, '_');
      pdf.save(`Maratha_Seva_Sangh_${safeName}_${safeId}.pdf`);
    } catch (err) {
      console.error('Direct PDF generation failed:', err);
      setPdfError('PDF तयार करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="print-modal-root fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#291003]/75 backdrop-blur-sm overflow-y-auto">
      <div className="print-modal-shell relative bg-white text-[#29150b] rounded-xl max-w-4xl w-full max-h-[95vh] flex flex-col shadow-2xl overflow-hidden my-auto border-2 border-[#c2410c]">
        {/* Modal Top Bar - Hidden in Print */}
        <div className="no-print bhagwa-texture-medium text-[#431407] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#e5ab75]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-xs sm:text-base font-noto text-[#5c1d05]">
              अधिकृत अर्ज प्रपत्र - {application.id || 'MSS-2026'}
            </span>
            <span className="text-[11px] sm:text-xs bg-white/90 px-2 py-0.5 rounded text-[#7c2d12] border border-[#df9c5c] font-mono font-bold">
              {application.targetLevel} - {application.targetPost}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadDirectPdf}
              disabled={isDownloadingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 bhagwa-texture-deep hover:brightness-95 text-white rounded-md text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer border border-[#9a3412] disabled:opacity-60"
            >
              {isDownloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              {isDownloadingPdf ? 'PDF तयार होत आहे...' : 'अर्ज प्रिंट करा'}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="text-[#7c2d12] hover:text-[#431407] p-1 rounded hover:bg-[#fed7aa] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {pdfError && (
          <div className="no-print px-4 py-2 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs font-semibold">
            {pdfError}
          </div>
        )}

        {/* Responsive Preview & Printable Paper */}
        <div id="printable-replica-document" className="print-scroll-area flex-1 overflow-y-auto p-2.5 sm:p-5 bg-[#fff8f0] space-y-5">
          <ReplicaDocumentBody application={application} />
          <ReplicaPageTwo application={application} />
        </div>

        {/* Dedicated Off-Screen Fixed 860px Width Desktop-A4 Clones for PDF Export */}
        <div
          aria-hidden="true"
          className="no-print fixed -left-[99999px] top-0 pointer-events-none select-none bg-white space-y-6"
        >
          <div ref={page1ExportRef} style={{ width: '860px', minHeight: '1216px', backgroundColor: '#ffffff' }}>
            <ReplicaDocumentBody application={application} isFixedA4 />
          </div>
          <div ref={page2ExportRef} style={{ width: '860px', minHeight: '1216px', backgroundColor: '#ffffff' }}>
            <ReplicaPageTwo application={application} isFixedA4 />
          </div>
        </div>

        {/* Modal Bottom Bar - Hidden in Print */}
        <div className="no-print bhagwa-texture-soft px-4 sm:px-6 py-2.5 border-t border-[#e9bd92] flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm text-[#5c1d05] font-medium">
            टीप: &apos;अर्ज प्रिंट करा&apos; वर क्लिक करताच संपूर्ण अर्ज उभ्या A4 पानांवर PDF स्वरूपात डाऊनलोड होईल.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bhagwa-texture-deep hover:brightness-95 text-white rounded-md text-xs sm:text-sm font-bold transition-all cursor-pointer border border-[#9a3412] flex-shrink-0"
          >
            बंद करा
          </button>
        </div>
      </div>
    </div>
  );
};
