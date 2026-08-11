import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { Complaint } from './complaintService';
import { UserProfile } from './authService';
import { t } from '../translations/i18n';

export const pdfService = {
  generateComplaintHTML: (complaint: Complaint, profile: UserProfile): string => {
    const formattedDate = new Date(complaint.created_at).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const isTelugu = profile.preferred_language === 'te';
    const isHindi = profile.preferred_language === 'hi';
    const isTamil = profile.preferred_language === 'ta';

    const direction = 'ltr';
    const recipientTitle = complaint.issue_category === 'Broken electric poles' || complaint.issue_category === 'Fallen electric wires'
      ? (isTelugu ? 'సహాయక अभियंता (AP Transco)' : isHindi ? 'सहायक अभियंता (बिजली विभाग)' : isTamil ? 'உதவி பொறியாளர் (மின்சார வாரியம்)' : 'Assistant Engineer, Electricity Department')
      : (isTelugu ? 'పంచాయతీ కార్యదర్శి' : isHindi ? 'पंचायत सचिव' : isTamil ? 'பஞ்சாயத்து செயலாளர்' : 'Panchayat Secretary');

    const salutation = isTelugu ? 'గౌరవనీయులైన అధికారి గారికి,' : isHindi ? 'आदरणीय महोदय / महोदया,' : isTamil ? 'மதிப்பிற்குரிய ஐயா / அம்மா,' : 'To the Concerned Authority,';
    
    // Construct HTML template with CSS for professional printing
    return `
      <!DOCTYPE html>
      <html lang="${profile.preferred_language}" dir="${direction}">
      <head>
        <meta charset="utf-8">
        <title>Complaint Reference: ${complaint.reference_number}</title>
        <style>
          body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            color: #333;
            line-height: 1.6;
            margin: 40px;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #2e7d32;
            padding-bottom: 10px;
            margin-bottom: 25px;
          }
          .header h1 {
            color: #2e7d32;
            margin: 0;
            font-size: 24px;
            text-transform: uppercase;
          }
          .header p {
            margin: 5px 0 0 0;
            color: #666;
            font-size: 14px;
          }
          .meta-info {
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
            font-size: 13px;
          }
          .recipient-block {
            margin-bottom: 25px;
            font-weight: 500;
          }
          .subject {
            font-weight: bold;
            text-decoration: underline;
            margin-bottom: 25px;
            text-transform: uppercase;
            color: #1b5e20;
          }
          .letter-body {
            text-align: justify;
            margin-bottom: 30px;
          }
          .info-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
            font-size: 13px;
          }
          .info-table th, .info-table td {
            border: 1px solid #ddd;
            padding: 8px 12px;
            text-align: left;
          }
          .info-table th {
            background-color: #f1f8e9;
            color: #2e7d32;
            width: 35%;
          }
          .image-preview {
            max-width: 300px;
            max-height: 200px;
            border: 1px solid #ccc;
            border-radius: 4px;
            margin: 15px 0;
            display: block;
          }
          .footer-sign {
            float: right;
            text-align: right;
            margin-top: 40px;
          }
          .footer-sign p {
            margin: 4px 0;
          }
          .badge {
            display: inline-block;
            padding: 3px 8px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: bold;
            text-transform: uppercase;
          }
          .badge-critical { background-color: #ffebee; color: #c62828; }
          .badge-high { background-color: #fff3e0; color: #ef6c00; }
          .badge-medium { background-color: #e8f5e9; color: #2e7d32; }
          .badge-low { background-color: #e3f2fd; color: #1565c0; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>GrammApp - Complaint Letter</h1>
          <p>${t('onboarding.slide3Title')}</p>
        </div>
        
        <div class="meta-info">
          <div><strong>Ref No:</strong> ${complaint.reference_number}</div>
          <div><strong>Date:</strong> ${formattedDate}</div>
        </div>

        <div class="recipient-block">
          <p>To,</p>
          <p><strong>The ${recipientTitle}</strong></p>
          <p>${complaint.village} Gram Panchayat Office</p>
          <p>${complaint.mandal} Mandal, ${complaint.district} District</p>
          <p>${complaint.state} - ${complaint.pincode}</p>
        </div>

        <div class="subject">
          Subject: Complaint regarding ${complaint.issue_category.toLowerCase()} near ${complaint.landmark || 'Village Area'}
        </div>

        <p>${salutation}</p>

        <div class="letter-body">
          <p>
            I, <strong>${profile.full_name}</strong>, a resident of House/Street: <em>${profile.address_line}, ${profile.village}, ${profile.district} District</em>, would like to draw your immediate attention to a serious public infrastructure issue in our locality.
          </p>
          <p>
            The issue pertains to <strong>${complaint.issue_category}</strong>, which has been identified at the location specified below. The estimated severity of this issue is <strong>${complaint.severity}</strong>. It poses potential hazards including vehicle damage, pedestrian accident risks, and public inconvenience.
          </p>
          <p>
            I request the concerned authorities to inspect this location at the earliest convenience and execute the necessary repairs/maintenance to ensure public safety.
          </p>
        </div>

        <table class="info-table">
          <tr>
            <th>Issue Category</th>
            <td>${complaint.issue_category}</td>
          </tr>
          <tr>
            <th>Severity Level</th>
            <td><span class="badge badge-${complaint.severity.toLowerCase()}">${complaint.severity}</span></td>
          </tr>
          <tr>
            <th>Exact Village Location</th>
            <td>${complaint.address_text || complaint.village}</td>
          </tr>
          <tr>
            <th>Landmark</th>
            <td>${complaint.landmark || 'Not Specified'}</td>
          </tr>
          <tr>
            <th>GPS Coordinates</th>
            <td>Latitude: ${complaint.latitude}, Longitude: ${complaint.longitude}</td>
          </tr>
          <tr>
            <th>Reporter Name</th>
            <td>${profile.full_name}</td>
          </tr>
          <tr>
            <th>Reporter Email</th>
            <td>${profile.email || ''}</td>
          </tr>
        </table>

        ${complaint.media && complaint.media[0] ? `
          <h3>Evidence Attachment:</h3>
          <img class="image-preview" src="${complaint.media[0].file_url}" alt="Complaint Image" />
        ` : ''}

        <div class="footer-sign">
          <p>Yours faithfully,</p>
          <br/>
          <p><strong>${profile.full_name}</strong></p>
          <p>Email: ${profile.email || ''}</p>
        </div>
      </body>
      </html>
    `;
  },

  generatePDF: async (complaint: Complaint, profile: UserProfile): Promise<{ uri: string }> => {
    const html = pdfService.generateComplaintHTML(complaint, profile);
    const { uri } = await Print.printToFileAsync({ html });
    return { uri };
  },

  sharePDF: async (pdfUri: string, refNumber: string): Promise<boolean> => {
    if (Platform.OS === 'web') {
      // For web, open print dialog or download file
      window.open(pdfUri, '_blank');
      return true;
    }
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      alert('Sharing is not supported on this device');
      return false;
    }
    await Sharing.shareAsync(pdfUri, {
      mimeType: 'application/pdf',
      dialogTitle: `Share Complaint PDF ${refNumber}`,
      UTI: 'com.adobe.pdf',
    });
    return true;
  },
};
