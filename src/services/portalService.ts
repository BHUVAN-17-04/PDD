import { supabase } from './supabase';

export interface GovernmentPortal {
  id: string;
  state: string;
  district: string;
  issue_category: string;
  department_name: string;
  portal_name: string;
  official_url: string;
  tracking_url: string;
  description: string;
  submission_instructions: string;
  is_active: boolean;
  last_verified_at?: string;
  created_at?: string;
  updated_at?: string;
}

export const VERIFIED_GOVERNMENT_PORTALS: GovernmentPortal[] = [
  {
    id: 'gp-cpgrams',
    state: 'Central / All India',
    district: 'All',
    issue_category: 'All',
    department_name: 'Central Public Grievance Redress System',
    portal_name: 'CPGRAMS (Central Govt Official Portal)',
    official_url: 'https://pgportal.gov.in/',
    tracking_url: 'https://pgportal.gov.in/Status',
    description: 'Centralized Public Grievance Redress and Monitoring System for all Indian citizens',
    submission_instructions: '1. Click OPEN OFFICIAL GOVERNMENT PORTAL.\n2. Register or Login using Mobile/Email.\n3. Copy & paste the GrammApp generated complaint letter.\n4. Attach photo and submit.\n5. Copy the generated Grievance Reference Number (e.g. DARPG/E/2026/XXXXX) and enter it in GrammApp.',
    is_active: true,
  },
  {
    id: 'gp-ap-spandana',
    state: 'Andhra Pradesh',
    district: 'All',
    issue_category: 'All',
    department_name: 'Public Grievance Redressal System',
    portal_name: 'AP Spandana Official Grievance Portal',
    official_url: 'https://spandana.ap.gov.in/',
    tracking_url: 'https://spandana.ap.gov.in/',
    description: 'Official Andhra Pradesh Chief Minister & District Collectorate Public Grievance Portal',
    submission_instructions: '1. Click OPEN OFFICIAL GOVERNMENT PORTAL.\n2. Login with your Mobile Number & OTP.\n3. Select your District, Mandal, and Gram Panchayat.\n4. Select relevant department and paste the GrammApp formal letter.\n5. Save the Spandana Reference Number (e.g. SP-2026-XXXXX) and enter it in GrammApp.',
    is_active: true,
  },
  {
    id: 'gp-telangana-prajavani',
    state: 'Telangana',
    district: 'All',
    issue_category: 'All',
    department_name: 'Prajavani Citizen Grievance Cell',
    portal_name: 'Telangana Prajavani Official Portal',
    official_url: 'https://prajavani.telangana.gov.in/',
    tracking_url: 'https://prajavani.telangana.gov.in/',
    description: 'Official Telangana Government Public Grievances Portal',
    submission_instructions: '1. Login using Mobile OTP.\n2. Select your Mandal / Gram Panchayat Office.\n3. Paste the GrammApp complaint letter.\n4. Save the Prajavani Reference ID into GrammApp.',
    is_active: true,
  },
  {
    id: 'gp-tn-cmhelpline',
    state: 'Tamil Nadu',
    district: 'All',
    issue_category: 'All',
    department_name: 'Chief Minister Public Grievance Department',
    portal_name: 'TN CM Helpline (Mudhalvarin Mugavari)',
    official_url: 'https://cmhelpline.tnega.org/',
    tracking_url: 'https://cmhelpline.tnega.org/grie/tracking',
    description: 'Official Tamil Nadu Government CM Helpline & Mudhalvarin Mugavari Grievance Portal',
    submission_instructions: '1. Authenticate using Mobile OTP.\n2. Select Department and paste GrammApp details.\n3. Note Reference Number for GrammApp tracking.',
    is_active: true,
  },
  {
    id: 'gp-karnataka-janaspandana',
    state: 'Karnataka',
    district: 'All',
    issue_category: 'All',
    department_name: 'Integrated Public Grievance Redressal System',
    portal_name: 'Karnataka Janaspandana IPGRS',
    official_url: 'https://ipgrs.karnataka.gov.in/',
    tracking_url: 'https://ipgrs.karnataka.gov.in/',
    description: 'Official Karnataka State Public Grievance Portal',
    submission_instructions: '1. Login with OTP.\n2. Submit complaint using GrammApp text.\n3. Store Reference ID.',
    is_active: true,
  },
  {
    id: 'gp-up-jansunwai',
    state: 'Uttar Pradesh',
    district: 'All',
    issue_category: 'All',
    department_name: 'Jansunwai Samadhan Department',
    portal_name: 'UP Jansunwai Samadhan Portal',
    official_url: 'https://jansunwai.up.nic.in/',
    tracking_url: 'https://jansunwai.up.nic.in/',
    description: 'Uttar Pradesh Citizen Grievance Portal',
    submission_instructions: '1. Register Mobile Number.\n2. Select Department & District.\n3. Copy-paste GrammApp text and submit.',
    is_active: true,
  },
  {
    id: 'gp-maharashtra-grievance',
    state: 'Maharashtra',
    district: 'All',
    issue_category: 'All',
    department_name: 'Aaple Sarkar Grievance Cell',
    portal_name: 'Maharashtra Aaple Sarkar Portal',
    official_url: 'https://grievances.maharashtra.gov.in/',
    tracking_url: 'https://grievances.maharashtra.gov.in/',
    description: 'Official Maharashtra Citizen Grievance Portal',
    submission_instructions: '1. Log into portal.\n2. Paste GrammApp letter.\n3. Copy Reference ID into GrammApp.',
    is_active: true,
  },
  {
    id: 'gp-rajasthan-sampark',
    state: 'Rajasthan',
    district: 'All',
    issue_category: 'All',
    department_name: 'Rajasthan Sampark Grievance Cell',
    portal_name: 'Rajasthan Sampark Portal',
    official_url: 'https://sampark.rajasthan.gov.in/',
    tracking_url: 'https://sampark.rajasthan.gov.in/',
    description: 'Official Rajasthan State Public Grievances Portal',
    submission_instructions: '1. Register Mobile/SSO ID.\n2. Paste GrammApp details.\n3. Copy Reference ID into GrammApp.',
    is_active: true,
  },
  {
    id: 'gp-mp-cmhelpline',
    state: 'Madhya Pradesh',
    district: 'All',
    issue_category: 'All',
    department_name: 'MP CM Helpline 181 Department',
    portal_name: 'Madhya Pradesh CM Helpline 181',
    official_url: 'https://cmhelpline.mp.gov.in/',
    tracking_url: 'https://cmhelpline.mp.gov.in/',
    description: 'Official MP Citizen Public Grievances Portal',
    submission_instructions: '1. Login with OTP.\n2. Paste GrammApp text.\n3. Save Reference ID.',
    is_active: true,
  },
  {
    id: 'gp-gujarat-swagat',
    state: 'Gujarat',
    district: 'All',
    issue_category: 'All',
    department_name: 'SWAGAT Grievance Redressal',
    portal_name: 'Gujarat SWAGAT Portal',
    official_url: 'https://swagat.gujarat.gov.in/',
    tracking_url: 'https://swagat.gujarat.gov.in/',
    description: 'Official Gujarat Chief Minister Public Grievance Portal',
    submission_instructions: '1. Register Mobile Number.\n2. Submit Grievance.\n3. Save Reference ID.',
    is_active: true,
  },
];

