/**
 * classificationService.ts
 * Local civic issue classification — NO Gemini or external AI API key required.
 * Calls the local FastAPI backend /api/classify endpoint.
 * Falls back to keyword matching in TypeScript if backend is unreachable.
 */

const getBackendUrl = (): string => {
  if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_BACKEND_URL) {
    return process.env.EXPO_PUBLIC_BACKEND_URL.replace(/\/$/, '');
  }
  return 'http://localhost:8000';
};

export interface ClassificationResult {
  category: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  department: string;
  confidence_score: number;
  source: 'local_classifier' | 'keyword_fallback' | 'ts_fallback';
}

// ── Category keyword maps (TypeScript fallback) ───────────────────────────────
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Road': ['road', 'pothole', 'bridge', 'highway', 'path', 'pavement', 'street', 'crack', 'tar'],
  'Water Supply': ['water', 'pipe', 'tap', 'supply', 'drinking', 'bore', 'well', 'tank', 'leaking pipe', 'no water'],
  'Electricity': ['electricity', 'power', 'electric', 'wire', 'transformer', 'pole', 'outage', 'voltage', 'current'],
  'Drainage': ['drain', 'sewage', 'gutter', 'overflow', 'stagnant', 'waterlogging', 'blocked drain', 'flood'],
  'Streetlight': ['streetlight', 'street light', 'lamp', 'dark road', 'no light', 'public light'],
  'Waste Management': ['garbage', 'waste', 'trash', 'dump', 'rubbish', 'litter', 'bin', 'solid waste'],
  'Sanitation': ['toilet', 'sanitation', 'hygiene', 'open defecation', 'latrine', 'swachh'],
  'Public Transport': ['bus', 'transport', 'auto', 'route', 'bus stop', 'connectivity'],
};

const DEPARTMENT_MAP: Record<string, string> = {
  'Road': 'Roads & Buildings Department',
  'Water Supply': 'Rural Water Supply & Sanitation',
  'Electricity': 'AP DISCOM / APSPDCL',
  'Drainage': 'Panchayat Raj & Rural Development',
  'Streetlight': 'Municipal Administration / Panchayat',
  'Waste Management': 'Municipal Solid Waste Management',
  'Sanitation': 'Swachh Bharat Mission / Panchayat Raj',
  'Public Transport': 'AP State Road Transport Corporation',
  'Other': 'District Collector / Gram Panchayat',
};

const CRITICAL_WORDS = ['dangerous', 'collapsed', 'emergency', 'life threatening', 'electrocution', 'contaminated', 'poisonous', 'toxic', 'children affected', 'hospital blocked'];
const HIGH_WORDS = ['large pothole', 'no water days', 'power cut week', 'open sewage', 'severe', 'major', 'serious', 'overflow'];
const MEDIUM_WORDS = ['pothole', 'leaking', 'damaged', 'blocked', 'not working', 'irregular', 'broken'];

function tsFallbackClassify(description: string): ClassificationResult {
  const lower = description.toLowerCase();

  // Category detection
  let bestCategory = 'Other';
  let bestScore = 0;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) score += kw.includes(' ') ? 3 : 1;
    }
    if (score > bestScore) { bestScore = score; bestCategory = category; }
  }

  // Severity detection
  let severity: ClassificationResult['severity'] = 'Low';
  if (CRITICAL_WORDS.some(w => lower.includes(w))) severity = 'Critical';
  else if (HIGH_WORDS.some(w => lower.includes(w))) severity = 'High';
  else if (MEDIUM_WORDS.some(w => lower.includes(w))) severity = 'Medium';

  return {
    category: bestCategory,
    severity,
    department: DEPARTMENT_MAP[bestCategory] || DEPARTMENT_MAP['Other'],
    confidence_score: bestScore > 0 ? Math.min(85, 50 + bestScore * 5) : 40,
    source: 'ts_fallback',
  };
}

/**
 * Classify a civic issue from text description.
 * Priority: FastAPI local backend → TypeScript keyword fallback
 * No external API key ever required.
 */
export async function classifyIssue(description: string): Promise<ClassificationResult> {
  if (!description?.trim()) {
    return {
      category: 'Other',
      severity: 'Medium',
      department: DEPARTMENT_MAP['Other'],
      confidence_score: 50,
      source: 'ts_fallback',
    };
  }

  try {
    const res = await fetch(`${getBackendUrl()}/api/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description }),
    });

    if (res.ok) {
      const data = await res.json();
      return {
        category: data.category || 'Other',
        severity: data.severity || 'Medium',
        department: data.department || DEPARTMENT_MAP['Other'],
        confidence_score: data.confidence_score || 60,
        source: data.source || 'local_classifier',
      };
    }
  } catch {
    // Backend unreachable — use TypeScript fallback
    console.info('[classificationService] Backend unreachable, using TS keyword fallback.');
  }

  return tsFallbackClassify(description);
}

/**
 * Generate a formal complaint letter from issue data.
 * Template-based — no API key required.
 */
export function generateComplaintLetter(params: {
  citizenName: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  issueCategory: string;
  description: string;
  severity: string;
  landmark?: string;
  referenceNumber: string;
  date?: string;
}): string {
  const {
    citizenName, village, mandal, district, state,
    issueCategory, description, severity, landmark,
    referenceNumber, date = new Date().toLocaleDateString('en-IN'),
  } = params;

  const department = DEPARTMENT_MAP[issueCategory] || DEPARTMENT_MAP['Other'];

  return `To
The Concerned Authority
${department}
${mandal}, ${district}, ${state}

Date: ${date}
Reference No: ${referenceNumber}

Subject: Complaint regarding ${issueCategory} Issue at ${village}, ${mandal}

Respected Sir/Madam,

I am a resident of ${village} Village, ${mandal} Mandal, ${district} District, ${state}. I am writing to formally report the following civic infrastructure issue:

Issue Category: ${issueCategory}
Severity: ${severity}

Description:
${description}

Location:
Village: ${village}
Mandal: ${mandal}
District: ${district}
State: ${state}${landmark ? `\nLandmark: ${landmark}` : ''}

This issue has been causing significant inconvenience to the residents of our village and requires immediate attention from the concerned department.

I kindly request your office to take appropriate action at the earliest to resolve this issue and ensure the well-being of the citizens of our village.

I am available for any further information or site visit as required.

Thank you.

Yours faithfully,

Name: ${citizenName}
Village: ${village}, ${mandal}, ${district}
Reference Number: ${referenceNumber}
Date: ${date}`;
}
