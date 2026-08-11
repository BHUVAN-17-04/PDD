import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  Pressable,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  useColorScheme,
  Platform,
  TextInput,
  Linking,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/InputField';
import { Badge } from '../../components/ui/Badge';
import { locationService, LocationDetails } from '../../services/locationService';
import { aiService, AIAnalysisResult, SUPPORTED_CATEGORIES } from '../../services/aiService';
import { pdfService } from '../../services/pdfService';
import { complaintService, Complaint } from '../../services/complaintService';
import { portalService, GovernmentPortal } from '../../services/portalService';
import { departmentRoutingService, RoutingResult } from '../../services/departmentRoutingService';
import { verificationEngine, DuplicateCheckResult, VerificationResult } from '../../services/verificationEngine';
import { letterGenerator } from '../../services/letterGenerator';
import { t } from '../../translations/i18n';

export default function ReportScreen() {
  const { profile, addNotification, refreshDrafts, language } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  // Wizard state step: 0 to 10
  const [step, setStep] = useState(0);

  // Form state
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'Image' | 'Video'>('Image');
  const [userDescription, setUserDescription] = useState('');

  // Location state
  const [coords, setCoords] = useState({ latitude: 16.3067, longitude: 80.4365 });
  const [locationDetails, setLocationDetails] = useState<LocationDetails | null>(null);
  const [stateName, setStateName] = useState('Andhra Pradesh');
  const [districtName, setDistrictName] = useState('Guntur');
  const [mandalName, setMandalName] = useState('Medikonduru');
  const [villageName, setVillageName] = useState('Korrapadu');
  const [customVillage, setCustomVillage] = useState('');
  const [isCustomVillage, setIsCustomVillage] = useState(false);
  const [landmark, setLandmark] = useState('');
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [manualLocationMode, setManualLocationMode] = useState(false);

  // Lists for dropdowns
  const [statesList, setStatesList] = useState<string[]>([]);
  const [districtsList, setDistrictsList] = useState<string[]>([]);
  const [mandalsList, setMandalsList] = useState<string[]>([]);
  const [villagesList, setVillagesList] = useState<string[]>([]);

  // AI & Verification state
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [duplicateCheck, setDuplicateCheck] = useState<DuplicateCheckResult>({ isDuplicate: false });

  // Custom Category & Severity Overrides
  const [selectedCategory, setSelectedCategory] = useState('Potholes');
  const [selectedSeverity, setSelectedSeverity] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('High');

  // Routing & Portal recommendation state
  const [routingResult, setRoutingResult] = useState<RoutingResult | null>(null);

  // Letter & Language State
  const [letterLanguage, setLetterLanguage] = useState<'en' | 'te' | 'hi' | 'ta'>('en');
  const [generatedLetter, setGeneratedLetter] = useState('');
  const [isEditingLetter, setIsEditingLetter] = useState(false);

  // Review screen confirmation state
  const [confirmAccurate, setConfirmAccurate] = useState(false);

  // Government Submission & Reference ID State
  const [didSubmitGovt, setDidSubmitGovt] = useState<boolean | null>(null);
  const [govRefIdInput, setGovRefIdInput] = useState('');
  const [createdComplaintId, setCreatedComplaintId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Camera modal state
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraStream, setCameraStream] = useState<any>(null);

  // Load States on mount
  useEffect(() => {
    locationService.getStates().then(setStatesList);
  }, []);

  // Sync districts when state changes
  useEffect(() => {
    if (stateName) {
      locationService.getDistricts(stateName).then(setDistrictsList);
    }
  }, [stateName]);

  // Sync mandals when district changes
  useEffect(() => {
    if (stateName && districtName) {
      locationService.getMandals(stateName, districtName).then(setMandalsList);
    }
  }, [stateName, districtName]);

  // Sync villages when mandal changes
  useEffect(() => {
    if (stateName && districtName && mandalName) {
      locationService.getVillages(stateName, districtName, mandalName).then((vList) => {
        setVillagesList([...vList, 'Other / Add Custom Village']);
      });
    }
  }, [stateName, districtName, mandalName]);

  // Auto-geocode exact GPS coordinates when user selects or enters location
  useEffect(() => {
    const targetVillage = isCustomVillage ? customVillage : villageName;
    if (stateName && districtName) {
      locationService.geocodeLocation(targetVillage, mandalName, districtName, stateName).then((geo) => {
        if (geo && geo.latitude && geo.longitude) {
          setCoords({ latitude: geo.latitude, longitude: geo.longitude });
        }
      });
    }
  }, [stateName, districtName, mandalName, villageName, customVillage, isCustomVillage]);

  // Request GPS Location
  const requestGpsLocation = async () => {
    setLoadingLocation(true);
    try {
      const loc = await locationService.getCurrentLocation();
      setCoords({ latitude: loc.latitude || 16.3067, longitude: loc.longitude || 80.4365 });
      setLocationDetails(loc);
      if (loc.state) setStateName(loc.state);
      if (loc.district) setDistrictName(loc.district);
      if (loc.mandal) setMandalName(loc.mandal);
      if (loc.village) setVillageName(loc.village);
      if (loc.landmark) setLandmark(loc.landmark);
    } catch (_) {
    } finally {
      setLoadingLocation(false);
    }
  };

  // Handle Photo Taking
  const handleTakePhoto = async () => {
    try {
      if (Platform.OS === 'web') {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        setCameraStream(stream);
        setShowCameraModal(true);
        return;
      }

      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        alert('Camera permission is required to capture photos.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setMediaUri(result.assets[0].uri);
        setMediaType('Image');
      }
    } catch (err: any) {
      alert('Could not access camera on your device.');
    }
  };

  const handleUploadPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('Photo library access is required.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setMediaUri(result.assets[0].uri);
      setMediaType(result.assets[0].type === 'video' ? 'Video' : 'Image');
    }
  };

  // Run AI Analysis & Suspicious Verification
  const runAiAnalysis = async (imgUri: string) => {
    setAnalyzingAi(true);
    try {
      const result = await aiService.analyzeImage(imgUri, userDescription, language || 'en');
      setAiResult(result);
      if (result.issue_category) setSelectedCategory(result.issue_category);
      if (result.severity) setSelectedSeverity(result.severity);

      // Check Verification Layer
      const vRes = verificationEngine.verifyComplaint(
        result.confidence_score,
        result.image_quality,
        !!coords.latitude,
        userDescription.length,
        false
      );
      setVerificationResult(vRes);
    } catch (err) {
      console.warn('AI analysis error:', err);
    } finally {
      setAnalyzingAi(false);
    }
  };

  // Run Duplicate Complaint Check
  const runDuplicateCheck = async () => {
    const allComplaints = await complaintService.getAllComplaints();
    const dupRes = verificationEngine.checkDuplicate(
      coords.latitude,
      coords.longitude,
      selectedCategory,
      allComplaints
    );
    setDuplicateCheck(dupRes);
    return dupRes;
  };

  // Run Department Routing Engine
  const runDepartmentRouting = async () => {
    const finalVillage = isCustomVillage ? customVillage : villageName;
    const routing = await departmentRoutingService.routeComplaint(
      stateName,
      districtName,
      mandalName,
      finalVillage,
      selectedCategory
    );
    setRoutingResult(routing);
    return routing;
  };

  // Regenerate Formal Letter
  const regenerateLetter = (langCode: 'en' | 'te' | 'hi' | 'ta') => {
    setLetterLanguage(langCode);
    const finalVillage = isCustomVillage ? customVillage : villageName;
    const letter = letterGenerator.generateLetter(
      {
        citizenName: profile?.full_name || 'Citizen Resident',
        citizenAddress: profile?.address_line,
        state: stateName,
        district: districtName,
        mandal: mandalName,
        village: finalVillage,
        landmark,
        issueCategory: selectedCategory,
        issueTitle: aiResult?.issue_title || `${selectedCategory} at ${finalVillage}`,
        description: userDescription || aiResult?.description || '',
        severity: selectedSeverity,
        latitude: coords.latitude,
        longitude: coords.longitude,
        recommendedDepartment: routingResult?.responsible_department || 'Concerned Authority',
      },
      langCode
    );
    setGeneratedLetter(letter);
  };

  // Progress through steps
  const handleProceedFromMedia = () => {
    if (!mediaUri) {
      alert('Please capture or upload an issue photo to proceed.');
      return;
    }
    requestGpsLocation();
    setStep(1); // GPS & Location Selection
  };

  const handleProceedFromLocation = async () => {
    const finalVillage = isCustomVillage ? customVillage : villageName;
    if (!finalVillage || !mandalName || !districtName || !stateName) {
      alert('Please complete the state, district, mandal, and village details.');
      return;
    }
    setStep(2); // AI Classifier
    if (mediaUri) {
      await runAiAnalysis(mediaUri);
    }
  };

  const handleProceedFromAiResult = async () => {
    const dup = await runDuplicateCheck();
    if (dup.isDuplicate) {
      setStep(3); // Duplicate warning screen
    } else {
      await runDepartmentRouting();
      regenerateLetter(letterLanguage);
      setStep(4); // Department & Portal Recommendation
    }
  };

  const handleProceedFromDuplicateWarning = async () => {
    await runDepartmentRouting();
    regenerateLetter(letterLanguage);
    setStep(4); // Department & Portal Recommendation
  };

  const handleProceedFromRouting = () => {
    regenerateLetter(letterLanguage);
    setStep(5); // Letter Generator & Preview
  };

  const handleProceedFromLetter = () => {
    setStep(6); // Citizen Review Screen
  };

  const handleProceedFromReview = async () => {
    if (!confirmAccurate) {
      alert('Please confirm that the information provided is accurate before continuing.');
      return;
    }
    setSubmitting(true);
    const finalVillage = isCustomVillage ? customVillage : villageName;

    // Create Draft/Submitted record in GrammApp DB
    const newComp = await complaintService.createComplaint(
      {
        title: aiResult?.issue_title || `${selectedCategory} in ${finalVillage}`,
        issue_category: selectedCategory,
        description: userDescription || aiResult?.description || '',
        severity: selectedSeverity,
        confidence_score: aiResult?.confidence_score || 90,
        status: 'READY_FOR_SUBMISSION',
        state: stateName,
        district: districtName,
        mandal: mandalName,
        village: finalVillage,
        landmark,
        latitude: coords.latitude,
        longitude: coords.longitude,
        recommended_department: routingResult?.responsible_department,
        generated_letter: generatedLetter,
      },
      [{ uri: mediaUri!, type: mediaType }]
    );

    setCreatedComplaintId(newComp.id);
    setSubmitting(false);
    setStep(7); // Redirect to Government Website Notice Screen
  };

  const handleOpenGovWebsite = async () => {
    const url = routingResult?.portal_url || 'https://pgportal.gov.in/';
    try {
      if (Platform.OS === 'web') {
        window.open(url, '_blank');
      } else {
        await WebBrowser.openBrowserAsync(url);
      }
    } catch (_) {
      Linking.openURL(url);
    }
    if (createdComplaintId) {
      complaintService.updateStatusByCitizen(createdComplaintId, 'PORTAL_OPENED');
    }
    setStep(8); // Post-Submission Inquiry Screen
  };

  const handleSaveRefId = async () => {
    if (!govRefIdInput.trim()) {
      alert('Please enter the official Government Reference Number provided after submitting.');
      return;
    }
    if (createdComplaintId) {
      await complaintService.addGovernmentReferenceId(createdComplaintId, govRefIdInput.trim());
      addNotification(
        'Reference ID Saved!',
        `Government Reference ID ${govRefIdInput.trim()} linked successfully.`,
        'Status Changed',
        createdComplaintId
      );
      refreshDrafts();
    }
    setStep(10); // Success / Tracking Link Screen
  };

  const handleCopyLetter = () => {
    if (Platform.OS === 'web' && navigator.clipboard) {
      navigator.clipboard.writeText(generatedLetter);
      alert('Formal Complaint Letter copied to clipboard!');
    } else {
      alert('Formal Complaint Letter prepared. Highlight text to copy.');
    }
  };

  const handleDownloadPdf = async () => {
    try {
      const dummyComplaint: Complaint = {
        id: createdComplaintId || 'DRAFT',
        reference_number: 'GRM-2026-TEMP',
        title: selectedCategory,
        issue_category: selectedCategory,
        severity: selectedSeverity,
        status: 'READY_FOR_SUBMISSION',
        state: stateName,
        district: districtName,
        mandal: mandalName,
        village: isCustomVillage ? customVillage : villageName,
        pincode: '522509',
        landmark,
        latitude: coords.latitude,
        longitude: coords.longitude,
        generated_letter: generatedLetter,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        user_id: profile?.id || '',
      };
      const userProfile: any = profile || {
        id: 'mock-user',
        full_name: 'Resident Citizen',
        mobile_number: '9876543210',
        email: 'citizen@grammapp.in',
        address_line: 'Main Village Road',
        state: stateName,
        district: districtName,
        mandal: mandalName,
        village: isCustomVillage ? customVillage : villageName,
        pincode: '522509',
        preferred_language: 'te',
      };
      const pdf = await pdfService.generatePDF(dummyComplaint, userProfile);
      await pdfService.sharePDF(pdf.uri, dummyComplaint.reference_number);
    } catch (e) {
      alert('Could not download PDF. Text is copied to clipboard.');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header Wizard Indicator */}
      <View style={[styles.wizardHeader, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <View style={styles.wizardHeaderTop}>
          <Pressable onPress={() => (step > 0 ? setStep(step - 1) : router.back())} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={[styles.wizardTitle, { color: colors.text }]}>📸 GrammApp Civic Reporting</Text>
          <Text style={{ fontSize: 12, fontWeight: 'bold', color: colors.primary }}>Step {step + 1} of 10</Text>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${((step + 1) / 10) * 100}%`, backgroundColor: colors.primary }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* STEP 0: MEDIA CAPTURE */}
        {step === 0 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>📸 Step 1: Capture or Upload Photo</Text>
            <Text style={[styles.stepSubtext, { color: colors.textSecondary }]}>
              Take a clear photograph of the damaged road, pothole, street light, garbage, or civic issue.
            </Text>

            {mediaUri ? (
              <View style={styles.previewContainer}>
                <Image source={{ uri: mediaUri }} style={styles.mediaPreview} />
                <Pressable onPress={() => setMediaUri(null)} style={styles.removeMediaBtn}>
                  <Ionicons name="close-circle" size={28} color="#EF4444" />
                </Pressable>
              </View>
            ) : (
              <View style={styles.mediaActionsRow}>
                <Pressable onPress={handleTakePhoto} style={[styles.mediaTile, { backgroundColor: '#1E3A8A', borderColor: '#3B82F6' }]}>
                  <Ionicons name="camera" size={38} color="#FFF" />
                  <Text style={styles.mediaTileTitle}>Take Live Photo</Text>
                  <Text style={styles.mediaTileSub}>Use device camera</Text>
                </Pressable>

                <Pressable onPress={handleUploadPhoto} style={[styles.mediaTile, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                  <Ionicons name="images" size={38} color={colors.primary} />
                  <Text style={[styles.mediaTileTitle, { color: colors.text }]}>Upload Photo</Text>
                  <Text style={[styles.mediaTileSub, { color: colors.textSecondary }]}>Choose from gallery</Text>
                </Pressable>
              </View>
            )}

            <InputField
              label="Voice Description / Notes (Optional)"
              placeholder="Describe the issue in your own words (e.g. Near village school main gate)..."
              value={userDescription}
              onChangeText={setUserDescription}
              multiline
              numberOfLines={3}
            />

            <Button
              title="📍 CONTINUE TO LOCATION CAPTURE"
              onPress={handleProceedFromMedia}
              style={{ marginTop: Spacing.four }}
            />
          </View>
        )}

        {/* STEP 1: GPS & LOCATION SELECTION */}
        {step === 1 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>📍 Step 2: Location Detection</Text>
            <Text style={[styles.stepSubtext, { color: colors.textSecondary }]}>
              Hierarchy: State → District → Mandal / Sub-District → Village / Ward.
            </Text>

            <View style={styles.gpsRow}>
              <Button
                title={loadingLocation ? 'Fetching GPS...' : '🎯 Use Current GPS Location'}
                onPress={requestGpsLocation}
                variant="outline"
                style={{ flex: 1, marginRight: Spacing.two }}
              />
              <Button
                title={manualLocationMode ? 'Close Manual' : '✏️ Edit Manually'}
                onPress={() => setManualLocationMode(!manualLocationMode)}
                variant="secondary"
              />
            </View>

            <View style={[styles.locationBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Text style={[styles.locationBoxTitle, { color: colors.primary }]}>
                <Ionicons name="location" size={18} color={colors.primary} /> Captured Location Hierarchy
              </Text>
              <Text style={[styles.locationItemText, { color: colors.text }]}>
                • State: <Text style={{ fontWeight: 'bold' }}>{stateName}</Text>
              </Text>
              <Text style={[styles.locationItemText, { color: colors.text }]}>
                • District: <Text style={{ fontWeight: 'bold' }}>{districtName}</Text>
              </Text>
              <Text style={[styles.locationItemText, { color: colors.text }]}>
                • Mandal: <Text style={{ fontWeight: 'bold' }}>{mandalName}</Text>
              </Text>
              <Text style={[styles.locationItemText, { color: colors.text }]}>
                • Village: <Text style={{ fontWeight: 'bold' }}>{isCustomVillage ? customVillage : villageName}</Text>
              </Text>
              <Text style={[styles.locationItemText, { color: colors.textSecondary }]}>
                • GPS Coords: {coords.latitude.toFixed(5)}° N, {coords.longitude.toFixed(5)}° E
              </Text>
            </View>

            {manualLocationMode && (
              <View style={styles.manualForm}>
                <InputField label="State" value={stateName} onChangeText={setStateName} placeholder="State Name" />
                <InputField label="District" value={districtName} onChangeText={setDistrictName} placeholder="District Name" />
                <InputField label="Mandal / Sub-District" value={mandalName} onChangeText={setMandalName} placeholder="Mandal Name" />
                
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Select Village</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.two }}>
                  {villagesList.map((v, idx) => (
                    <Pressable
                      key={idx}
                      onPress={() => {
                        if (v.includes('Other')) {
                          setIsCustomVillage(true);
                        } else {
                          setIsCustomVillage(false);
                          setVillageName(v);
                        }
                      }}
                      style={[
                        styles.chipBtn,
                        (villageName === v || (v.includes('Other') && isCustomVillage)) && { backgroundColor: colors.primary },
                      ]}>
                      <Text style={{ color: '#FFF', fontWeight: '600' }}>{v}</Text>
                    </Pressable>
                  ))}
                </ScrollView>

                {isCustomVillage && (
                  <InputField
                    label="Custom Village Name"
                    value={customVillage}
                    onChangeText={setCustomVillage}
                    placeholder="Enter Custom Village Name..."
                  />
                )}
              </View>
            )}

            <InputField
              label="Landmark / Spot Description"
              value={landmark}
              onChangeText={setLandmark}
              placeholder="e.g. Near Water Tank, Opposite Govt School"
            />

            <Button title="🤖 RUN AI ISSUE ANALYSIS" onPress={handleProceedFromLocation} style={{ marginTop: Spacing.four }} />
          </View>
        )}

        {/* STEP 2: AI VISION CLASSIFIER & CONFIDENCE CHECK */}
        {step === 2 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>🤖 Step 3: AI Issue Analysis</Text>

            {analyzingAi ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loaderText, { color: colors.text }]}>Analyzing image features using AI Vision...</Text>
              </View>
            ) : (
              <View>
                {/* Confidence Banner */}
                {verificationResult && (
                  <View
                    style={[
                      styles.confidenceBanner,
                      verificationResult.state === 'HIGH_CONFIDENCE' && { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: '#10B981' },
                      verificationResult.state === 'MEDIUM_CONFIDENCE' && { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: '#F59E0B' },
                      verificationResult.state === 'LOW_CONFIDENCE' && { backgroundColor: 'rgba(239, 68, 68, 0.15)', borderColor: '#EF4444' },
                    ]}>
                    <Text style={styles.bannerTitle}>
                      {verificationResult.state === 'HIGH_CONFIDENCE' ? '✅ HIGH CONFIDENCE (>= 90%)' : verificationResult.state === 'MEDIUM_CONFIDENCE' ? '⚠️ MEDIUM CONFIDENCE (60-89%)' : '🚨 LOW CONFIDENCE (< 60%)'}
                    </Text>
                    <Text style={[styles.bannerBody, { color: colors.text }]}>{verificationResult.bannerMessage}</Text>
                  </View>
                )}

                {/* Structured AI Analysis Output */}
                <View style={[styles.aiResultBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                  <Text style={[styles.aiResultTitle, { color: colors.text }]}>
                    📌 Detected Issue: <Text style={{ color: colors.primary }}>{selectedCategory}</Text>
                  </Text>
                  <Text style={[styles.aiResultDesc, { color: colors.textSecondary }]}>
                    {aiResult?.description || 'Issue detected from photo.'}
                  </Text>

                  <View style={styles.badgeRow}>
                    <Badge type="severity" value={selectedSeverity} />
                    <Badge type="status" value={selectedSeverity === 'Critical' ? 'Critical' : 'Submitted'} />
                  </View>

                  <Text style={[styles.sectionSubtitle, { color: colors.text }]}>Visible Risk Factors:</Text>
                  {(aiResult?.possible_risks || ['Vehicle accident risk', 'Pedestrian hazard']).map((risk, i) => (
                    <Text key={i} style={[styles.bulletItem, { color: colors.textSecondary }]}>• {risk}</Text>
                  ))}
                </View>

                {/* Allow Citizen to Select Category manually from all 18 supported */}
                <Text style={[styles.fieldLabel, { color: colors.text, marginTop: Spacing.three }]}>
                  Correct Category (18 Supported)
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.three }}>
                  {SUPPORTED_CATEGORIES.map((cat, idx) => (
                    <Pressable
                      key={idx}
                      onPress={() => setSelectedCategory(cat)}
                      style={[styles.chipBtn, selectedCategory === cat && { backgroundColor: colors.primary }]}>
                      <Text style={{ color: '#FFF', fontWeight: '600' }}>{cat}</Text>
                    </Pressable>
                  ))}
                </ScrollView>

                <Button title="🔍 CHECK FOR DUPLICATE COMPLAINTS" onPress={handleProceedFromAiResult} style={{ marginTop: Spacing.three }} />
              </View>
            )}
          </View>
        )}

        {/* STEP 3: DUPLICATE COMPLAINT WARNING */}
        {step === 3 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>🔍 Step 4: Duplicate Check</Text>

            <View style={[styles.warningBox, { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: '#F59E0B' }]}>
              <Ionicons name="warning" size={28} color="#F59E0B" />
              <Text style={[styles.warningBoxTitle, { color: colors.text }]}>
                A similar complaint has already been reported near this location.
              </Text>

              {duplicateCheck.existingComplaint && (
                <View style={styles.dupDetails}>
                  <Text style={[styles.dupText, { color: colors.text }]}>
                    Existing Complaint ID: <Text style={{ fontWeight: 'bold' }}>{duplicateCheck.existingComplaint.reference_number}</Text>
                  </Text>
                  <Text style={[styles.dupText, { color: colors.text }]}>
                    Issue: {duplicateCheck.existingComplaint.title}
                  </Text>
                  <Text style={[styles.dupText, { color: colors.text }]}>
                    Distance: {duplicateCheck.distanceMeters || 35} meters
                  </Text>
                  <Text style={[styles.dupText, { color: colors.text }]}>
                    Status: {duplicateCheck.existingComplaint.status}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.dupActionRow}>
              <Button
                title="🤝 Support Existing Complaint"
                onPress={() => {
                  if (duplicateCheck.existingComplaint?.id) {
                    complaintService.supportComplaint(duplicateCheck.existingComplaint.id);
                    alert('You have supported this existing complaint!');
                    router.push(`/(tabs)/complaints` as any);
                  }
                }}
                variant="outline"
                style={{ flex: 1, marginRight: Spacing.two }}
              />
              <Button
                title="📝 Create New Complaint Anyway"
                onPress={handleProceedFromDuplicateWarning}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        )}

        {/* STEP 4: DEPARTMENT & PORTAL ROUTING */}
        {step === 4 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>🏛️ Step 5: Department & Portal Routing</Text>

            {routingResult && (
              <View style={[styles.routingBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                <Text style={[styles.routingLabel, { color: colors.textSecondary }]}>Responsible Authority:</Text>
                <Text style={[styles.routingValue, { color: colors.primary }]}>{routingResult.responsible_department}</Text>

                <Text style={[styles.routingLabel, { color: colors.textSecondary, marginTop: Spacing.two }]}>Official Government Portal:</Text>
                <Text style={[styles.routingValue, { color: colors.text }]}>{routingResult.government_portal}</Text>

                <Text style={[styles.routingLabel, { color: colors.textSecondary, marginTop: Spacing.two }]}>Official Portal Web Address:</Text>
                <Text style={[styles.urlText, { color: '#3B82F6' }]}>{routingResult.portal_url}</Text>

                <Text style={[styles.routingLabel, { color: colors.textSecondary, marginTop: Spacing.two }]}>Submission Instructions:</Text>
                <Text style={[styles.instructionsText, { color: colors.text }]}>{routingResult.submission_instructions}</Text>
              </View>
            )}

            <Button title="📝 GENERATE FORMAL COMPLAINT LETTER" onPress={handleProceedFromRouting} style={{ marginTop: Spacing.four }} />
          </View>
        )}

        {/* STEP 5: COMPLAINT LETTER GENERATION */}
        {step === 5 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>📝 Step 6: Formal Complaint Generation</Text>
            <Text style={[styles.stepSubtext, { color: colors.textSecondary }]}>
              GrammApp formats a formal, professional petition for you to copy and submit on the official government website.
            </Text>

            {/* Language Switcher */}
            <View style={styles.langBar}>
              <Text style={[styles.langBarLabel, { color: colors.text }]}>Select Language:</Text>
              {(['en', 'te', 'hi', 'ta'] as const).map((l) => (
                <Pressable
                  key={l}
                  onPress={() => regenerateLetter(l)}
                  style={[styles.langChip, letterLanguage === l && { backgroundColor: colors.primary }]}>
                  <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 12 }}>
                    {l === 'en' ? 'English' : l === 'te' ? 'తెలుగు' : l === 'hi' ? 'हिंदी' : 'தமிழ்'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={[styles.letterContainer, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              {isEditingLetter ? (
                <TextInput
                  value={generatedLetter}
                  onChangeText={setGeneratedLetter}
                  multiline
                  style={[styles.letterInput, { color: colors.text }]}
                />
              ) : (
                <Text style={[styles.letterText, { color: colors.text }]}>{generatedLetter}</Text>
              )}
            </View>

            <View style={styles.letterActionsRow}>
              <Pressable onPress={handleCopyLetter} style={styles.letterActionBtn}>
                <Ionicons name="copy-outline" size={18} color={colors.primary} />
                <Text style={[styles.letterActionText, { color: colors.primary }]}>Copy Text</Text>
              </Pressable>

              <Pressable onPress={() => setIsEditingLetter(!isEditingLetter)} style={styles.letterActionBtn}>
                <Ionicons name="create-outline" size={18} color={colors.primary} />
                <Text style={[styles.letterActionText, { color: colors.primary }]}>
                  {isEditingLetter ? 'Save Edit' : 'Edit Letter'}
                </Text>
              </Pressable>

              <Pressable onPress={handleDownloadPdf} style={styles.letterActionBtn}>
                <Ionicons name="document-text-outline" size={18} color={colors.primary} />
                <Text style={[styles.letterActionText, { color: colors.primary }]}>PDF Download</Text>
              </Pressable>
            </View>

            <Button title="📋 REVIEW YOUR COMPLAINT" onPress={handleProceedFromLetter} style={{ marginTop: Spacing.four }} />
          </View>
        )}

        {/* STEP 6: CITIZEN REVIEW SCREEN */}
        {step === 6 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>━━━━━━━━━━━━━━━━━━━━━━━━</Text>
            <Text style={[styles.stepHeading, { color: colors.text }]}>REVIEW YOUR COMPLAINT</Text>
            <Text style={[styles.stepHeading, { color: colors.text }]}>━━━━━━━━━━━━━━━━━━━━━━━━</Text>

            <View style={[styles.reviewSummaryBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Text style={[styles.reviewRowText, { color: colors.text }]}>
                Issue: <Text style={{ fontWeight: 'bold' }}>{aiResult?.issue_title || selectedCategory}</Text>
              </Text>
              <Text style={[styles.reviewRowText, { color: colors.text }]}>
                Category: <Text style={{ fontWeight: 'bold' }}>{selectedCategory}</Text>
              </Text>
              <Text style={[styles.reviewRowText, { color: colors.text }]}>
                Severity: <Text style={{ fontWeight: 'bold' }}>{selectedSeverity}</Text>
              </Text>
              <Text style={[styles.reviewRowText, { color: colors.text }]}>
                Location: <Text style={{ fontWeight: 'bold' }}>{isCustomVillage ? customVillage : villageName}, {mandalName} Mandal, {districtName} District, {stateName}</Text>
              </Text>
              <Text style={[styles.reviewRowText, { color: colors.text }]}>
                Responsible Authority: <Text style={{ fontWeight: 'bold' }}>{routingResult?.responsible_department}</Text>
              </Text>
              <Text style={[styles.reviewRowText, { color: colors.text }]}>
                Government Portal: <Text style={{ fontWeight: 'bold' }}>{routingResult?.government_portal}</Text>
              </Text>
            </View>

            {/* Mandatory Checkbox */}
            <Pressable onPress={() => setConfirmAccurate(!confirmAccurate)} style={styles.checkboxRow}>
              <Ionicons
                name={confirmAccurate ? 'checkbox' : 'square-outline'}
                size={24}
                color={confirmAccurate ? colors.primary : colors.textSecondary}
              />
              <Text style={[styles.checkboxLabel, { color: colors.text }]}>
                I confirm that the information provided is accurate.
              </Text>
            </Pressable>

            <Button
              title={submitting ? 'Preparing...' : '🏛️ CONTINUE TO GOVERNMENT PORTAL'}
              onPress={handleProceedFromReview}
              disabled={submitting || !confirmAccurate}
              style={{ marginTop: Spacing.four }}
            />
          </View>
        )}

        {/* STEP 7: GOVERNMENT PORTAL REDIRECT SCREEN */}
        {step === 7 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>🏛️ Government Portal Redirect</Text>
            <Text style={[styles.stepSubtext, { color: colors.textSecondary }]}>
              Your complaint is ready. You will now be redirected to the official government website.
            </Text>

            <View style={[styles.securityNoticeBox, { backgroundColor: 'rgba(59, 130, 246, 0.12)', borderColor: '#3B82F6' }]}>
              <Text style={styles.securityTitle}>🔒 Security Notice:</Text>
              <Text style={[styles.securityItem, { color: colors.text }]}>• GrammApp does NOT collect your government portal password.</Text>
              <Text style={[styles.securityItem, { color: colors.text }]}>• Log in directly on the official government website.</Text>
              <Text style={[styles.securityItem, { color: colors.text }]}>• Submit the complaint yourself using the prepared complaint text.</Text>
              <Text style={[styles.securityItem, { color: colors.text }]}>• Keep the government reference number after submission.</Text>
            </View>

            <Button title="🚀 OPEN OFFICIAL GOVERNMENT PORTAL" onPress={handleOpenGovWebsite} style={{ marginTop: Spacing.four }} />
          </View>
        )}

        {/* STEP 8: POST-SUBMISSION INQUIRY SCREEN */}
        {step === 8 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>Did you submit your complaint?</Text>
            <Text style={[styles.stepSubtext, { color: colors.textSecondary }]}>
              Please confirm after completing submission on the official government portal.
            </Text>

            <View style={styles.postSubRow}>
              <Button
                title="✅ YES, I SUBMITTED"
                onPress={() => {
                  setDidSubmitGovt(true);
                  setStep(9); // Enter Reference ID
                }}
                style={{ flex: 1, marginRight: Spacing.two }}
              />
              <Button
                title="⏳ NOT YET"
                onPress={() => {
                  setDidSubmitGovt(false);
                  router.push(`/(tabs)/complaints` as any);
                }}
                variant="outline"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        )}

        {/* STEP 9: ENTER GOVERNMENT REFERENCE ID */}
        {step === 9 && (
          <View style={styles.stepCard}>
            <Text style={[styles.stepHeading, { color: colors.text }]}>🆔 Enter Government Reference Number</Text>
            <Text style={[styles.stepSubtext, { color: colors.textSecondary }]}>
              Enter the official Reference ID / Grievance Number generated by the government website (e.g. GRV-458921 or SP-2026-001245).
            </Text>

            <InputField
              label="Government Reference ID"
              placeholder="e.g. GRV-458921"
              value={govRefIdInput}
              onChangeText={setGovRefIdInput}
            />

            <Button title="💾 SAVE & TRACK COMPLAINT" onPress={handleSaveRefId} style={{ marginTop: Spacing.four }} />
          </View>
        )}

        {/* STEP 10: SUCCESS & TRACKING LINK */}
        {step === 10 && (
          <View style={styles.stepCard}>
            <View style={styles.successHeader}>
              <Ionicons name="checkmark-circle" size={54} color="#10B981" />
              <Text style={[styles.stepHeading, { color: colors.text, marginTop: Spacing.two }]}>
                Complaint Successfully Logged!
              </Text>
            </View>

            <View style={[styles.successDetailsBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Text style={[styles.successText, { color: colors.text }]}>
                Government Reference ID: <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{govRefIdInput || 'Pending Entry'}</Text>
              </Text>
              <Text style={[styles.successText, { color: colors.textSecondary }]}>
                Status: Citizen Confirmed Submission
              </Text>
            </View>

            <Button
              title="📱 GO TO MY COMPLAINTS TRACKING"
              onPress={() => router.push('/(tabs)/complaints' as any)}
              style={{ marginTop: Spacing.four }}
            />
          </View>
        )}
      </ScrollView>

      {/* Web Camera Modal */}
      {showCameraModal && (
        <View style={styles.webCamOverlay}>
          <View style={styles.webCamBox}>
            <Text style={styles.webCamTitle}>Live Camera Capture</Text>
            <video
              ref={(ref) => {
                if (ref && cameraStream && ref.srcObject !== cameraStream) {
                  ref.srcObject = cameraStream;
                  ref.play().catch(() => {});
                }
              }}
              style={{ width: '100%', height: 260, borderRadius: 12, backgroundColor: '#000' }}
            />
            <View style={{ flexDirection: 'row', marginTop: 12, justifyContent: 'space-between' }}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => {
                  if (cameraStream) cameraStream.getTracks().forEach((t: any) => t.stop());
                  setShowCameraModal(false);
                }}
              />
              <Button
                title="📸 Take Snapshot"
                onPress={() => {
                  const canvas = document.createElement('canvas');
                  canvas.width = 480;
                  canvas.height = 360;
                  const ctx = canvas.getContext('2d');
                  const videoElem = document.querySelector('video');
                  if (ctx && videoElem) {
                    ctx.drawImage(videoElem, 0, 0, 480, 360);
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                    setMediaUri(dataUrl);
                    setMediaType('Image');
                  }
                  if (cameraStream) cameraStream.getTracks().forEach((t: any) => t.stop());
                  setShowCameraModal(false);
                }}
              />
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  wizardHeader: { padding: Spacing.three, borderBottomWidth: 1 },
  wizardHeaderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { padding: 4 },
  wizardTitle: { fontSize: 16, fontWeight: 'bold' },
  progressBarBg: { height: 6, borderRadius: 3, backgroundColor: 'rgba(156, 163, 175, 0.3)', marginTop: Spacing.two },
  progressBarFill: { height: 6, borderRadius: 3 },
  scrollContent: { padding: Spacing.three },
  stepCard: { padding: Spacing.three },
  stepHeading: { fontSize: 18, fontWeight: 'bold', marginBottom: Spacing.one, textAlign: 'center' },
  stepSubtext: { fontSize: 14, marginBottom: Spacing.three, textAlign: 'center' },
  mediaActionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.three },
  mediaTile: { flex: 1, padding: Spacing.four, borderRadius: Radius.md, borderWidth: 1, alignItems: 'center', marginHorizontal: 4 },
  mediaTileTitle: { fontSize: 15, fontWeight: 'bold', marginTop: 8 },
  mediaTileSub: { fontSize: 12, marginTop: 2 },
  previewContainer: { position: 'relative', marginBottom: Spacing.three, alignItems: 'center' },
  mediaPreview: { width: '100%', height: 220, borderRadius: Radius.md },
  removeMediaBtn: { position: 'absolute', top: 8, right: 8 },
  gpsRow: { flexDirection: 'row', marginBottom: Spacing.three },
  locationBox: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, marginBottom: Spacing.three },
  locationBoxTitle: { fontSize: 15, fontWeight: 'bold', marginBottom: 6 },
  locationItemText: { fontSize: 14, marginBottom: 3 },
  manualForm: { marginBottom: Spacing.three },
  fieldLabel: { fontSize: 14, fontWeight: 'bold', marginBottom: 6 },
  chipBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: '#4B5563', marginRight: 8 },
  loaderBox: { padding: Spacing.five, alignItems: 'center' },
  loaderText: { marginTop: 12, fontSize: 14 },
  confidenceBanner: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, marginBottom: Spacing.three },
  bannerTitle: { fontSize: 14, fontWeight: 'bold' },
  bannerBody: { fontSize: 13, marginTop: 4 },
  aiResultBox: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1 },
  aiResultTitle: { fontSize: 16, fontWeight: 'bold' },
  aiResultDesc: { fontSize: 14, marginVertical: 6 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 },
  sectionSubtitle: { fontSize: 14, fontWeight: 'bold', marginTop: 8 },
  bulletItem: { fontSize: 13, marginLeft: 6 },
  warningBox: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, alignItems: 'center' },
  warningBoxTitle: { fontSize: 15, fontWeight: 'bold', marginTop: 8, textAlign: 'center' },
  dupDetails: { marginTop: 8, width: '100%' },
  dupText: { fontSize: 13, marginVertical: 2 },
  dupActionRow: { flexDirection: 'row', marginTop: Spacing.four },
  routingBox: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1 },
  routingLabel: { fontSize: 13, fontWeight: 'bold' },
  routingValue: { fontSize: 15, fontWeight: 'bold', marginTop: 2 },
  urlText: { fontSize: 14, fontWeight: '600', marginTop: 2 },
  instructionsText: { fontSize: 13, marginTop: 4, lineHeight: 18 },
  langBar: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.three, flexWrap: 'wrap', gap: 6 },
  langBarLabel: { fontSize: 13, fontWeight: 'bold', marginRight: 6 },
  langChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: '#6B7280' },
  letterContainer: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, maxHeight: 240 },
  letterText: { fontSize: 13, lineHeight: 19 },
  letterInput: { fontSize: 13, lineHeight: 19, minHeight: 180, textAlignVertical: 'top' },
  letterActionsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: Spacing.two },
  letterActionBtn: { flexDirection: 'row', alignItems: 'center', padding: 8 },
  letterActionText: { fontSize: 13, fontWeight: 'bold', marginLeft: 4 },
  reviewSummaryBox: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, marginBottom: Spacing.four },
  reviewRowText: { fontSize: 14, marginVertical: 4 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.three },
  checkboxLabel: { fontSize: 14, fontWeight: 'bold', marginLeft: 8, flex: 1 },
  securityNoticeBox: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1 },
  securityTitle: { fontSize: 15, fontWeight: 'bold', color: '#3B82F6', marginBottom: 6 },
  securityItem: { fontSize: 13, marginVertical: 2 },
  postSubRow: { flexDirection: 'row', marginTop: Spacing.three },
  successHeader: { alignItems: 'center', marginVertical: Spacing.three },
  successDetailsBox: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, alignItems: 'center' },
  successText: { fontSize: 15, marginVertical: 4 },
  webCamOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center', zIndex: 999 },
  webCamBox: { width: 440, backgroundColor: '#1F2937', padding: 16, borderRadius: 16 },
  webCamTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFF', marginBottom: 12 },
});
