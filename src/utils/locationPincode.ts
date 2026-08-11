export const getPincodeForLocation = (
  village?: string,
  mandal?: string,
  district?: string,
  state?: string
): string => {
  const vil = (village || '').toLowerCase().trim();
  const man = (mandal || '').toLowerCase().trim();
  const dist = (district || '').toLowerCase().trim();
  const st = (state || '').toLowerCase().trim();

  // 1. Village Level Specific Pincodes
  if (vil.includes('korrapadu')) return '522237';
  if (vil.includes('medikonduru')) return '522348';
  if (vil.includes('perecherla')) return '522009';
  if (vil.includes('siripuram')) return '522401';
  if (vil.includes('visadala')) return '522008';
  if (vil.includes('dokiparru')) return '522015';
  if (vil.includes('kollipara')) return '522304';
  if (vil.includes('tenali')) return '522201';
  if (vil.includes('mangalagiri')) return '522503';
  if (vil.includes('ponnur')) return '522315';
  if (vil.includes('bapatla')) return '522101';
  if (vil.includes('thandalam') || vil.includes('sriperumbudur')) return '602105';
  if (vil.includes('kanchipuram')) return '631501';
  if (vil.includes('kundrathur')) return '600069';
  if (vil.includes('t. nagar')) return '600017';
  if (vil.includes('adyar')) return '600020';
  if (vil.includes('velachery')) return '600042';
  if (vil.includes('anna nagar')) return '600040';
  if (vil.includes('secunderabad')) return '500003';
  if (vil.includes('charminar')) return '500002';
  if (vil.includes('khairatabad')) return '500004';
  if (vil.includes('gachibowli') || vil.includes('serilingampally')) return '500032';

  // 2. Mandal Level Pincodes
  if (man.includes('medikonduru')) return '522348';
  if (man.includes('kollipara')) return '522304';
  if (man.includes('tenali')) return '522201';
  if (man.includes('mangalagiri')) return '522503';
  if (man.includes('sriperumbudur')) return '602105';
  if (man.includes('kanchipuram')) return '631501';
  if (man.includes('kundrathur')) return '600069';
  if (man.includes('narasaraopet')) return '522601';
  if (man.includes('piduguralla')) return '522413';
  if (man.includes('sattenapalle')) return '522403';
  if (man.includes('secunderabad')) return '500003';
  if (man.includes('anamkond') || man.includes('hanamkonda') || man.includes('warangal')) return '506001';

  // 3. District Level Pincodes
  if (dist.includes('guntur')) return '522002';
  if (dist.includes('krishna') || dist.includes('vijayawada') || dist.includes('ntr')) return '520001';
  if (dist.includes('visakhapatnam')) return '530001';
  if (dist.includes('tirupati') || dist.includes('chittoor')) return '517501';
  if (dist.includes('kurnool')) return '518001';
  if (dist.includes('kadapa')) return '516001';
  if (dist.includes('anantapur')) return '515001';
  if (dist.includes('prakasam') || dist.includes('ongole')) return '523001';
  if (dist.includes('hyderabad')) return '500001';
  if (dist.includes('chennai')) return '600001';
  if (dist.includes('kanchipuram')) return '631501';
  if (dist.includes('coimbatore')) return '641001';
  if (dist.includes('madurai')) return '625001';
  if (dist.includes('salem')) return '636001';
  if (dist.includes('bengaluru')) return '560001';
  if (dist.includes('mysuru')) return '570001';
  if (dist.includes('mumbai')) return '400001';
  if (dist.includes('pune')) return '411001';
  if (dist.includes('delhi')) return '110001';
  if (dist.includes('lucknow')) return '226001';
  if (dist.includes('patna')) return '800001';
  if (dist.includes('kolkata')) return '700001';
  if (dist.includes('jaipur')) return '302001';
  if (dist.includes('ahmedabad')) return '380001';

  // 4. State Level Fallback Prefix
  if (st.includes('andhra')) return '522002';
  if (st.includes('telangana')) return '500001';
  if (st.includes('tamil')) return '600001';
  if (st.includes('karnataka')) return '560001';
  if (st.includes('maharashtra')) return '400001';
  if (st.includes('delhi')) return '110001';
  if (st.includes('pradesh')) return '226001';

  // Default Indian Pincode
  return '522002';
};

