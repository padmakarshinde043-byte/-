import React, { useState, useEffect } from 'react';
import {
  ApplicationFormData,
  Gender,
  OccupationType,
  TargetLevel,
} from '../types/index';
import {
  EXECUTIVE_BODIES,
  OFFICIAL_POSTS,
  MARATHA_SEVA_SANGH_WINGS,
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_DIVISIONS,
  OCCUPATION_TYPES,
  CONTRIBUTION_OPTIONS,
  CODE_OF_CONDUCT_PART_1,
  PLEDGE_PART_2_INTRO,
  PLEDGE_PART_2_CLOSING,
  PLEDGE_PART_2_CLAUSES,
} from '../utils/constants';
import { calculateAge, validateApplication } from '../utils/logic';
import { submitMultipleApplicationsToFirestore } from '../utils/firestoreService';
import { FamilyTable } from './FamilyTable';
import { PhotoUpload } from './PhotoUpload';
import { SignaturePad } from './SignaturePad';
import {
  User,
  MapPin,
  Briefcase,
  CreditCard,
  AlertCircle,
  FileText,
  Send,
  Building2,
  ShieldCheck,
  ClipboardList,
} from 'lucide-react';

interface ApplicationFormProps {
  onSubmitSuccess: (applications: ApplicationFormData[]) => void;
}

const STORAGE_KEY = 'mss_application_draft_2026';

const initialFormData: ApplicationFormData = {
  targetLevel: 'राज्य कार्यकारिणी',
  division: 'पुणे / पश्चिम महाराष्ट्र विभाग',
  targetDistrict: 'पुणे',
  targetWing: 'जिजाऊ ब्रिगेड',
  targetPost: 'अध्यक्ष',
  targetPosts: ['अध्यक्ष'],

  fullName: '',
  gender: 'पुरुष',
  dob: '',
  age: '',
  mobile: '',
  alternateMobile: '',
  email: '',
  houseNo: '',
  street: '',
  village: '',
  post: '',
  taluka: '',
  district: 'पुणे',
  pincode: '',
  occupationType: 'व्यवसाय',
  designationOrBusiness: '',
  isLifeMember: false,
  lifeMemberSince: '',
  lifeMemberNo: '',
  isPoliticalActive: false,
  politicalParty: '',
  politicalDesignation: '',

  monthlyContribution: null,
  customContribution: undefined,
  paymentFrequency: undefined,
  fundingPlan: '',

  familyMembers: [],
  photoUrl: '',
  signatureUrl: '',
  previousPosts: '',
  currentWorkInitiatives: '',
  futureActionPlan: '',
  fundraisingPlan: '',
  agreedToTerms: true,
  submissionDate: new Date().toLocaleDateString('en-GB'),
  submissionPlace: '',
};

function getFriendlySubmitError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();

  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'तात्पुरती सर्व्हर मर्यादा पूर्ण झाली आहे. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || lower.includes('network')) {
    return 'इंटरनेट कनेक्शन किंवा सर्व्हरशी संपर्क तुटला आहे. कृपया नेटवर्क तपासून पुन्हा प्रयत्न करा.';
  }
  if (lower.includes('exceeds the maximum') || lower.includes('invalid-argument')) {
    return 'अर्जातील फाईल किंवा मजकूर आकार खूपच मोठा आहे. कृपया फोटो/स्वाक्षरी लहान करून पुन्हा प्रयत्न करा.';
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'सर्व्हरशी जोडणी किंवा परवानगीमध्ये मोठी तांत्रिक अडचण आली आहे. कृपया पान रिफ्रेश करून पुन्हा प्रयत्न करा.';
  }
  return 'अर्ज जमा करताना मोठी तांत्रिक अडचण आली आहे. कृपया इंटरनेट तपासून पुन्हा प्रयत्न करा.';
}

