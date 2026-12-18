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

function safeDataUrl(val: unknown, maxLen = 250000): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.length > maxLen) {
    throw new Error('IMAGE_SIZE_EXCEEDED');
  }
  return trimmed;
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
  return members.slice(0, 15).map((m, idx) => ({
    id: trimToMax(m.id || `fm-${idx + 1}`, 40),
    srNo: typeof m.srNo === 'number' ? m.srNo : idx + 1,
    fullName: trimToMax(m.fullName, 150) || '-',
    relation: trimToMax(m.relation, 50),
    dob: trimToMax(m.dob, 30),
    occupation: trimToMax(m.occupation, 100),
    education: trimToMax(m.education, 100),
  }));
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
  postName: string
) {
  const rawAge =
    typeof formData.age === 'number' && !Number.isNaN(formData.age)
      ? formData.age
      : calculateAge(formData.dob);
  const parsedAge = Number.isFinite(rawAge)
    ? Math.max(0, Math.min(120, Math.round(rawAge)))
    : 0;

  const cleanedMobile = normalizeDigitsToAscii(String(formData.mobile || ''))
    .replace(/\D/g, '')
    .slice(0, 10);

  const cleanedAlternate = normalizeDigitsToAscii(
    String(formData.alternateMobile || '')
  )
    .replace(/\D/g, '')
    .slice(0, 15);

  const cleanedPincode = normalizeDigitsToAscii(String(formData.pincode || ''))
    .replace(/\D/g, '')
    .slice(0, 10);

  const normalizedLevel: TargetLevel = (EXECUTIVE_BODIES as readonly string[]).includes(
    formData.targetLevel
  )
    ? (formData.targetLevel as TargetLevel)
    : 'राज्य कार्यकारिणी';

  const normalizedGender =
    formData.gender === 'पुरुष' ||
    formData.gender === 'स्त्री' ||
    formData.gender === 'इतर'
      ? formData.gender
      : 'पुरुष';

  const cleanedFullName = trimToMax(formData.fullName, 150);
  if (cleanedFullName.length < 2) {
    throw new Error('FIELD_VALIDATION:कृपया किमान 2 अक्षरांचे संपूर्ण नाव प्रविष्ट करा.');
  }

  const cleanedDob = trimToMax(
    normalizeDigitsToAscii(String(formData.dob || '')),
    30
  );
  if (cleanedDob.length < 4) {
    throw new Error('FIELD_VALIDATION:कृपया अचूक जन्म दिनांक निवडा.');
  }

  if (!/^[0-9]{10}$/.test(cleanedMobile)) {
    throw new Error('FIELD_VALIDATION:मोबाईल नंबर अचूक 10 अंकी असावा.');
  }

  const cleanedVillage = trimToMax(formData.village, 120);
  if (!cleanedVillage) {
    throw new Error('FIELD_VALIDATION:कृपया गाव / शहर प्रविष्ट करा.');
  }

  const cleanedDistrict = trimToMax(formData.district, 100);
  if (!cleanedDistrict) {
    throw new Error('FIELD_VALIDATION:कृपया जिल्हा निवडा.');
  }

  const cleanedOccupation = trimToMax(formData.occupationType, 60) || 'इतर';
  const cleanedPost = trimToMax(postName, 80) || 'अध्यक्ष';

  const rawSubmissionDate = trimToMax(
    normalizeDigitsToAscii(String(formData.submissionDate || '')),
    30
  );
  const safeSubmissionDate =
    rawSubmissionDate.length >= 4
      ? rawSubmissionDate
      : new Date().toLocaleDateString('en-GB');

  const sanitizedMembers = sanitizeFamilyMembers(formData.familyMembers);

  const payload = {
    id,
    targetLevel: normalizedLevel,
    division: trimToMax(formData.division, 100),
    targetDistrict: trimToMax(formData.targetDistrict, 100),
    targetWing: trimToMax(formData.targetWing, 150) || 'जिजाऊ ब्रिगेड',
    targetPost: cleanedPost,
    fullName: cleanedFullName,
    gender: normalizedGender,
    dob: cleanedDob,
    age: parsedAge,
    mobile: cleanedMobile,
    alternateMobile: cleanedAlternate,
    email: trimToMax(formData.email, 150),
    houseNo: trimToMax(formData.houseNo, 120),
    street: trimToMax(formData.street, 150),
    village: cleanedVillage,
    post: trimToMax(formData.post, 120),
    taluka: trimToMax(formData.taluka, 120),
    district: cleanedDistrict,
    pincode: cleanedPincode,
    occupationType: cleanedOccupation,
    designationOrBusiness: trimToMax(formData.designationOrBusiness, 180),
    isLifeMember: Boolean(formData.isLifeMember),
    lifeMemberSince: trimToMax(formData.lifeMemberSince, 30),
    lifeMemberNo: trimToMax(formData.lifeMemberNo, 50),
    isPoliticalActive: Boolean(formData.isPoliticalActive),
    politicalParty: trimToMax(formData.politicalParty, 120),
    politicalDesignation: trimToMax(formData.politicalDesignation, 120),
    monthlyContribution:
      typeof formData.monthlyContribution === 'number' &&
      !Number.isNaN(formData.monthlyContribution)
        ? Math.max(0, Math.min(1000000, formData.monthlyContribution))
        : null,
    fundingPlan: trimToMax(formData.fundingPlan, 2000),
    familyMembers: sanitizedMembers,
    photoUrl: safeDataUrl(formData.photoUrl, 380000),
    signatureUrl: safeDataUrl(formData.signatureUrl, 380000),
    previousPosts: trimToMax(formData.previousPosts, 2000),
    currentWorkInitiatives: trimToMax(formData.currentWorkInitiatives, 2000),
    futureActionPlan: trimToMax(formData.futureActionPlan, 2000),
    fundraisingPlan: trimToMax(formData.fundraisingPlan, 2000),
    agreedToTerms: true,
    submissionDate: safeSubmissionDate,
    submissionPlace: trimToMax(formData.submissionPlace, 120),
    createdAt: serverTimestamp(),
  };

  const createdItem: ApplicationFormData = {
    ...formData,
    targetPosts: undefined,
    targetLevel: normalizedLevel,
    gender: normalizedGender,
    targetPost: payload.targetPost,
    id,
    age: parsedAge,
    mobile: cleanedMobile,
    alternateMobile: cleanedAlternate,
    pincode: cleanedPincode,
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

  if (postsToSubmit.length === 1) {
    const id = generateClientApplicationId(0);
    const path = `${APPLICATIONS_COLLECTION}/${id}`;
    const { payload, createdItem } = buildApplicationPayload(
      id,
      formData,
      postsToSubmit[0]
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
      postName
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
