import { portalService, GovernmentPortal } from './portalService';

export interface RoutingResult {
  responsible_department: string;
  department_name: string;
  government_portal: string;
  portal_url: string;
  tracking_url: string;
  submission_instructions: string;
  portal_id?: string;
  submission_method: string;
}

export const CATEGORY_DEPARTMENT_MAPPING: Record<string, string> = {
  'Potholes': 'Roads & Buildings Department / Municipal Road Division',
  'Damaged roads': 'Roads & Buildings Department / Panchayat Raj Engineering Wing',
  'Broken electric poles': 'State Electricity Distribution Board (DISCOM)',
  'Fallen electric wires': 'State Electricity Distribution Board (DISCOM)',
  'Streetlight problems': 'Gram Panchayat / Municipal Streetlighting Cell',
  'Water leakage': 'Rural Water Supply & Sanitation (RWS) / Public Health Engineering',
  'Drainage blockage': 'Gram Panchayat Sanitation Wing / Municipal Drainage Cell',
  'Garbage accumulation': 'Panchayat Sanitation Department / Swachh Bharat Cell',
  'Damaged public taps': 'Rural Water Supply & Sanitation (RWS)',
  'Flooded roads': 'Roads & Buildings / Disaster & Flood Relief Wing',
  'Open manholes': 'Gram Panchayat Drainage Cell / Municipal Works',
  'Damaged bridges': 'Roads & Buildings Department / Public Works Department',
  'Unsafe buildings': 'Town Planning & Municipal Administration / District Revenue',
  'Sewage overflow': 'Gram Panchayat Drainage & Public Sanitation Department',
  'Fallen trees': 'Social Forestry Wing / Panchayat Emergency Response',
  'Damaged school infrastructure': 'School Education Department / Samagra Shiksha Abhiyan',
  'Public toilet maintenance problems': 'Panchayat Sanitation Wing / Swachh Bharat Mission Cell',
  'Other': 'District Collectorate Public Grievances Cell / Gram Panchayat',
};

export const departmentRoutingService = {
  routeComplaint: async (
    state: string,
    district: string,
    mandal: string,
    village: string,
    category: string
  ): Promise<RoutingResult> => {
    const matchedPortal: GovernmentPortal = await portalService.getPortalForLocationAndCategory(
      state,
      district,
      category
    );

    const departmentName =
      CATEGORY_DEPARTMENT_MAPPING[category] ||
      CATEGORY_DEPARTMENT_MAPPING['Other'];

    return {
      responsible_department: departmentName,
      department_name: departmentName,
      government_portal: matchedPortal.portal_name,
      portal_url: matchedPortal.official_url,
      tracking_url: matchedPortal.tracking_url || matchedPortal.official_url,
      submission_instructions: matchedPortal.submission_instructions,
      portal_id: matchedPortal.id,
      submission_method: 'Citizen-assisted submission via official portal',
    };
  },
};
