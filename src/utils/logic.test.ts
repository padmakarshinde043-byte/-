import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAge,
  generateApplicationId,
  validateApplication,
  escapeCsvField,
  generateCsvContent,
  buildWhatsAppShareUrl,
  summarizeApplications,
} from './logic';
import { ApplicationFormData } from '../types/index';

test('calculateAge calculates correct age from ISO date string', () => {
  const refDate = new Date('2026-11-16');
  assert.equal(calculateAge('1990-05-15', refDate), 36);
  assert.equal(calculateAge('2000-11-20', refDate), 25);
  assert.equal(calculateAge('2000-11-10', refDate), 26);
});

test('generateApplicationId creates formatted MSS IDs', () => {
  assert.equal(generateApplicationId(1), 'MSS-2026-0001');
  assert.equal(generateApplicationId(42), 'MSS-2026-0042');
});

test('validateApplication requires only name, post selection, and agreedToTerms', () => {
  const emptyResult = validateApplication({});
  assert.equal(emptyResult.isValid, false);
  assert.ok(emptyResult.errors.fullName);
  assert.ok(emptyResult.errors.targetPost);
  assert.ok(emptyResult.errors.agreedToTerms);
});

test('validateApplication passes when monthlyContribution is omitted (non-compulsory)', () => {
  const validDataWithoutContribution: Partial<ApplicationFormData> = {
    targetLevel: 'राज्य कार्यकारिणी',
    targetWing: 'मराठा सेवा संघ (मुख्य कक्ष)',
    targetPost: 'अध्यक्ष',
    fullName: 'रणजीत गायकवाड',
    gender: 'पुरुष',
    dob: '1988-06-12',
    mobile: '9876543210',
    village: 'पुणे',
    district: 'पुणे',
    occupationType: 'व्यवसाय',
    agreedToTerms: true,
    // Note: monthlyContribution is completely omitted here
  };
  const result = validateApplication(validDataWithoutContribution);
  assert.equal(result.isValid, true);
  assert.equal(result.errors.monthlyContribution, undefined);
});

test('validateApplication accepts flexible mobile formats, 1-char names, and partial optional fields', () => {
  const flexibleData: Partial<ApplicationFormData> = {
    targetLevel: 'विभागीय कार्यकारिणी',
    targetPost: 'उपाध्यक्ष',
    fullName: 'अ',
    mobile: '+91 ९८७६५',
    email: 'not-an-email',
    dob: '',
    village: '',
    agreedToTerms: true,
  };
  const result = validateApplication(flexibleData);
  assert.equal(result.isValid, true);
});

test('validateApplication supports multi-post selection and requires at least one post', () => {
  const multiPostValid: Partial<ApplicationFormData> = {
    targetLevel: 'राज्य कार्यकारिणी',
    targetWing: 'जिजाऊ ब्रिगेड',
    targetPost: 'अध्यक्ष',
    targetPosts: ['अध्यक्ष', 'उपाध्यक्ष'],
    fullName: 'राजेश पाटील',
    mobile: '९८७६५४३२१०',
    agreedToTerms: true,
  };
  assert.equal(validateApplication(multiPostValid).isValid, true);

  const noPosts = { ...multiPostValid, targetPost: '', targetPosts: [] };
  const postResult = validateApplication(noPosts);
  assert.equal(postResult.isValid, false);
  assert.ok(postResult.errors.targetPost);
});

