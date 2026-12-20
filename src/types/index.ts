export interface FamilyMember {
  id: string;
  srNo: number;
  fullName: string;
  relation: string;
  dob: string;
  occupation: string;
  education: string;
}

export type Gender = 'पुरुष' | 'स्त्री' | 'इतर';

export type OccupationType =
  | 'शासकीय सेवा'
  | 'खाजगी सेवा'
  | 'उद्योग'
  | 'व्यवसाय'
  | 'शेती'
  | 'सेवा निवृत्त'
  | 'विद्यार्थी'
  | 'इतर';

export type TargetLevel =
  | 'राज्य कार्यकारिणी'
  | 'विभागीय कार्यकारिणी'
  | 'जिल्हा कार्यकारिणी'
  | 'इतर कक्ष कार्यकारिणी';

export type PaymentFrequency = 'मासिक' | 'त्रैमासिक' | 'सहामाही' | 'वार्षिक';

export type ApplicationStatus = 'प्रलंबित' | 'तपासणी सुरू' | 'मंजूर' | 'नाकारले';

export interface ApplicationFormData {
  id?: string;
  createdAt?: string;
  status?: ApplicationStatus;

  // 0. मुख्य निवड: चार कार्यकारिणी पैकी कोणती कार्यकारिणी
  targetLevel: TargetLevel;
  division?: string;        // विभागीय निवडल्यास विभाग
  targetDistrict?: string;  // जिल्हा कार्यकारिणी असल्यास जिल्हा
  targetWing: string;       // इतर कक्ष असल्यास 33 पैकी कक्ष

  // इच्छुक पद (10 पदे - एकापेक्षा जास्त निवडता येतात)
  targetPost: string;
  targetPosts?: string[];

  // 01. संपूर्ण नाव
  fullName: string;

  // 02. लिंग
  gender: Gender;

  // 03. जन्म दिनांक व वय
  dob: string;
  age: number | string;

  // 04. मोबाईल नं.
  mobile: string;
  alternateMobile?: string;

  // 05. ई मेल
  email: string;

  // 06. कायमचा पत्ता
  houseNo: string;
  street: string;
  village: string;
  post: string;
  taluka: string;
  district: string;
  pincode: string;

  // 07. व्यवसाय
  occupationType: OccupationType;
  designationOrBusiness: string;

  // 09. मराठा सेवा संघाचे आजीवन सभासद आहात का ?
  isLifeMember: boolean;
  lifeMemberSince?: string;
  lifeMemberNo?: string;

  // 10. आपण किंवा आपल्या कुटूंबातील इतर सदस्य राजकीय पक्षात सक्रिय आहेत काय ?
  isPoliticalActive: boolean;
  politicalParty?: string;
  politicalDesignation?: string;

  // 11. संघटन संचलन निधी नियोजन (टेक्स्ट बॉक्स)
  fundingPlan?: string;

  // मागील नोंदींसाठी पर्यायी फील्ड्स
  monthlyContribution?: number | null;
  customContribution?: number;
  paymentFrequency?: PaymentFrequency;

  // कौटुंबिक माहिती
  familyMembers: FamilyMember[];

  // फोटो व स्वाक्षरी
  photoUrl: string;
  signatureUrl: string;

  // संघटनात्मक अनुभव व कृती आराखडा (4 प्रश्न)
  previousPosts?: string;
  currentWorkInitiatives?: string;
  futureActionPlan?: string;
  fundraisingPlan?: string;

  // 12. हमीपत्र व आचारसंहिता
  agreedToTerms: boolean;
  submissionDate: string;
  submissionPlace: string;
}

export interface AdminUser {
  username: string;
  name: string;
  role: string;
}