export const validatePincodeForState = (
  pincode: string,
  state: string
): { isValid: boolean; error?: string } => {
  const cleanPin = (pincode || '').replace(/\D/g, '').trim();

  // 1. Length check
  if (cleanPin.length !== 6) {
    return { isValid: false, error: 'PIN Code must be exactly 6 digits.' };
  }

  // 2. Reject dummy repetitive & sequential PIN codes
  const dummyCodes = [
    '000000', '111111', '222222', '333333', '444444',
    '555555', '666666', '777777', '888888', '999999',
    '123456', '654321', '012345', '987654', '123123'
  ];
  if (dummyCodes.includes(cleanPin)) {
    return { isValid: false, error: `"${cleanPin}" is a dummy test PIN code. Please enter a valid Indian postal PIN code.` };
  }

  // 3. Indian PIN codes never start with 0 or 9
  const firstDigit = cleanPin.charAt(0);
  if (firstDigit === '0' || firstDigit === '9') {
    return { isValid: false, error: `Invalid PIN Code "${cleanPin}". Indian postal PIN codes cannot start with 0 or 9.` };
  }

  const st = (state || '').toLowerCase().trim();
  const prefix = cleanPin.substring(0, 2);

  // 4. State-level 2-digit Postal Region Mapping
  const statePrefixes: Record<string, { prefixes: string[]; name: string }> = {
    'andhra': { prefixes: ['50', '51', '52', '53'], name: 'Andhra Pradesh (50-53)' },
    'telangana': { prefixes: ['50', '51', '52', '53'], name: 'Telangana (50-53)' },
    'tamil': { prefixes: ['60', '61', '62', '63', '64'], name: 'Tamil Nadu (60-64)' },
    'puducherry': { prefixes: ['60', '61', '62', '63', '64'], name: 'Puducherry (60-64)' },
    'karnataka': { prefixes: ['56', '57', '58', '59'], name: 'Karnataka (56-59)' },
    'kerala': { prefixes: ['67', '68', '69'], name: 'Kerala (67-69)' },
    'lakshadweep': { prefixes: ['67', '68', '69'], name: 'Lakshadweep (67-69)' },
    'maharashtra': { prefixes: ['40', '41', '42', '43', '44'], name: 'Maharashtra (40-44)' },
    'goa': { prefixes: ['40', '41', '42', '43', '44'], name: 'Goa (40-44)' },
    'gujarat': { prefixes: ['36', '37', '38', '39'], name: 'Gujarat (36-39)' },
    'daman': { prefixes: ['36', '37', '38', '39'], name: 'Daman & Diu / Dadra (36-39)' },
    'dadra': { prefixes: ['36', '37', '38', '39'], name: 'Dadra & Nagar Haveli (36-39)' },
    'madhya pradesh': { prefixes: ['45', '46', '47', '48'], name: 'Madhya Pradesh (45-48)' },
    'chhattisgarh': { prefixes: ['49'], name: 'Chhattisgarh (49xxx)' },
    'delhi': { prefixes: ['11'], name: 'Delhi (11xxxx)' },
    'haryana': { prefixes: ['12', '13'], name: 'Haryana (12-13)' },
    'punjab': { prefixes: ['14', '15'], name: 'Punjab (14-15)' },
    'chandigarh': { prefixes: ['16'], name: 'Chandigarh (16xxxx)' },
    'himachal': { prefixes: ['17'], name: 'Himachal Pradesh (17xxxx)' },
    'jammu': { prefixes: ['18', '19'], name: 'Jammu & Kashmir (18-19)' },
    'ladakh': { prefixes: ['18', '19'], name: 'Ladakh (18-19)' },
    'uttar pradesh': { prefixes: ['20', '21', '22', '23', '24', '25', '26', '27', '28'], name: 'Uttar Pradesh (20-28)' },
    'uttarakhand': { prefixes: ['24', '25', '26'], name: 'Uttarakhand (24-26)' },
    'rajasthan': { prefixes: ['30', '31', '32', '33', '34'], name: 'Rajasthan (30-34)' },
    'west bengal': { prefixes: ['70', '71', '72', '73', '74'], name: 'West Bengal (70-74)' },
    'andaman': { prefixes: ['74'], name: 'Andaman & Nicobar (74xxxx)' },
    'odisha': { prefixes: ['75', '76', '77'], name: 'Odisha (75-77)' },
    'assam': { prefixes: ['78'], name: 'Assam (78xxxx)' },
    'arunachal': { prefixes: ['79'], name: 'Arunachal Pradesh (79xxxx)' },
    'manipur': { prefixes: ['79'], name: 'Manipur (79xxxx)' },
    'meghalaya': { prefixes: ['79'], name: 'Meghalaya (79xxxx)' },
    'mizoram': { prefixes: ['79'], name: 'Mizoram (79xxxx)' },
    'nagaland': { prefixes: ['79'], name: 'Nagaland (79xxxx)' },
    'sikkim': { prefixes: ['73', '79'], name: 'Sikkim (73/79)' },
    'tripura': { prefixes: ['79'], name: 'Tripura (79xxxx)' },
    'bihar': { prefixes: ['80', '81', '82', '83', '84', '85'], name: 'Bihar (80-85)' },
    'jharkhand': { prefixes: ['80', '81', '82', '83', '84', '85'], name: 'Jharkhand (80-85)' },
  };

  for (const [key, config] of Object.entries(statePrefixes)) {
    if (st.includes(key)) {
      if (!config.prefixes.includes(prefix)) {
        return {
          isValid: false,
          error: `PIN Code "${cleanPin}" does not match ${state}. Postal PIN codes for ${config.name} start with ${config.prefixes.join(', ')}.`,
        };
      }
      return { isValid: true };
    }
  }

  return { isValid: true };
};


