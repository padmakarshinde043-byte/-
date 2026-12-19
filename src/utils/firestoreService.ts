import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { ApplicationFormData, FamilyMember, TargetLevel } from '../types/index';
import { db, handleFirestoreError, OperationType } from './firebase';
import { calculateAge, normalizeDigitsToAscii } from './logic';
import { EXECUTIVE_BODIES } from './constants';

const APPLICATIONS_COLLECTION = 'applications';
const APPS_CACHE_KEY = 'mss_cached_applications_v1';

let memoryApplicationsCache: ApplicationFormData[] | null = null;
let memoryCacheTimestamp: number | null = null;

function trimToMax(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function generateClientApplicationId(postIndex = 0): string {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  const suffix = Date.now().toString(36).slice(-3).toUpperCase();
  return postIndex > 0
    ? `MSS-2026-${randomDigits}${suffix}-${postIndex + 1}`
    : `MSS-2026-${randomDigits}${suffix}`;
}

function sanitizeFamilyMembers(
  members: FamilyMember[] | undefined
): FamilyMember[] {
  if (!Array.isArray(members)) return [];
  return members.slice(0, 30).map((m, idx) => ({
    id: trimToMax(m.id || `fm-${idx + 1}`, 40),
    srNo: typeof m.srNo === 'number' ? m.srNo : idx + 1,
    fullName: trimToMax(m.fullName, 200) || '-',
    relation: trimToMax(m.relation, 50),
    dob: trimToMax(m.dob, 30),
    occupation: trimToMax(m.occupation, 100),
    education: trimToMax(m.education, 100),
  }));
}

async function compressDataUrlIfNeeded(
  val: unknown,
  maxLen = 400000
): Promise<string> {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.length <= maxLen) return trimmed;

  if (typeof document === 'undefined' || !trimmed.startsWith('data:image/')) {
    return trimmed.length <= maxLen ? trimmed : '';
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const widths = [320, 240, 180, 140];
        const qualities = [0.7, 0.5, 0.35];
        for (const maxWidth of widths) {
          const scale = Math.min(maxWidth / Math.max(1, img.width), 1);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          for (const q of qualities) {
            const candidate = canvas.toDataURL('image/jpeg', q);
            if (candidate.length <= maxLen) {
              resolve(candidate);
              return;
            }
          }
        }
      } catch {
        // Fallback below
      }
      resolve('');
    };
    img.onerror = () => resolve('');
    img.src = trimmed;
  });
}

function writeLocalApplicationsCache(apps: ApplicationFormData[]) {
  memoryApplicationsCache = apps;
  memoryCacheTimestamp = Date.now();
  try {
    sessionStorage.setItem(
      APPS_CACHE_KEY,
      JSON.stringify({ timestamp: memoryCacheTimestamp, apps })
    );
  } catch {
    // Ignore storage quota issues (photos may exceed sessionStorage 5MB)
  }
}

