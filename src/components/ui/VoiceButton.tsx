import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Pressable, Modal, Animated, ActivityIndicator, useColorScheme, TextInput } from 'react-native';
import { Colors, Spacing } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { voiceAssistant } from '../../utils/voiceAssistant';
import { aiService } from '../../services/aiService';

interface VoiceButtonProps {
  onTranscript: (text: string) => void;
  lang?: string;
}

export const VoiceButton: React.FC<VoiceButtonProps> = ({ onTranscript, lang = 'en' }) => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [liveText, setLiveText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [stopFn, setStopFn] = useState<(() => void) | null>(null);

  const mediaRecorderRef = useRef<any>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  // Dynamic soundwave equalizer bars animation
  const barHeights = useRef([
    new Animated.Value(12),
    new Animated.Value(24),
    new Animated.Value(34),
    new Animated.Value(20),
    new Animated.Value(14),
  ]).current;

  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    let animLoop: any;
    if (isListening) {
      const animateBars = () => {
        barHeights.forEach((bar) => {
          Animated.sequence([
            Animated.timing(bar, {
              toValue: Math.floor(Math.random() * 26) + 10,
              duration: 200,
              useNativeDriver: false,
            }),
            Animated.timing(bar, {
              toValue: Math.floor(Math.random() * 12) + 6,
              duration: 200,
              useNativeDriver: false,
            }),
          ]).start();
        });
      };
      animLoop = setInterval(animateBars, 350);
    }
    return () => clearInterval(animLoop);
  }, [isListening]);

  useEffect(() => {
    let cursorInterval: any;
    if (isListening) {
      cursorInterval = setInterval(() => {
        setShowCursor((prev) => !prev);
      }, 500);
    }
    return () => clearInterval(cursorInterval);
  }, [isListening]);

  const cleanupMediaRecorder = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
        if (mediaRecorderRef.current.stream) {
          mediaRecorderRef.current.stream.getTracks().forEach((track: any) => track.stop());
        }
      } catch (e) {}
    }
  };

  const handleStartListening = async () => {
    setIsListening(true);
    setIsProcessing(false);
    setLiveText('');
    setErrorMessage('');
    audioChunksRef.current = [];

    // 1. Concurrently start MediaRecorder to record full audio stream as a backup
    if (typeof window !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new (window as any).MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (event: any) => {
          if (event.data && event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.start(250);
      } catch (err: any) {
        console.warn('Microphone access warning:', err);
        setErrorMessage('Microphone access blocked. Please allow microphone permission in your browser settings.');
      }
    }

    // 2. Start Web Speech Recognition for real-time live transcript updates
    const stopSpeech = voiceAssistant.startSpeechToText(
      (finalResult) => {
        if (finalResult && finalResult.trim()) {
          setLiveText(finalResult.trim());
          onTranscript(finalResult.trim());
          setErrorMessage('');
        }
      },
      (error) => {
        console.warn('Speech recognition notice:', error);
      },
      lang,
      (interimResult) => {
        if (interimResult && interimResult.trim()) {
          setLiveText(interimResult.trim());
          onTranscript(interimResult.trim());
        }
      }
    );

    setStopFn(() => stopSpeech);
  };

  const handleConfirmOk = async () => {
    if (stopFn) {
      stopFn();
    }

    setIsProcessing(true);

    // 1. If real-time live transcribed text is available, finalize and return
    if (liveText.trim()) {
      onTranscript(liveText.trim());
      cleanupMediaRecorder();
      setIsListening(false);
      setIsProcessing(false);
      return;
    }

    // 2. Otherwise stop MediaRecorder and transcribe the recorded audio via AI backend (Whisper / Gemini)
    let recordedAudioBlob: any = null;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      await new Promise<void>((resolve) => {
        mediaRecorderRef.current.onstop = () => {
          const rawType = mediaRecorderRef.current.mimeType || 'audio/webm';
          const type = rawType.split(';')[0].trim();
          recordedAudioBlob = new Blob(audioChunksRef.current, { type });
          if (mediaRecorderRef.current.stream) {
            mediaRecorderRef.current.stream.getTracks().forEach((track: any) => track.stop());
          }
          resolve();
        };
        try {
          mediaRecorderRef.current.stop();
        } catch (e) {
          resolve();
        }
      });
    }

    if (recordedAudioBlob && (recordedAudioBlob as Blob).size > 0) {
      try {
        const result = await aiService.transcribeAudio(recordedAudioBlob as Blob, lang);
        if (result && result.transcript && result.transcript.trim() && !result.transcript.includes('processed') && !result.transcript.includes('successfully')) {
          const actualText = result.transcript.trim();
          setLiveText(actualText);
          onTranscript(actualText);
          setIsListening(false);
          setIsProcessing(false);
          return;
        }
      } catch (e) {
        console.warn('Backend audio transcription failed:', e);
      }
    }

    setIsListening(false);
    setIsProcessing(false);
    if (liveText.trim()) {
      onTranscript(liveText.trim());
    }
  };

  const handleCancel = () => {
    if (stopFn) {
      stopFn();
    }
    cleanupMediaRecorder();
    setIsListening(false);
    setIsProcessing(false);
    setLiveText('');
    setErrorMessage('');
  };

  const langLabel = voiceAssistant.getLanguageLabel(lang);

  return (
    <View>
      <Pressable
        onPress={handleStartListening}
        style={({ pressed }) => [
          styles.voiceBtn,
          { backgroundColor: colors.primary + '15', borderColor: colors.primary + '40' },
          pressed && styles.pressed,
        ]}>
        <Ionicons name="mic-sharp" size={20} color={colors.primary} />
      </Pressable>

      <Modal transparent visible={isListening} animationType="slide">
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            
            {/* Header with Language Pill */}
            <View style={styles.modalHeaderRow}>
              <View style={[styles.statusPill, { backgroundColor: colors.primary + '18', borderColor: colors.primary + '35' }]}>
                <View style={[styles.liveDot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.statusPillText, { color: colors.primary }]}>
                  Hearing Voice • {langLabel}
                </Text>
              </View>
            </View>

            {/* Audio Wave Visualizer Signal */}
            <View style={styles.waveVisualizerContainer}>
              <View style={[styles.micGlowCircle, { backgroundColor: colors.primary + '18' }]}>
                <View style={[styles.micCenterCircle, { backgroundColor: colors.primary }]}>
                  <Ionicons name="mic-sharp" size={28} color={colors.white} />
                </View>
              </View>

              {/* Dynamic Animated Soundwave Equalizer Bars */}
              <View style={styles.equalizerBarsRow}>
                {barHeights.map((barVal, idx) => (
                  <Animated.View
                    key={idx}
                    style={[
                      styles.eqBar,
                      { height: barVal, backgroundColor: colors.primary },
                    ]}
                  />
                ))}
              </View>
            </View>

            {/* Real-time Live Writing Text Box */}
            <View style={[styles.liveTranscriptBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
              <View style={styles.transcriptHeaderRow}>
                <Ionicons name="text-sharp" size={14} color={colors.textSecondary} />
                <Text style={[styles.transcriptBoxTitle, { color: colors.textSecondary }]}>
                  Real Live Transcript
                </Text>
              </View>

              {errorMessage ? (
                <Text style={[styles.liveTranscriptText, { color: colors.critical }]}>
                  ⚠️ {errorMessage}
                </Text>
              ) : (
                <TextInput
                  value={liveText}
                  onChangeText={(val) => {
                    setLiveText(val);
                    onTranscript(val);
                  }}
                  placeholder="Speak now in your language... your spoken words will appear here live."
                  placeholderTextColor={colors.textSecondary}
                  multiline
                  style={[styles.liveTranscriptInput, { color: colors.text }]}
                />
              )}
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtonsRow}>
              <Pressable
                onPress={handleCancel}
                style={[styles.cancelBtn, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <Text style={[styles.cancelBtnText, { color: colors.text }]}>Cancel</Text>
              </Pressable>

              <Pressable
                onPress={handleConfirmOk}
                disabled={isProcessing}
                style={[
                  styles.okBtn,
                  { backgroundColor: colors.primary, boxShadow: `0 4px 14px ${colors.primary}40` },
                  isProcessing && { opacity: 0.8 },
                ]}>
                {isProcessing ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle-sharp" size={20} color={colors.white} />
                    <Text style={styles.okBtnText}>OK / Confirm</Text>
                  </>
                )}
              </Pressable>
            </View>

          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  voiceBtn: {
    height: 40,
    width: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: Spacing.five,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  modalHeaderRow: {
    width: '100%',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  waveVisualizerContainer: {
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  micGlowCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  micCenterCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  equalizerBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 36,
    gap: 5,
    marginTop: 4,
  },
  eqBar: {
    width: 5,
    borderRadius: 3,
  },
  liveTranscriptBox: {
    width: '100%',
    minHeight: 100,
    borderRadius: Spacing.three,
    borderWidth: 1,
    padding: Spacing.three,
    marginBottom: Spacing.four,
  },
  transcriptHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  transcriptBoxTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  liveTranscriptText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  liveTranscriptInput: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    minHeight: 70,
    outlineStyle: 'none' as any,
    textAlignVertical: 'top',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: Spacing.three,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: Spacing.two,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  okBtn: {
    flex: 1.5,
    height: 48,
    borderRadius: Spacing.two,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  okBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
