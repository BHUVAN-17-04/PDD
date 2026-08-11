import { Complaint } from './complaintService';

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  existingComplaint?: Complaint;
  distanceMeters?: number;
  message?: string;
}

export type VerificationState = 'HIGH_CONFIDENCE' | 'MEDIUM_CONFIDENCE' | 'LOW_CONFIDENCE';

export interface VerificationResult {
  state: VerificationState;
  confidenceScore: number;
  bannerMessage: string;
  isAllowable: boolean;
  warnings: string[];
}

// Calculate Haversine distance in meters between two GPS points
function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export const verificationEngine = {
  checkDuplicate: (
    latitude: number,
    longitude: number,
    category: string,
    existingComplaints: Complaint[],
    maxDistanceMeters: number = 300
  ): DuplicateCheckResult => {
    if (!existingComplaints || existingComplaints.length === 0) {
      return { isDuplicate: false };
    }

    const activeComplaints = existingComplaints.filter((c) => {
      const s = (c.status || '').toLowerCase();
      return s !== 'closed' && s !== 'resolved' && s !== 'rejected';
    });

    for (const comp of activeComplaints) {
      if (!comp.latitude || !comp.longitude) continue;

      const dist = calculateDistanceMeters(
        latitude,
        longitude,
        comp.latitude,
        comp.longitude
      );

      const categoryMatch =
        (comp.issue_category || '').toLowerCase() === (category || '').toLowerCase();

      if (dist <= maxDistanceMeters && categoryMatch) {
        return {
          isDuplicate: true,
          existingComplaint: comp,
          distanceMeters: dist,
          message: `A similar complaint (${comp.reference_number}) has already been reported within ${dist} meters.`,
        };
      }
    }

    return { isDuplicate: false };
  },

  verifyComplaint: (
    aiConfidence: number = 90,
    imageQuality: string = 'Good',
    hasGps: boolean = true,
    descriptionLength: number = 20,
    isDuplicate: boolean = false
  ): VerificationResult => {
    const warnings: string[] = [];

    if (!hasGps) warnings.push('GPS location precise coordinates not captured.');
    if (imageQuality === 'Low' || imageQuality === 'Blurry')
      warnings.push('Image quality appears low or blurry.');
    if (descriptionLength < 10) warnings.push('Description provided is very brief.');
    if (isDuplicate) warnings.push('Similar active complaint detected nearby.');

    let state: VerificationState = 'HIGH_CONFIDENCE';
    let bannerMessage = '';
    let isAllowable = true;

    if (aiConfidence >= 90) {
      state = 'HIGH_CONFIDENCE';
      bannerMessage = 'High Confidence: Civic issue identified successfully.';
      isAllowable = true;
    } else if (aiConfidence >= 60) {
      state = 'MEDIUM_CONFIDENCE';
      bannerMessage = 'Please review the information carefully before submission.';
      isAllowable = true;
    } else {
      state = 'LOW_CONFIDENCE';
      bannerMessage =
        'We could not confidently identify the civic issue. Please upload a clearer photograph or provide additional information.';
      isAllowable = true; // Citizen can still proceed or edit
    }

    return {
      state,
      confidenceScore: aiConfidence,
      bannerMessage,
      isAllowable,
      warnings,
    };
  },
};
