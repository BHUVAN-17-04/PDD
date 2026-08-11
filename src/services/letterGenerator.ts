export interface LetterDetails {
  citizenName: string;
  citizenAddress?: string;
  state: string;
  district: string;
  mandal: string;
  village: string;
  landmark?: string;
  issueCategory: string;
  issueTitle: string;
  description: string;
  severity: string;
  latitude: number;
  longitude: number;
  recommendedDepartment: string;
  date?: string;
}

export const letterGenerator = {
  generateLetter: (details: LetterDetails, lang: string = 'en'): string => {
    const today = details.date || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
    const locationStr = `${details.village} Village, ${details.mandal} Mandal, ${details.district} District, ${details.state}`;

    if (lang === 'te') {
      return `తేదీ: ${today}

ఎవరికి:
బాధ్యతాయుతమైన అధికారి,
${details.recommendedDepartment},
${details.district} జిల్లా, ${details.state}.

నుండి:
${details.citizenName}
గ్రామం: ${details.village}, మండలం: ${details.mandal}
జిల్లా: ${details.district}, ${details.state}

విషయం: ${details.village} గ్రామంలో ${details.issueTitle} - తక్షణ చర్య తీసుకోవాలని మనవి.

అయ్యా / అమ్మా,

నేను ${details.village} గ్రామ నివాసిని. మా గ్రామంలో ఈ క్రింది ప్రజా సమస్య తీవ్ర ఇబ్బంది కలిగిస్తోందని మీ దృష్టికి తీసుకువస్తున్నాను.

సమస్య వివరాలు:
• సమస్య వర్గం: ${details.issueCategory}
• తీవ్రత: ${details.severity}
• ప్రదేశం: ${locationStr} ${details.landmark ? `(సమీప ల్యాండ్‌మార్క్: ${details.landmark})` : ''}
• GPS కోఆర్డినేట్లు: ${details.latitude.toFixed(4)}° N, ${details.longitude.toFixed(4)}° E

వివరణ:
${details.description || 'సదరు ప్రదేశంలో సమస్య చాలా తీవ్రంగా ఉండి ప్రజల రాకపోకలు మరియు భద్రతకు విఘాతం కలిగిస్తోంది.'}

కావున, పై పేర్కొన్న సమస్యను త్వరితగతిన పరిశీలించి, తగిన పరిష్కారం చూపవలసిందిగా కోరుతున్నాను.

భవదీయులు,
${details.citizenName}
(గ్రామస్థుడు/ప్రజలు)`;
    }

    if (lang === 'hi') {
      return `दिनांक: ${today}

सेवा में,
संबंधित अधिकारी,
${details.recommendedDepartment},
${details.district} जिला, ${details.state}।

प्रेषक:
${details.citizenName}
ग्राम: ${details.village}, मंडल: ${details.mandal}
जिला: ${details.district}, ${details.state}

विषय: ${details.village} में ${details.issueTitle} के संबंध में औपचारिक शिकायत।

महोदय / महोदया,

मैं ${details.village} का निवासी हूँ। मैं आपका ध्यान हमारे क्षेत्र की निम्नलिखित नागरिक समस्या की ओर आकर्षित करना चाहता हूँ:

समस्या विवरण:
• श्रेणी: ${details.issueCategory}
• गंभीरता: ${details.severity}
• स्थान: ${locationStr} ${details.landmark ? `(सीमाचिह्न: ${details.landmark})` : ''}
• GPS निर्देशांक: ${details.latitude.toFixed(4)}° N, ${details.longitude.toFixed(4)}° E

विवरण:
${details.description || 'कृपया इस नागरिक समस्या का तुरंत संज्ञान लें और त्वरित मरम्मत कार्य सुनिश्चित करें।'}

अतः आपसे नम्र निवेदन है कि समस्या का शीघ्र समाधान कराने की कृपा करें।

भवदीय,
${details.citizenName}`;
    }

    if (lang === 'ta') {
      return `தேதி: ${today}

பெறுநர்:
பொறுப்பு அதிகாரி,
${details.recommendedDepartment},
${details.district} மாவட்டம், ${details.state}.

அனுப்புநர்:
${details.citizenName}
கிராமம்: ${details.village}, ஒன்றியம்: ${details.mandal}
மாவட்டம்: ${details.district}, ${details.state}

பொருள்: ${details.village} கிராமத்தில் ${details.issueTitle} தொடர்பான புகார்.

ஐயா / அம்மா,

நான் ${details.village} கிராமத்தில் வசிக்கும் குடிமகன். எங்கள் பகுதியில் உள்ள பின்வரும் பொதுப் பிரச்சனை குறித்து உங்கள் கவனத்திற்கு கொண்டு வருகிறேன்:

பிரச்சனை விவரங்கள்:
• வகை: ${details.issueCategory}
• அவசர நிலை: ${details.severity}
• இடம்: ${locationStr} ${details.landmark ? `(அருகிலுள்ள இடம்: ${details.landmark})` : ''}
• GPS அமைவிடம்: ${details.latitude.toFixed(4)}° N, ${details.longitude.toFixed(4)}° E

விவரம்:
${details.description || 'இந்த பொது பிரச்சனையை உடனடியாக சீரமைக்க நடவடிக்கை எடுக்குமாறு கேட்டுக்கொள்கிறேன்.'}

எனவே, தயவுசெய்து இந்த விஷயத்தில் உடனடி நடவடிக்கை எடுக்குமாறு கேட்டுக்கொள்கிறேன்.

இப்படிக்கு,
${details.citizenName}`;
    }

    // Default English
    return `Date: ${today}

To:
The Concerned Official / Competent Authority,
${details.recommendedDepartment},
${details.district} District, ${details.state}.

From:
${details.citizenName}
${details.village} Village, ${details.mandal} Sub-District / Mandal,
${details.district} District, ${details.state}.

Subject: Formal Complaint regarding ${details.issueTitle} at ${details.village}.

Respected Sir / Madam,

I am a resident of ${details.village} village. I am writing to bring the following civic issue to your urgent attention for necessary inspection and grievance resolution:

ISSUE SUMMARY & LOCATION DETAILS:
• Category: ${details.issueCategory}
• Severity Level: ${details.severity}
• Location Hierarchy: ${locationStr}
• Landmark / Spot: ${details.landmark || 'Main Village Pathway'}
• Geo GPS Coordinates: ${details.latitude.toFixed(6)}° N, ${details.longitude.toFixed(6)}° E

PROBLEM DESCRIPTION:
${details.description || 'The specified civic infrastructure defect is creating inconvenience and potential safety hazards for local commuters and residents.'}

REMEDIAL ACTION REQUESTED:
I request the concerned officers of ${details.recommendedDepartment} to inspect the site at the earliest, initiate necessary repair/maintenance works, and resolve this public grievance.

Thanking you.

Yours faithfully,
${details.citizenName}
Resident Citizen, ${details.village}`;
  },
};