test('generateCsvContent prefixes UTF-8 BOM and outputs rows', () => {
  const sampleApps: ApplicationFormData[] = [
    {
      id: 'MSS-2026-0001',
      createdAt: '2026-11-16T10:00:00.000Z',
      fullName: 'सुहास देशमुख',
      gender: 'पुरुष',
      dob: '1985-04-10',
      age: 41,
      mobile: '9822001122',
      email: 'suhas@example.com',
      houseNo: '12',
      street: 'टिळक रोड',
      village: 'पुणे',
      post: 'पुणे',
      taluka: 'हवेली',
      district: 'पुणे',
      pincode: '411030',
      occupationType: 'व्यवसाय',
      designationOrBusiness: 'उद्योग',
      targetLevel: 'राज्य कार्यकारिणी',
      targetWing: 'मराठा सेवा संघ (मुख्य कक्ष)',
      targetPost: 'अध्यक्ष',
      isLifeMember: true,
      isPoliticalActive: false,
      fundingPlan: 'सभासद नोंदणी व देणगीदार संपर्क मोहीम',
      monthlyContribution: 1000,
      paymentFrequency: 'वार्षिक',
      familyMembers: [],
      photoUrl: '',
      signatureUrl: '',
      agreedToTerms: true,
      submissionDate: '16/11/2026',
      submissionPlace: 'पुणे',
      status: 'मंजूर',
      previousPosts: 'जिल्हा सचिव',
      currentWorkInitiatives: 'सदस्यता मोहीम व विचारप्रसार उपक्रम',
      futureActionPlan: '6 महिन्यांत सर्व तालुका कार्यकारिणी पूर्ण करणे',
      fundraisingPlan: 'वार्षिक आजीवन सभासद निधी मोहीम',
    },
  ];

  const csv = generateCsvContent(sampleApps);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.ok(csv.includes('सुहास देशमुख'));
  assert.ok(csv.includes('राज्य कार्यकारिणी'));
  assert.ok(csv.includes('अध्यक्ष'));
  assert.ok(csv.includes('संघटन संचलन निधी नियोजन'));
  assert.ok(csv.includes('आर्थिक योगदान (₹)'));
  assert.ok(csv.includes('योगदान कालावधी'));
  assert.ok(csv.includes('सभासद नोंदणी व देणगीदार संपर्क मोहीम'));
  assert.ok(csv.includes('1000'));
  assert.ok(csv.includes('वार्षिक'));
  assert.ok(csv.includes('यापूर्वी भूषवलेली पदे'));
  assert.ok(csv.includes('जिल्हा सचिव'));
  assert.ok(csv.includes('वार्षिक आजीवन सभासद निधी मोहीम'));
  assert.ok(!csv.split('\r\n')[0].includes('स्थिती'));

  const quarterlyCsv = generateCsvContent([
    { ...sampleApps[0], monthlyContribution: 2500, paymentFrequency: 'त्रैमासिक' },
    { ...sampleApps[0], monthlyContribution: 1000, paymentFrequency: 'मासिक' },
  ]);
  assert.ok(quarterlyCsv.includes('त्रैमासिक'));
  assert.ok(quarterlyCsv.includes('मासिक'));
  assert.ok(quarterlyCsv.includes('2500'));
});

test('summarizeApplications aggregates status counts, 4 executive body counts, and monthly pledge total', () => {
  const baseApp = {
    fullName: 'Test',
    gender: 'पुरुष' as const,
    dob: '1990-01-01',
    age: 36,
    mobile: '9876543210',
    email: '',
    houseNo: '',
    street: '',
    village: 'पुणे',
    post: '',
    taluka: '',
    district: 'पुणे',
    pincode: '',
    occupationType: 'व्यवसाय' as const,
    designationOrBusiness: '',
    targetWing: 'संभाजी ब्रिगेड',
    targetPost: 'अध्यक्ष',
    isLifeMember: false,
    isPoliticalActive: false,
    familyMembers: [],
    photoUrl: '',
    signatureUrl: '',
    agreedToTerms: true,
    submissionDate: '16/11/2026',
    submissionPlace: 'पुणे',
  };

  const summary = summarizeApplications([
    { ...baseApp, targetLevel: 'राज्य कार्यकारिणी', status: 'मंजूर', monthlyContribution: 5000 },
    { ...baseApp, targetLevel: 'विभागीय कार्यकारिणी', status: 'तपासणी सुरू', monthlyContribution: 3000 },
    { ...baseApp, targetLevel: 'जिल्हा कार्यकारिणी', status: 'प्रलंबित', monthlyContribution: 2000 },
    { ...baseApp, targetLevel: 'इतर कक्ष कार्यकारिणी', status: 'नाकारले', monthlyContribution: null },
  ]);

  assert.equal(summary.total, 4);
  assert.equal(summary.byStatus.approved, 1);
  assert.equal(summary.byStatus.inReview, 1);
  assert.equal(summary.byStatus.pending, 1);
  assert.equal(summary.byStatus.rejected, 1);
  assert.equal(summary.byLevel.state, 1);
  assert.equal(summary.byLevel.division, 1);
  assert.equal(summary.byLevel.district, 1);
  assert.equal(summary.byLevel.wings, 1);
  assert.equal(summary.totalMonthlyPledge, 10000);
});