function readLocalApplicationsCache(): {
  apps: ApplicationFormData[];
  timestamp: number;
} | null {
  if (memoryApplicationsCache && memoryCacheTimestamp) {
    return { apps: memoryApplicationsCache, timestamp: memoryCacheTimestamp };
  }
  try {
    const raw = sessionStorage.getItem(APPS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      timestamp?: number;
      apps?: ApplicationFormData[];
    };
    if (Array.isArray(parsed.apps) && typeof parsed.timestamp === 'number') {
      memoryApplicationsCache = parsed.apps;
      memoryCacheTimestamp = parsed.timestamp;
      return { apps: parsed.apps, timestamp: parsed.timestamp };
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

function buildApplicationPayload(
  id: string,
  formData: ApplicationFormData,
  postName: string,
  safePhotoUrl: string,
  safeSignatureUrl: string
) {
  const cleanedDob = trimToMax(
    normalizeDigitsToAscii(String(formData.dob || '')),
    60
  );

  const rawAge =
    typeof formData.age === 'number' && !Number.isNaN(formData.age)
      ? formData.age
      : calculateAge(cleanedDob);
  const parsedAge = Number.isFinite(rawAge)
    ? Math.max(0, Math.min(200, Math.round(rawAge)))
    : 0;

  const cleanedMobile = trimToMax(
    normalizeDigitsToAscii(String(formData.mobile || '')),
    40
  );

  const cleanedAlternate = trimToMax(
    normalizeDigitsToAscii(String(formData.alternateMobile || '')),
    40
  );

  const cleanedPincode = trimToMax(
    normalizeDigitsToAscii(String(formData.pincode || '')),
    30
  );

  const rawLevel = trimToMax(formData.targetLevel, 100);
  const normalizedLevel: TargetLevel = (EXECUTIVE_BODIES as readonly string[]).includes(
    rawLevel
  )
    ? (rawLevel as TargetLevel)
    : 'राज्य कार्यकारिणी';

  const normalizedGender: ApplicationFormData['gender'] =
    formData.gender === 'पुरुष' ||
    formData.gender === 'स्त्री' ||
    formData.gender === 'इतर'
      ? formData.gender
      : 'पुरुष';

  const cleanedFullName = trimToMax(formData.fullName, 250) || '-';
  const cleanedVillage = trimToMax(formData.village, 250);
  const cleanedDistrict = trimToMax(formData.district, 200);
  const cleanedOccupation = trimToMax(formData.occupationType, 150) || 'इतर';
  const cleanedPost = trimToMax(postName, 200) || 'अध्यक्ष';

  const rawSubmissionDate = trimToMax(
    normalizeDigitsToAscii(String(formData.submissionDate || '')),
    60
  );
  const safeSubmissionDate =
    rawSubmissionDate || new Date().toLocaleDateString('en-GB');

  const sanitizedMembers = sanitizeFamilyMembers(formData.familyMembers);

  const rawContribution =
    typeof formData.monthlyContribution === 'number'
      ? formData.monthlyContribution
      : typeof formData.monthlyContribution === 'string' && formData.monthlyContribution !== ''
      ? Number(normalizeDigitsToAscii(formData.monthlyContribution))
      : null;

  const safeMonthlyContribution =
    typeof rawContribution === 'number' && !Number.isNaN(rawContribution) && Number.isFinite(rawContribution)
      ? Math.max(0, Math.min(100000000, Math.round(rawContribution)))
      : null;

  const safePaymentFrequency = trimToMax(formData.paymentFrequency, 50);

  const payload = {
    id,
    targetLevel: rawLevel || normalizedLevel,
    division: trimToMax(formData.division, 200),
    targetDistrict: trimToMax(formData.targetDistrict, 200),
    targetWing: trimToMax(formData.targetWing, 300) || 'जिजाऊ ब्रिगेड',
    targetPost: cleanedPost,
    fullName: cleanedFullName,
    gender: trimToMax(formData.gender, 50) || normalizedGender,
    dob: cleanedDob,
    age: parsedAge,
    mobile: cleanedMobile,
    alternateMobile: cleanedAlternate,
    email: trimToMax(formData.email, 250),
    houseNo: trimToMax(formData.houseNo, 250),
    street: trimToMax(formData.street, 250),
    village: cleanedVillage,
    post: trimToMax(formData.post, 200),
    taluka: trimToMax(formData.taluka, 200),
    district: cleanedDistrict,
    pincode: cleanedPincode,
    occupationType: cleanedOccupation,
    designationOrBusiness: trimToMax(formData.designationOrBusiness, 300),
    isLifeMember: Boolean(formData.isLifeMember),
    lifeMemberSince: trimToMax(formData.lifeMemberSince, 60),
    lifeMemberNo: trimToMax(formData.lifeMemberNo, 100),
    isPoliticalActive: Boolean(formData.isPoliticalActive),
    politicalParty: trimToMax(formData.politicalParty, 200),
    politicalDesignation: trimToMax(formData.politicalDesignation, 200),
    monthlyContribution: safeMonthlyContribution,
    paymentFrequency: safePaymentFrequency,
    fundingPlan: trimToMax(formData.fundingPlan, 5000),
    familyMembers: sanitizedMembers,
    photoUrl: safePhotoUrl,
    signatureUrl: safeSignatureUrl,
    previousPosts: trimToMax(formData.previousPosts, 5000),
    currentWorkInitiatives: trimToMax(formData.currentWorkInitiatives, 5000),
    futureActionPlan: trimToMax(formData.futureActionPlan, 5000),
    fundraisingPlan: trimToMax(formData.fundraisingPlan, 5000),
    agreedToTerms: true,
    submissionDate: safeSubmissionDate,
    submissionPlace: trimToMax(formData.submissionPlace, 250),
    createdAt: serverTimestamp(),
  };

  const createdItem: ApplicationFormData = {
    ...formData,
    targetPosts: undefined,
    targetLevel: normalizedLevel,
    gender: normalizedGender,
    targetPost: payload.targetPost,
    id,
    dob: cleanedDob,
    age: parsedAge,
    mobile: cleanedMobile,
    alternateMobile: cleanedAlternate,
    pincode: cleanedPincode,
    monthlyContribution: safeMonthlyContribution,
    paymentFrequency: safePaymentFrequency ? (safePaymentFrequency as ApplicationFormData['paymentFrequency']) : undefined,
    photoUrl: safePhotoUrl,
    signatureUrl: safeSignatureUrl,
    submissionDate: safeSubmissionDate,
    familyMembers: sanitizedMembers,
    createdAt: new Date().toISOString(),
  };

  return { payload, createdItem };
}

export async function submitMultipleApplicationsToFirestore(
  formData: ApplicationFormData
): Promise<ApplicationFormData[]> {
  const rawPosts =
    Array.isArray(formData.targetPosts) && formData.targetPosts.length > 0
      ? formData.targetPosts
      : [formData.targetPost];
  const uniquePosts = Array.from(
    new Set(rawPosts.map((p) => (typeof p === 'string' ? p.trim() : '')).filter(Boolean))
  );

  const postsToSubmit = uniquePosts.length > 0 ? uniquePosts : ['अध्यक्ष'];

  const [safePhotoUrl, safeSignatureUrl] = await Promise.all([
    compressDataUrlIfNeeded(formData.photoUrl, 400000),
    compressDataUrlIfNeeded(formData.signatureUrl, 400000),
  ]);

  if (postsToSubmit.length === 1) {
    const id = generateClientApplicationId(0);
    const path = `${APPLICATIONS_COLLECTION}/${id}`;
    const { payload, createdItem } = buildApplicationPayload(
      id,
      formData,
      postsToSubmit[0],
      safePhotoUrl,
      safeSignatureUrl
    );
    try {
      await setDoc(doc(db, APPLICATIONS_COLLECTION, id), payload);
      const existing = readLocalApplicationsCache();
      if (existing) {
        writeLocalApplicationsCache([createdItem, ...existing.apps]);
      }
      return [createdItem];
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const batch = writeBatch(db);
  const createdItems: ApplicationFormData[] = [];

  postsToSubmit.forEach((postName, index) => {
    const id = generateClientApplicationId(index);
    const { payload, createdItem } = buildApplicationPayload(
      id,
      formData,
      postName,
      safePhotoUrl,
      safeSignatureUrl
    );
    batch.set(doc(db, APPLICATIONS_COLLECTION, id), payload);
    createdItems.push(createdItem);
  });

  const batchPath = `${APPLICATIONS_COLLECTION} (${createdItems.length} posts)`;
  try {
    await batch.commit();
    const existing = readLocalApplicationsCache();
    if (existing) {
      writeLocalApplicationsCache([...createdItems, ...existing.apps]);
    }
    return createdItems;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, batchPath);
  }
}

export async function submitApplicationToFirestore(
  formData: ApplicationFormData
): Promise<ApplicationFormData> {
  const [first] = await submitMultipleApplicationsToFirestore(formData);
  return first;
}

function mapDocToApplication(
  raw: Record<string, unknown>
): ApplicationFormData {
  const ts = raw.createdAt as Timestamp | string | undefined;
  const createdAtIso =
    ts && typeof (ts as Timestamp).toDate === 'function'
      ? (ts as Timestamp).toDate().toISOString()
      : typeof ts === 'string'
      ? ts
      : new Date().toISOString();

  return {
    ...(raw as unknown as ApplicationFormData),
    createdAt: createdAtIso,
  };
}

/**
 * Fetches applications once via getDocs (limit 500) and caches in memory/sessionStorage
 * to avoid continuous real-time listener reads and preserve Firestore free-tier quota.
 */
export async function fetchApplicationsFromFirestore(
  forceRefresh = false
): Promise<{ apps: ApplicationFormData[]; fetchedAt: number; fromCache: boolean }> {
  if (!forceRefresh) {
    const cached = readLocalApplicationsCache();
    if (cached) {
      return {
        apps: cached.apps,
        fetchedAt: cached.timestamp,
        fromCache: true,
      };
    }
  }

  const q = query(
    collection(db, APPLICATIONS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(500)
  );

  try {
    const snapshot = await getDocs(q);
    const list = snapshot.docs.map((d) =>
      mapDocToApplication(d.data() as Record<string, unknown>)
    );
    writeLocalApplicationsCache(list);
    return {
      apps: list,
      fetchedAt: memoryCacheTimestamp || Date.now(),
      fromCache: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, APPLICATIONS_COLLECTION);
  }
}

export async function deleteApplicationsFromFirestore(
  applicationIds: string[]
): Promise<string[]> {
  const validIds = Array.from(
    new Set(
      applicationIds.filter(
        (id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id)
      )
    )
  );

  if (validIds.length === 0) return [];

  const CHUNK_SIZE = 450;
  for (let i = 0; i < validIds.length; i += CHUNK_SIZE) {
    const chunk = validIds.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((id) => {
      batch.delete(doc(db, APPLICATIONS_COLLECTION, id));
    });

    const targetPath =
      chunk.length === 1
        ? `${APPLICATIONS_COLLECTION}/${chunk[0]}`
        : `${APPLICATIONS_COLLECTION} (${chunk.length} docs)`;

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, targetPath);
    }
  }

  const deletedSet = new Set(validIds);
  const existing = readLocalApplicationsCache();
  if (existing) {
    writeLocalApplicationsCache(
      existing.apps.filter((app) => !app.id || !deletedSet.has(app.id))
    );
  }

  return validIds;
}