export const portalService = {
  getPortalForLocationAndCategory: async (
    state: string,
    district: string,
    category: string
  ): Promise<GovernmentPortal> => {
    try {
      const { data, error } = await supabase
        .from('government_portals')
        .select('*')
        .eq('is_active', true);

      if (data && data.length > 0 && !error) {
        const stateMatch = data.find(
          (p: any) =>
            p.state.toLowerCase() === state.toLowerCase() ||
            state.toLowerCase().includes(p.state.toLowerCase()) ||
            p.state.toLowerCase().includes(state.toLowerCase())
        );

        if (stateMatch) {
          return stateMatch as GovernmentPortal;
        }
      }
    } catch (_) {}

    // Fallback search in verified static directory
    const cleanState = (state || '').trim().toLowerCase();
    const verified = VERIFIED_GOVERNMENT_PORTALS.find(
      (p) =>
        p.state.toLowerCase() === cleanState ||
        cleanState.includes(p.state.toLowerCase()) ||
        p.state.toLowerCase().includes(cleanState)
    );

    if (verified) return verified;

    // Standard fallback: CPGRAMS Central Portal
    return VERIFIED_GOVERNMENT_PORTALS[0];
  },

  getAllPortals: async (): Promise<GovernmentPortal[]> => {
    try {
      const { data, error } = await supabase.from('government_portals').select('*');
      if (data && data.length > 0 && !error) return data as GovernmentPortal[];
    } catch (_) {}
    return VERIFIED_GOVERNMENT_PORTALS;
  },
};
