import React, { useState, useEffect } from 'react';
import {
  ApplicationFormData,
  Gender,
  OccupationType,
  TargetLevel,
  PaymentFrequency,
} from '../types/index';
import {
  EXECUTIVE_BODIES,
  OFFICIAL_POSTS,
  CONTRIBUTION_OPTIONS,
  MARATHA_SEVA_SANGH_WINGS,
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_DIVISIONS,
  OCCUPATION_TYPES,
} from '../utils/constants';
import { calculateAge, validateApplication } from '../utils/logic';
import { submitApplicationToFirestore } from '../utils/firestoreService';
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
  onSubmitSuccess: (application: ApplicationFormData) => void;
}

const STORAGE_KEY = 'mss_application_draft_2026';

const initialFormData: ApplicationFormData = {
  targetLevel: 'राज्य कार्यकारिणी',
  division: 'पुणे / पश्चिम महाराष्ट्र विभाग',
  targetDistrict: 'पुणे',
  targetWing: 'जिजाऊ ब्रिगेड',
  targetPost: 'अध्यक्ष',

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
  paymentFrequency: 'सहामाही',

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

export const ApplicationForm: React.FC<ApplicationFormProps> = ({ onSubmitSuccess }) => {
  const [formData, setFormData] = useState<ApplicationFormData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...initialFormData, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.error('Error reading draft:', e);
    }
    return initialFormData;
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCustomContribution, setIsCustomContribution] = useState(false);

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
      const savedApplication = await submitApplicationToFirestore(formData);
      localStorage.removeItem(STORAGE_KEY);
      onSubmitSuccess(savedApplication);
    } catch (err) {
      console.error('Firestore submission failed:', err);
      setSubmitError(
        'अर्ज जमा करताना तांत्रिक अडचण आली आहे. कृपया इंटरनेट तपासून पुन्हा प्रयत्न करा.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 font-noto">
      <form onSubmit={handleSubmit} className="bg-[#fffdf9] rounded-xl shadow-sm border border-[#e9bd92] overflow-hidden text-sm sm:text-base">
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

              {/* 08. 10 Official Posts Dropdown */}
              <div id="field-targetPost" className="space-y-1.5 sm:col-span-2">
                <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                  08. इच्छुक पद निवडा <span className="text-rose-600">*</span>
                </label>
                <select
                  value={formData.targetPost}
                  onChange={(e) => handleInputChange('targetPost', e.target.value)}
                  className="w-full sm:w-[28rem] px-3.5 py-2.5 rounded-lg border border-[#df9c5c] text-sm sm:text-base bg-white font-bold text-[#5c1d05] focus:outline-none focus:border-[#c2410c]"
                >
                  {OFFICIAL_POSTS.map((post, idx) => (
                    <option key={post} value={post}>
                      {idx + 1}. {post}
                    </option>
                  ))}
                </select>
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
                  02. लिंग <span className="text-rose-600">*</span>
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
                  03. जन्म दिनांक <span className="text-rose-600">*</span>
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
                  04. मोबाईल नं. <span className="text-rose-600">*</span>
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={formData.mobile}
                  onChange={(e) => handleInputChange('mobile', e.target.value)}
                  placeholder="10 अंकी मोबाईल नं."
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
                  maxLength={10}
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
                  type="email"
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
                  गाव / शहर <span className="text-rose-600">*</span>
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
                  जिल्हा <span className="text-rose-600">*</span>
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
                  maxLength={6}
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
                  व्यवसाय प्रकार <span className="text-rose-600">*</span>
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
          {/* भाग 5: 11. मासिक योगदान */}
          {/* ============================================================== */}
          <section className="bg-[#fff7ec] border border-[#e9bd92] rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 pb-2.5 border-b border-[#e5ab75]">
              <CreditCard className="w-5 h-5 text-[#c2410c]" />
              <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
                11. संघटन संचलन निधी नियोजन व आर्थिक योगदान
              </h3>
            </div>

            <div className="space-y-3">
              <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                आपली जिल्हा / विभागीय / राज्य कार्यकारिणीवर निवड झाल्यानंतर संघटन संचलनासाठी आवश्यक निधी उभा करण्यासाठी आपले नियोजन:
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {CONTRIBUTION_OPTIONS.map((opt) => (
                  <label
                    key={opt.amount}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm sm:text-base cursor-pointer transition-all ${
                      formData.monthlyContribution === opt.amount && !isCustomContribution
                        ? 'bhagwa-texture-medium text-[#431407] border-[#c2410c] ring-1 ring-[#ea580c] font-bold shadow-2xs'
                        : 'bg-white text-[#29150b] border-[#e7b587] hover:bg-[#fff7ed] font-semibold'
                    }`}
                  >
                    <input
                      type="radio"
                      name="monthlyContribution"
                      checked={formData.monthlyContribution === opt.amount && !isCustomContribution}
                      onChange={() => {
                        setIsCustomContribution(false);
                        handleInputChange('monthlyContribution', opt.amount);
                      }}
                      className="w-4 h-4 accent-[#c2410c] flex-shrink-0"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}

                <label
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm sm:text-base cursor-pointer transition-all ${
                    isCustomContribution
                      ? 'bhagwa-texture-medium text-[#431407] border-[#c2410c] ring-1 ring-[#ea580c] font-bold shadow-2xs'
                      : 'bg-white text-[#29150b] border-[#e7b587] hover:bg-[#fff7ed] font-semibold'
                  }`}
                >
                  <input
                    type="radio"
                    name="monthlyContribution"
                    checked={isCustomContribution}
                    onChange={() => {
                      setIsCustomContribution(true);
                      handleInputChange('monthlyContribution', 6000);
                    }}
                    className="w-4 h-4 accent-[#c2410c] flex-shrink-0"
                  />
                  <span>इतर रक्कम</span>
                </label>

                <label
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm sm:text-base cursor-pointer transition-all col-span-2 sm:col-span-2 ${
                    formData.monthlyContribution === null
                      ? 'bhagwa-texture-medium text-[#431407] border-[#c2410c] ring-1 ring-[#ea580c] font-bold shadow-2xs'
                      : 'bg-white text-[#431407] border-[#e7b587] hover:bg-[#fff7ed] font-semibold'
                  }`}
                >
                  <input
                    type="radio"
                    name="monthlyContribution"
                    checked={formData.monthlyContribution === null}
                    onChange={() => {
                      setIsCustomContribution(false);
                      handleInputChange('monthlyContribution', null);
                    }}
                    className="w-4 h-4 accent-[#c2410c] flex-shrink-0"
                  />
                  <span>ऐच्छिक / नंतर ठरवीन</span>
                </label>
              </div>

              {isCustomContribution && (
                <div className="pt-1.5 flex items-center gap-3">
                  <span className="text-sm font-bold text-[#29150b]">ऐच्छिक रक्कम रु.:</span>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    value={formData.monthlyContribution || ''}
                    onChange={(e) => handleInputChange('monthlyContribution', Number(e.target.value) || null)}
                    placeholder="उदा. 7000"
                    className="w-44 px-3.5 py-2 rounded-lg border border-[#df9c5c] bg-white text-sm sm:text-base font-bold font-mono focus:outline-none focus:border-[#c2410c]"
                  />
                </div>
              )}
            </div>

            {/* 12. योगदान जमा करण्याची पद्धत */}
            <div className="space-y-2.5 pt-3 border-t border-[#e5ab75]">
              <label className="block text-sm sm:text-base font-bold text-[#29150b]">
                12. आर्थिक योगदान जमा करण्याची पद्धती:
              </label>

              <div className="flex flex-wrap gap-3">
                {(['सहामाही', 'वार्षिक'] as PaymentFrequency[]).map((freq) => (
                  <label
                    key={freq}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm sm:text-base cursor-pointer font-bold transition-all ${
                      formData.paymentFrequency === freq
                        ? 'bhagwa-texture-medium text-[#431407] border-[#c2410c] ring-1 ring-[#ea580c]'
                        : 'bg-white text-[#29150b] border-[#e7b587] hover:bg-[#fff7ed]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentFrequency"
                      checked={formData.paymentFrequency === freq}
                      onChange={() => handleInputChange('paymentFrequency', freq)}
                      className="w-4 h-4 accent-[#c2410c]"
                    />
                    <span>{freq}</span>
                  </label>
                ))}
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
          {/* 13. आदर्श आचारसंहिता, ठिकाण/दिनांक व हमीपत्र */}
          {/* ============================================================== */}
          <section id="field-agreedToTerms" className="bhagwa-texture-soft border border-[#e9bd92] rounded-xl p-4 sm:p-5 space-y-3.5">
            <h3 className="text-base sm:text-lg font-bold text-[#5c1d05] font-noto">
              13. आदर्श आचारसंहिता व हमीपत्र
            </h3>
            <div className="bg-white p-4 rounded-lg border border-[#e7b587] text-[#29150b] text-sm leading-relaxed space-y-2">
              <p className="font-bold text-[#5c1d05]">
                या प्रतिज्ञापत्राद्वारे सत्य व गांभीर्यपूर्वक प्रतिज्ञा करतो/करते की:
              </p>
              <p>
                <strong>1. विचारधारेवर पूर्ण निष्ठा:</strong> माझा मराठा सेवा संघाच्या मूलभूत विचारधारेवर, संविधानावर आणि ध्येयधोरणांवर पूर्ण विश्वास आणि अढळ निष्ठा आहे. राष्ट्रमाता जिजाऊ, छत्रपती शिवाजी महाराज, छत्रपती संभाजी महाराज, महात्मा जोतीराव फुले, राजर्षी छत्रपती शाहू महाराज, डॉ. बाबासाहेब आंबेडकर आणि इतर सर्व बहुजन महापुरुषांच्या पुरोगामी व विज्ञाननिष्ठ विचारांचा वारसा पुढे नेण्यासाठी मी कटिबद्ध राहीन.
              </p>
              <p>
                <strong>2. आदर्श आचारसंहितेचे पालन:</strong> संघटनेने ठरवून दिलेल्या मराठा सेवा संघाच्या आदर्श आचारसंहितेचे पालन करणे माझ्यावर पूर्णपणे बंधनकारक राहील. संघटनेची प्रतिमा मलिन होईल असे कोणतेही वर्तन माझ्याकडून घडणार नाही.
              </p>
              <p>
                <strong>3. पदाचा कालावधी:</strong> राज्य किंवा संबंधित कार्यकारिणीतील माझ्या पदाचा कालावधी 3 वर्षांचा राहील, ही अट मला पूर्णपणे मान्य आहे.
              </p>
              <p>
                <strong>4. शिस्तभंगाची कारवाई व पदमुक्तीचे अधिकार:</strong> आदर्श आचारसंहितेचे अथवा संघटनेच्या नियमांचे पालन न केल्यास, मला पदावरून पदमुक्त करण्याचे सर्व अधिकार वरिष्ठ कार्यकारिणीला व केंद्रीय कार्यालयाला असतील, यास माझी पूर्ण संमती असून त्यावर माझा कोणताही आक्षेप राहणार नाही.
              </p>
              <p>
                <strong>5. निःस्वार्थ संघटन कार्य:</strong> कोणत्याही वैयक्तिक स्वार्थाशिवाय, समाजप्रबोधन आणि संघटना बळकटीकरणासाठी मी प्रामाणिकपणे कार्य करेन.
              </p>
              <p className="font-bold text-[#5c1d05] pt-1">
                वरील सर्व अटी, नियम व मजकूर मला पूर्णपणे मान्य असून, मी स्वखुशीने व कोणत्याही दबावाशिवाय हे प्रतिज्ञापत्र लिहून देत आहे.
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