export const ApplicationForm: React.FC<ApplicationFormProps> = ({ onSubmitSuccess }) => {
  const [formData, setFormData] = useState<ApplicationFormData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ApplicationFormData>;
        const restoredPosts =
          Array.isArray(parsed.targetPosts) && parsed.targetPosts.length > 0
            ? parsed.targetPosts.filter(Boolean)
            : parsed.targetPost
            ? [parsed.targetPost]
            : ['अध्यक्ष'];
        return {
          ...initialFormData,
          ...parsed,
          targetPosts: restoredPosts,
          targetPost: restoredPosts[0] || '',
        };
      }
    } catch (e) {
      console.error('Error reading draft:', e);
    }
    return initialFormData;
  });

  const [isOtherAmountOpen, setIsOtherAmountOpen] = useState<boolean>(() => {
    const presetAmounts = [1000, 2000, 3000, 4000, 5000];
    return (
      formData.customContribution !== undefined ||
      (typeof formData.monthlyContribution === 'number' &&
        formData.monthlyContribution > 0 &&
        !presetAmounts.includes(formData.monthlyContribution))
    );
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
    } catch (e) {
      console.error('Draft save failed:', e);
    }
  }, [formData]);

  const handleDobChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const computedAge = calculateAge(val);
    setFormData((prev) => ({
      ...prev,
      dob: val,
      age: computedAge > 0 ? computedAge : '',
    }));
    if (errors.dob) {
      setErrors((prev) => ({ ...prev, dob: '' }));
    }
  };

  const handleInputChange = (field: keyof ApplicationFormData, value: unknown) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const selectedPostsList: string[] =
    Array.isArray(formData.targetPosts) && formData.targetPosts.length > 0
      ? formData.targetPosts
      : formData.targetPost
      ? [formData.targetPost]
      : [];

  const toggleTargetPost = (postName: string) => {
    setFormData((prev) => {
      const current =
        Array.isArray(prev.targetPosts) && prev.targetPosts.length > 0
          ? prev.targetPosts
          : prev.targetPost
          ? [prev.targetPost]
          : [];
      const exists = current.includes(postName);
      const nextPosts = exists
        ? current.filter((p) => p !== postName)
        : [...current, postName];
      return {
        ...prev,
        targetPosts: nextPosts,
        targetPost: nextPosts[0] || '',
      };
    });
    if (errors.targetPost) {
      setErrors((prev) => ({ ...prev, targetPost: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateApplication(formData);

    if (!validation.isValid) {
      setErrors(validation.errors);
      const firstErrorKey = Object.keys(validation.errors)[0];
      const element = document.getElementById(`field-${firstErrorKey}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const savedApplications = await submitMultipleApplicationsToFirestore(formData);
      localStorage.removeItem(STORAGE_KEY);
      onSubmitSuccess(savedApplications);
    } catch (err) {
      console.error('Firestore submission failed:', err);
      setSubmitError(getFriendlySubmitError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 font-noto">
      <form noValidate onSubmit={handleSubmit} className="bg-[#fffdf9] rounded-xl shadow-sm border border-[#e9bd92] overflow-hidden text-sm sm:text-base">
        {/* Form Header Title */}
        <div className="bhagwa-texture-deep text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[#9a3412]">
          <div>
            <div className="inline-block bg-white/15 border border-white/30 px-2.5 py-0.5 rounded text-xs sm:text-sm font-extrabold tracking-wide text-[#fff7ed] mb-1">
              कार्यकारिणी निवड प्रक्रिया 2027 - 2030
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold font-noto tracking-tight text-white drop-shadow-xs">
              इच्छुक पदाधिकारी माहिती संकलन नमुना अर्ज
            </h2>
            <p className="text-xs sm:text-sm text-[#fff2e2] font-medium mt-0.5">
              मराठा सेवा संघ केंद्रीय कार्यालय, महाराष्ट्र | अंतिम मुदत: 30 नोव्हेंबर 2026
            </p>
          </div>
          <span className="self-start sm:self-auto text-xs sm:text-sm bg-[#fffaf2] text-[#7c2d12] px-3 py-1 rounded-md border border-[#df9c5c] font-bold shadow-2xs">
            {formData.targetLevel}
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-6 text-sm sm:text-base">
          {/* ============================================================== */}
          {/* 0. सुरुवातीचा प्रश्न: चार कार्यकारिणी पैकी निवड */}
          {/* ============================================================== */}
          <section id="field-targetLevel" className="bhagwa-texture-soft border border-[#e9bd92] rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-2.5 pb-2.5 border-b border-[#e5ab75]">
              <Building2 className="w-6 h-6 text-[#c2410c] mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
                  सुरुवातीचा प्रश्न: आपण खालील 4 पैकी कोणत्या कार्यकारिणीसाठी अर्ज करत आहात? <span className="text-rose-600">*</span>
                </h3>
                <p className="text-xs sm:text-sm text-[#431407] mt-0.5">
                  मराठा सेवा संघ राज्य, विभागीय, जिल्हा किंवा इतर 34 कक्षांपैकी आपली इच्छित कार्यकारिणी निवडा.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-0.5">
              {EXECUTIVE_BODIES.map((body) => (
                <label
                  key={body}
                  className={`flex items-center gap-2 p-2.5 sm:p-3 rounded-lg border text-sm cursor-pointer transition-all ${
                    formData.targetLevel === body
                      ? 'bhagwa-texture-medium text-[#431407] border-[#c2410c] ring-1 ring-[#ea580c] font-bold shadow-2xs'
                      : 'bg-white border-[#e7b587] text-[#29150b] hover:bg-[#fff7ed] font-semibold'
                  }`}
                >
                  <input
                    type="radio"
                    name="targetLevel"
                    value={body}
                    checked={formData.targetLevel === body}
                    onChange={() => handleInputChange('targetLevel', body as TargetLevel)}
                    className="w-4 h-4 accent-[#c2410c] flex-shrink-0"
                  />
                  <span className="leading-snug">{body}</span>
                </label>
              ))}
            </div>
            {errors.targetLevel && (
              <p className="text-sm text-rose-700 font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> {errors.targetLevel}
              </p>
            )}

            <div className="pt-3 border-t border-[#e5ab75] grid grid-cols-1 sm:grid-cols-2 gap-4">
              {formData.targetLevel === 'विभागीय कार्यकारिणी' && (
                <div id="field-division" className="space-y-1.5">
                  <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                    संबंधित विभाग निवडा <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formData.division}
                    onChange={(e) => handleInputChange('division', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] text-sm sm:text-base bg-white focus:outline-none focus:border-[#c2410c] font-semibold text-[#29150b]"
                  >
                    {MAHARASHTRA_DIVISIONS.map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formData.targetLevel === 'जिल्हा कार्यकारिणी' && (
                <div id="field-targetDistrict" className="space-y-1.5">
                  <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                    संबंधित जिल्हा निवडा <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formData.targetDistrict || formData.district}
                    onChange={(e) => {
                      handleInputChange('targetDistrict', e.target.value);
                      handleInputChange('district', e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] text-sm sm:text-base bg-white focus:outline-none focus:border-[#c2410c] font-semibold text-[#29150b]"
                  >
                    {MAHARASHTRA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formData.targetLevel === 'इतर कक्ष कार्यकारिणी' && (
                <div id="field-targetWing" className="space-y-1.5 sm:col-span-2">
                  <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                    मराठा सेवा संघ प्रणित 34 कक्षांपैकी कक्ष निवडा <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={formData.targetWing}
                    onChange={(e) => handleInputChange('targetWing', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] text-sm sm:text-base bg-white font-bold text-[#29150b] focus:outline-none focus:border-[#c2410c]"
                  >
                    {MARATHA_SEVA_SANGH_WINGS.map((wing, idx) => (
                      <option key={wing} value={wing}>
                        {idx + 1}) {wing}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* 08. 10 Official Posts Multi-Select Checkboxes */}
              <div id="field-targetPost" className="space-y-2 sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                    08. इच्छुक पद निवडा (एकापेक्षा जास्त पदे निवडू शकता) <span className="text-rose-600">*</span>
                  </label>
                  {selectedPostsList.length > 0 && (
                    <span className="text-xs bg-[#fed7aa] text-[#5c1d05] px-2.5 py-0.5 rounded-full font-bold border border-[#df9c5c]">
                      निवडलेली पदे: {selectedPostsList.length}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#7c2d12] font-medium">
                  एकापेक्षा जास्त पदांसाठी अर्ज करायचा असल्यास खालील सर्व हवी असलेली पदे निवडा; फॉर्म फक्त एकदाच भरावा लागेल आणि प्रत्येक पदाचा स्वतंत्र अर्ज नोंदवला जाईल.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                  {OFFICIAL_POSTS.map((post, idx) => {
                    const checked = selectedPostsList.includes(post);
                    return (
                      <label
                        key={post}
                        className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs sm:text-sm cursor-pointer transition-all ${
                          checked
                            ? 'bhagwa-texture-medium text-[#431407] border-[#c2410c] ring-1 ring-[#ea580c] font-bold shadow-2xs'
                            : 'bg-white border-[#e7b587] text-[#29150b] hover:bg-[#fff7ed] font-semibold'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTargetPost(post)}
                          className="w-4 h-4 accent-[#c2410c] flex-shrink-0 rounded"
                        />
                        <span className="leading-snug">
                          {idx + 1}. {post}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {selectedPostsList.length > 0 && (
                  <p className="text-xs text-[#5c1d05] font-semibold bg-white/80 border border-[#edc69f] rounded-lg px-3 py-1.5">
                    निवडलेली पदे: <span className="font-bold">{selectedPostsList.join(', ')}</span>
                  </p>
                )}

                {errors.targetPost && (
                  <p className="text-sm text-rose-700 font-bold flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" /> {errors.targetPost}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* भाग 1: वैयक्तिक माहिती */}
          {/* ============================================================== */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b-2 border-[#edc69f]">
              <User className="w-5 h-5 text-[#c2410c]" />
              <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
                भाग 1: वैयक्तिक माहिती
              </h3>
            </div>

            <div id="field-fullName" className="space-y-1.5">
              <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                01. संपूर्ण नाव <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
                placeholder="पहिले नाव, वडिलांचे/पतीचे नाव, आडनाव"
                className={`w-full px-3.5 py-2.5 rounded-lg border text-sm sm:text-base font-semibold bg-white text-[#29150b] focus:outline-none focus:ring-2 focus:ring-orange-100 ${
                  errors.fullName
                    ? 'border-rose-500 bg-rose-50/30'
                    : 'border-[#e7b587] focus:border-[#c2410c]'
                }`}
              />
              {errors.fullName && (
                <p className="text-sm text-rose-700 font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" /> {errors.fullName}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div id="field-gender" className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  02. लिंग
                </label>
                <div className="flex gap-4 pt-2">
                  {(['पुरुष', 'स्त्री', 'इतर'] as Gender[]).map((g) => (
                    <label key={g} className="flex items-center gap-2 cursor-pointer text-sm sm:text-base font-semibold text-[#29150b]">
                      <input
                        type="radio"
                        name="gender"
                        value={g}
                        checked={formData.gender === g}
                        onChange={() => handleInputChange('gender', g)}
                        className="w-4 h-4 accent-[#c2410c]"
                      />
                      <span>{g}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div id="field-dob" className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  03. जन्म दिनांक
                </label>
                <input
                  type="date"
                  value={formData.dob}
                  onChange={handleDobChange}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-semibold focus:outline-none focus:border-[#c2410c]"
                />
                {errors.dob && (
                  <p className="text-sm text-rose-700 font-bold flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" /> {errors.dob}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  वय
                </label>
                <input
                  type="text"
                  readOnly
                  value={formData.age ? `${formData.age} वर्षे` : ''}
                  placeholder="जन्मतारीख निवडा"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#edc69f] bg-[#fff5e8] text-[#5c1d05] text-sm sm:text-base font-bold font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div id="field-mobile" className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  04. मोबाईल नं.
                </label>
                <input
                  type="tel"
                  maxLength={30}
                  value={formData.mobile}
                  onChange={(e) => handleInputChange('mobile', e.target.value)}
                  placeholder="मोबाईल नं."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-mono font-bold focus:outline-none focus:border-[#c2410c]"
                />
                {errors.mobile && (
                  <p className="text-sm text-rose-700 font-bold flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" /> {errors.mobile}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  पर्यायी मोबाईल नं.
                </label>
                <input
                  type="tel"
                  maxLength={30}
                  value={formData.alternateMobile || ''}
                  onChange={(e) => handleInputChange('alternateMobile', e.target.value)}
                  placeholder="पर्यायी संपर्क"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-mono font-semibold focus:outline-none focus:border-[#c2410c]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  05. ई-मेल
                </label>
                <input
                  type="text"
                  inputMode="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="your.email@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-semibold focus:outline-none focus:border-[#c2410c]"
                />
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* भाग 2: कायमचा पत्ता */}
          {/* ============================================================== */}
          <section className="space-y-4 bg-[#fff9f2] border border-[#f0cfa9] rounded-xl p-4 sm:p-5">
            <div className="flex items-center gap-2 pb-2 border-b-2 border-[#edc69f]">
              <MapPin className="w-5 h-5 text-[#c2410c]" />
              <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
                भाग 2: कायमचा पत्ता
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  घर नं.
                </label>
                <input
                  type="text"
                  value={formData.houseNo}
                  onChange={(e) => handleInputChange('houseNo', e.target.value)}
                  placeholder="घर क्रमांक / निवास"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-semibold focus:outline-none focus:border-[#c2410c]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  गल्ली / नगर / कॉलनी
                </label>
                <input
                  type="text"
                  value={formData.street}
                  onChange={(e) => handleInputChange('street', e.target.value)}
                  placeholder="रस्ता / गल्ली"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-semibold focus:outline-none focus:border-[#c2410c]"
                />
              </div>

              <div id="field-village" className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  गाव / शहर
                </label>
                <input
                  type="text"
                  value={formData.village}
                  onChange={(e) => handleInputChange('village', e.target.value)}
                  placeholder="गाव किंवा शहराचे नाव"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-semibold focus:outline-none focus:border-[#c2410c]"
                />
                {errors.village && (
                  <p className="text-sm text-rose-700 font-bold flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" /> {errors.village}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  पोस्ट
                </label>
                <input
                  type="text"
                  value={formData.post}
                  onChange={(e) => handleInputChange('post', e.target.value)}
                  placeholder="पोस्ट ऑफिस"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-semibold focus:outline-none focus:border-[#c2410c]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  तालुका
                </label>
                <input
                  type="text"
                  value={formData.taluka}
                  onChange={(e) => handleInputChange('taluka', e.target.value)}
                  placeholder="तालुका"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-semibold focus:outline-none focus:border-[#c2410c]"
                />
              </div>

              <div id="field-district" className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  जिल्हा
                </label>
                <select
                  value={formData.district}
                  onChange={(e) => handleInputChange('district', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] text-sm sm:text-base bg-white text-[#29150b] focus:outline-none focus:border-[#c2410c] font-semibold"
                >
                  {MAHARASHTRA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  पिन कोड
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={formData.pincode}
                  onChange={(e) => handleInputChange('pincode', e.target.value)}
                  placeholder="उदा. 411030"
                  className="w-full sm:w-56 px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-mono font-bold focus:outline-none focus:border-[#c2410c]"
                />
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* भाग 3: व्यवसाय माहिती */}
          {/* ============================================================== */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b-2 border-[#edc69f]">
              <Briefcase className="w-5 h-5 text-[#c2410c]" />
              <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
                भाग 3: व्यवसाय माहिती
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  व्यवसाय प्रकार
                </label>
                <select
                  value={formData.occupationType}
                  onChange={(e) => handleInputChange('occupationType', e.target.value as OccupationType)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] text-sm sm:text-base bg-white text-[#29150b] focus:outline-none focus:border-[#c2410c] font-semibold"
                >
                  {OCCUPATION_TYPES.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  सेवेतील पदनाम / व्यवसायाचे नाव
                </label>
                <input
                  type="text"
                  value={formData.designationOrBusiness}
                  onChange={(e) => handleInputChange('designationOrBusiness', e.target.value)}
                  placeholder="पदनाम किंवा व्यवसायाचे स्वरूप"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-semibold focus:outline-none focus:border-[#c2410c]"
                />
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* भाग 4: सभासदत्व व राजकीय सक्रियता */}
          {/* ============================================================== */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b-2 border-[#edc69f]">
              <ShieldCheck className="w-5 h-5 text-[#c2410c]" />
              <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
                भाग 4: सभासदत्व व राजकीय सक्रियता
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 09. आजीवन सभासद */}
              <div className="bhagwa-texture-soft border border-[#e9bd92] rounded-xl p-4 space-y-3">
                <label className="block text-sm sm:text-base font-bold text-[#431407]">
                  09. मराठा सेवा संघाचे आजीवन सभासद आहात का ?
                </label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 cursor-pointer text-sm sm:text-base font-bold text-[#29150b]">
                    <input
                      type="radio"
                      name="isLifeMember"
                      checked={formData.isLifeMember === true}
                      onChange={() => handleInputChange('isLifeMember', true)}
                      className="w-4 h-4 accent-[#c2410c]"
                    />
                    <span>होय</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-sm sm:text-base font-bold text-[#29150b]">
                    <input
                      type="radio"
                      name="isLifeMember"
                      checked={formData.isLifeMember === false}
                      onChange={() => handleInputChange('isLifeMember', false)}
                      className="w-4 h-4 accent-[#c2410c]"
                    />
                    <span>नाही</span>
                  </label>
                </div>

                {formData.isLifeMember && (
                  <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#e5ab75]">
                    <div>
                      <label className="text-xs sm:text-sm font-bold text-[#431407] block mb-1">केव्हापासून:</label>
                      <input
                        type="text"
                        value={formData.lifeMemberSince || ''}
                        onChange={(e) => handleInputChange('lifeMemberSince', e.target.value)}
                        placeholder="उदा. 2018"
                        className="w-full px-3 py-2 text-sm border border-[#e7b587] rounded-lg font-semibold focus:outline-none focus:border-[#c2410c] bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs sm:text-sm font-bold text-[#431407] block mb-1">सभासद क्रमांक:</label>
                      <input
                        type="text"
                        value={formData.lifeMemberNo || ''}
                        onChange={(e) => handleInputChange('lifeMemberNo', e.target.value)}
                        placeholder="LM-1234"
                        className="w-full px-3 py-2 text-sm border border-[#e7b587] rounded-lg font-mono font-bold focus:outline-none focus:border-[#c2410c] bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 10. राजकीय पक्षात सक्रियता */}
              <div className="bhagwa-texture-soft border border-[#e9bd92] rounded-xl p-4 space-y-3">
                <label className="block text-sm sm:text-base font-bold text-[#431407]">
                  10. आपण किंवा कुटुंबातील सदस्य राजकीय पक्षात सक्रिय आहेत काय ?
                </label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 cursor-pointer text-sm sm:text-base font-bold text-[#29150b]">
                    <input
                      type="radio"
                      name="isPoliticalActive"
                      checked={formData.isPoliticalActive === true}
                      onChange={() => handleInputChange('isPoliticalActive', true)}
                      className="w-4 h-4 accent-[#c2410c]"
                    />
                    <span>होय</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-sm sm:text-base font-bold text-[#29150b]">
                    <input
                      type="radio"
                      name="isPoliticalActive"
                      checked={formData.isPoliticalActive === false}
                      onChange={() => handleInputChange('isPoliticalActive', false)}
                      className="w-4 h-4 accent-[#c2410c]"
                    />
                    <span>नाही</span>
                  </label>
                </div>

                {formData.isPoliticalActive && (
                  <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#e5ab75]">
                    <div>
                      <label className="text-xs sm:text-sm font-bold text-[#431407] block mb-1">पक्ष:</label>
                      <input
                        type="text"
                        value={formData.politicalParty || ''}
                        onChange={(e) => handleInputChange('politicalParty', e.target.value)}
                        placeholder="पक्षाचे नाव"
                        className="w-full px-3 py-2 text-sm border border-[#e7b587] rounded-lg font-semibold focus:outline-none focus:border-[#c2410c] bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs sm:text-sm font-bold text-[#431407] block mb-1">पदनाम:</label>
                      <input
                        type="text"
                        value={formData.politicalDesignation || ''}
                        onChange={(e) => handleInputChange('politicalDesignation', e.target.value)}
                        placeholder="पद"
                        className="w-full px-3 py-2 text-sm border border-[#e7b587] rounded-lg font-semibold focus:outline-none focus:border-[#c2410c] bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* भाग 5: 11. संघटन संचलन निधी नियोजन */}
          {/* ============================================================== */}
          <section className="bg-[#fff7ec] border border-[#e9bd92] rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-[#e5ab75]">
              <CreditCard className="w-5 h-5 text-[#c2410c]" />
              <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
                11. संघटन संचलन निधी नियोजन
              </h3>
            </div>

            <div className="space-y-4">
              {/* आर्थिक योगदान रक्कम व कालावधी पर्याय */}
              <div className="space-y-3">
                <label className="block text-sm sm:text-base font-bold text-[#29150b] leading-snug">
                  संघटन संचलनासाठी आर्थिक योगदान रक्कम व कालावधी निवडा:
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                  {CONTRIBUTION_OPTIONS.map((opt) => {
                    const isSelected =
                      !isOtherAmountOpen &&
                      formData.monthlyContribution === opt.amount &&
                      formData.customContribution === undefined;
                    return (
                      <button
                        key={opt.amount}
                        type="button"
                        onClick={() => {
                          setIsOtherAmountOpen(false);
                          setFormData((prev) => ({
                            ...prev,
                            monthlyContribution: isSelected ? null : opt.amount,
                            customContribution: undefined,
                          }));
                        }}
                        className={`px-3 py-2.5 rounded-lg border text-sm font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bhagwa-texture-deep text-white border-[#9a3412] shadow-xs'
                            : 'bg-white text-[#431407] border-[#e7b587] hover:border-[#c2410c] hover:bg-[#fffaf2]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      const nextOpen = !isOtherAmountOpen;
                      setIsOtherAmountOpen(nextOpen);
                      if (nextOpen) {
                        setFormData((prev) => ({
                          ...prev,
                          monthlyContribution:
                            typeof prev.customContribution === 'number' && !Number.isNaN(prev.customContribution)
                              ? prev.customContribution
                              : null,
                        }));
                      } else {
                        setFormData((prev) => ({
                          ...prev,
                          customContribution: undefined,
                          monthlyContribution: null,
                        }));
                      }
                    }}
                    className={`px-3 py-2.5 rounded-lg border text-sm font-bold transition-all cursor-pointer ${
                      isOtherAmountOpen
                        ? 'bhagwa-texture-deep text-white border-[#9a3412] shadow-xs'
                        : 'bg-white text-[#431407] border-[#e7b587] hover:border-[#c2410c] hover:bg-[#fffaf2]'
                    }`}
                  >
                    इतर
                  </button>
                </div>

                {isOtherAmountOpen && (
                  <div className="pt-1 max-w-xs">
                    <label
                      htmlFor="field-customContribution"
                      className="block text-xs sm:text-sm font-bold text-[#431407] mb-1"
                    >
                      इतर रक्कम भरा (₹):
                    </label>
                    <input
                      id="field-customContribution"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={formData.customContribution ?? (formData.monthlyContribution ?? '')}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const num = raw === '' ? undefined : Math.max(0, Number(raw));
                        setFormData((prev) => ({
                          ...prev,
                          customContribution: num,
                          monthlyContribution: typeof num === 'number' && !Number.isNaN(num) ? num : null,
                        }));
                      }}
                      placeholder="रक्कम टाका (उदा. 2500)"
                      aria-label="इतर आर्थिक योगदान रक्कम"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm font-bold focus:outline-none focus:border-[#c2410c]"
                    />
                  </div>
                )}

                {/* योगदान कालावधी: मासिक / त्रैमासिक / सहामाही / वार्षिक */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <span className="text-xs sm:text-sm font-bold text-[#431407]">योगदान कालावधी:</span>
                  {(['मासिक', 'त्रैमासिक', 'सहामाही', 'वार्षिक'] as const).map((freq) => {
                    const active = formData.paymentFrequency === freq;
                    return (
                      <button
                        key={freq}
                        type="button"
                        onClick={() =>
                          handleInputChange('paymentFrequency', active ? undefined : freq)
                        }
                        className={`px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                          active
                            ? 'bhagwa-texture-deep text-white border-[#9a3412] shadow-xs'
                            : 'bg-white text-[#431407] border-[#e7b587] hover:border-[#c2410c] hover:bg-[#fffaf2]'
                        }`}
                      >
                        {freq}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* निधी नियोजन टेक्स्ट बॉक्स */}
              <div className="space-y-2 pt-3 border-t border-[#e5ab75]">
                <label
                  htmlFor="field-fundingPlan"
                  className="block text-sm sm:text-base font-bold text-[#29150b] leading-snug"
                >
                  आपली जिल्हा / विभागीय / राज्य कार्यकारिणीवर निवड झाल्यानंतर संघटन संचलनासाठी आवश्यक निधी उभा करण्यासाठी आपले नियोजन:
                </label>
                <textarea
                  id="field-fundingPlan"
                  rows={3}
                  maxLength={2000}
                  value={formData.fundingPlan || ''}
                  onChange={(e) => handleInputChange('fundingPlan', e.target.value)}
                  placeholder="संघटन संचलनासाठी आवश्यक निधी उभा करण्याबाबत आपले नियोजन येथे लिहा..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-medium focus:outline-none focus:border-[#c2410c] resize-y"
                />
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* भाग 6: कौटुंबिक माहिती तक्ता */}
          {/* ============================================================== */}
          <section className="space-y-4">
            <FamilyTable
              members={formData.familyMembers}
              onChange={(members) => handleInputChange('familyMembers', members)}
            />
          </section>

          {/* ============================================================== */}
          {/* भाग 7: संघटनात्मक कार्य व कृती आराखडा (4 प्रश्न) */}
          {/* ============================================================== */}
          <section className="space-y-4 bhagwa-texture-soft border border-[#e9bd92] rounded-xl p-4 sm:p-5">
            <div className="flex items-center gap-2 pb-2 border-b-2 border-[#edc69f]">
              <ClipboardList className="w-5 h-5 text-[#c2410c] flex-shrink-0" />
              <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
                भाग 4 अंतर्गत संघटनात्मक कार्य व कृती आराखडा
              </h3>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="field-previousPosts"
                  className="block text-sm sm:text-base font-bold text-[#29150b]"
                >
                  1. मराठा सेवा संघात यापूर्वी भूषवलेली पदे
                </label>
                <textarea
                  id="field-previousPosts"
                  rows={2}
                  maxLength={2000}
                  value={formData.previousPosts || ''}
                  onChange={(e) => handleInputChange('previousPosts', e.target.value)}
                  placeholder="यापूर्वी भूषवलेल्या पदांचा तपशील (पदाचे नाव, स्तर व कार्यकाळ) लिहा..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-medium focus:outline-none focus:border-[#c2410c] resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="field-currentWorkInitiatives"
                  className="block text-sm sm:text-base font-bold text-[#29150b] leading-snug"
                >
                  2. सध्याच्या पदावर काम करताना संघटना बांधणी, संघटना विस्तार आणि मराठा सेवा संघाचे परिवर्तनवादी विचार रूजविण्यासाठी केलेले प्रयत्न आणि राबविलेले उपक्रम. (जयंती, पुण्यतिथी, गुणवंतांचे सत्कार इत्यादी नेहमीचे कार्यक्रम वगळता)
                </label>
                <textarea
                  id="field-currentWorkInitiatives"
                  rows={3}
                  maxLength={2000}
                  value={formData.currentWorkInitiatives || ''}
                  onChange={(e) => handleInputChange('currentWorkInitiatives', e.target.value)}
                  placeholder="संघटना बांधणी, विस्तार व परिवर्तनवादी विचारांच्या प्रसारासाठी राबवलेले विशेष उपक्रम लिहा..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-medium focus:outline-none focus:border-[#c2410c] resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="field-futureActionPlan"
                  className="block text-sm sm:text-base font-bold text-[#29150b] leading-snug"
                >
                  3. नवीन पद स्वीकारल्यानंतर संघटना बांधणी, संघटना विस्तार आणि मराठा सेवा संघाचे परिवर्तनवादी विचार रूजविण्यासाठी करणार असलेल्या प्रयत्न आणि राबविणार असलेले उपक्रम याबाबतचा कालबद्ध कृती आराखडा.
                </label>
                <textarea
                  id="field-futureActionPlan"
                  rows={3}
                  maxLength={2000}
                  value={formData.futureActionPlan || ''}
                  onChange={(e) => handleInputChange('futureActionPlan', e.target.value)}
                  placeholder="आगामी काळातील संघटना विस्तार व परिवर्तनवादी उपक्रमांचा कालबद्ध कृती आराखडा लिहा..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-medium focus:outline-none focus:border-[#c2410c] resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="field-fundraisingPlan"
                  className="block text-sm sm:text-base font-bold text-[#29150b]"
                >
                  4. संघटनेच्या कामासाठी निधी उभारण्याचा कृती कार्यक्रम.
                </label>
                <textarea
                  id="field-fundraisingPlan"
                  rows={2}
                  maxLength={2000}
                  value={formData.fundraisingPlan || ''}
                  onChange={(e) => handleInputChange('fundraisingPlan', e.target.value)}
                  placeholder="संघटनेच्या कार्यासाठी निधी संकलनाचा कृती कार्यक्रम लिहा..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-medium focus:outline-none focus:border-[#c2410c] resize-y"
                />
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* 12. आदर्श आचारसंहिता, ठिकाण/दिनांक व हमीपत्र */}
          {/* ============================================================== */}
          <section id="field-agreedToTerms" className="bhagwa-texture-soft border border-[#e9bd92] rounded-xl p-4 sm:p-5 space-y-4">
            <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
              12. मराठा सेवा संघ आदर्श आचारसंहिता व हमीपत्र
            </h3>

            {/* भाग 1 : आदर्श आचारसंहिता */}
            <div className="bg-white p-4 sm:p-5 rounded-lg border border-[#e7b587] text-[#29150b] text-sm leading-relaxed space-y-2.5">
              <div className="pb-2 border-b border-[#edc69f]">
                <h4 className="text-sm sm:text-base font-extrabold text-[#7c2d12]">
                  भाग 1 : आदर्श आचारसंहिता
                </h4>
              </div>
              {CODE_OF_CONDUCT_PART_1.map((item) => (
                <div key={item.num} className="space-y-1">
                  <p>
                    <strong>
                      {item.num}. {item.title}:
                    </strong>{' '}
                    {item.body}
                  </p>
                  {'subItems' in item && item.subItems && (
                    <div className="pl-4 space-y-0.5 font-semibold text-[#5c1d05]">
                      {item.subItems.map((sub, i) => (
                        <p key={i}>{sub}</p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* भाग 2 : हमीपत्र */}
            <div className="bg-white p-4 sm:p-5 rounded-lg border border-[#e7b587] text-[#29150b] text-sm leading-relaxed space-y-2.5">
              <div className="pb-2 border-b border-[#edc69f]">
                <h4 className="text-sm sm:text-base font-extrabold text-[#7c2d12]">
                  भाग 2 : हमीपत्र
                </h4>
              </div>

              <p className="font-semibold text-[#29150b] indent-6">
                {PLEDGE_PART_2_INTRO}
              </p>

              {PLEDGE_PART_2_CLAUSES.map((clause) => (
                <p key={clause.num}>
                  <strong>
                    {clause.num}. {clause.title}:
                  </strong>{' '}
                  {clause.body}
                </p>
              ))}

              <p className="font-bold text-[#5c1d05] pt-1">
                {PLEDGE_PART_2_CLOSING}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <label className="block text-sm font-bold text-[#29150b]">
                  ठिकाण
                </label>
                <input
                  type="text"
                  value={formData.submissionPlace}
                  onChange={(e) => handleInputChange('submissionPlace', e.target.value)}
                  placeholder="उदा. पुणे / गाव"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-semibold focus:outline-none focus:border-[#c2410c]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-bold text-[#29150b]">
                  दिनांक
                </label>
                <input
                  type="text"
                  value={formData.submissionDate}
                  onChange={(e) => handleInputChange('submissionDate', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#e7b587] bg-white text-[#29150b] text-sm sm:text-base font-mono font-bold focus:outline-none focus:border-[#c2410c]"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={formData.agreedToTerms}
                onChange={(e) => handleInputChange('agreedToTerms', e.target.checked)}
                className="w-5 h-5 accent-[#c2410c] rounded mt-0.5 flex-shrink-0"
              />
              <span className="text-sm sm:text-base font-bold text-[#29150b]">
                मी वरील सर्व नियम, अटी व आचारसंहिता वाचली असून मला ती मान्य आहे आणि मी माझी माहिती सत्य व अचूक भरली आहे. <span className="text-rose-600">*</span>
              </span>
            </label>
            {errors.agreedToTerms && (
              <p className="text-sm text-rose-700 font-bold flex items-center gap-1">
                <AlertCircle className="w-4 h-4" /> {errors.agreedToTerms}
              </p>
            )}
          </section>

          {/* ============================================================== */}
          {/* फोटो व स्वाक्षरी (आदर्श आचारसंहिता व हमीपत्राच्या खाली) */}
          {/* ============================================================== */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b-2 border-[#edc69f]">
              <FileText className="w-5 h-5 text-[#c2410c]" />
              <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
                फोटो व स्वाक्षरी
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <PhotoUpload
                photoUrl={formData.photoUrl}
                onChange={(url) => handleInputChange('photoUrl', url)}
              />

              <SignaturePad
                signatureUrl={formData.signatureUrl}
                onChange={(url) => handleInputChange('signatureUrl', url)}
              />
            </div>
          </section>

          {/* सबमिट बटन */}
          {submitError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="pt-4 border-t border-[#edc69f] flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-sm text-[#5c1d05] font-semibold">
              * चिन्हांकित माहिती भरणे अनिवार्य आहे.
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bhagwa-texture-deep hover:brightness-95 text-white rounded-xl text-base sm:text-lg font-bold shadow-md transition-all cursor-pointer disabled:opacity-50 border border-[#9a3412]"
            >
              <Send className="w-5 h-5" />
              <span>{isSubmitting ? 'माहिती सबमिट होत आहे...' : 'अधिकृत अर्ज सबमिट करा'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
