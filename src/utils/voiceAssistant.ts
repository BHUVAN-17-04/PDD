import { Platform } from 'react-native';

export const voiceAssistant = {
  getLanguageCode: (lang = 'en') => {
    const l = (lang || 'en').toLowerCase();
    if (l.startsWith('te') || l.includes('telugu')) return 'te-IN';
    if (l.startsWith('hi') || l.includes('hindi')) return 'hi-IN';
    if (l.startsWith('ta') || l.includes('tamil')) return 'ta-IN';
    return 'en-IN';
  },

  getLanguageLabel: (lang = 'en') => {
    const l = (lang || 'en').toLowerCase();
    if (l.startsWith('te') || l.includes('telugu')) return 'Telugu (తెలుగు)';
    if (l.startsWith('hi') || l.includes('hindi')) return 'Hindi (हिंदी)';
    if (l.startsWith('ta') || l.includes('tamil')) return 'Tamil (தமிழ்)';
    return 'English';
  },

  speak: (text: string, lang = 'en-US') => {
    if (Platform.OS === 'web') {
      if ('speechSynthesis' in window) {
        // Cancel any active speech
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = voiceAssistant.getLanguageCode(lang);

        window.speechSynthesis.speak(utterance);
        console.log(`TTS (${utterance.lang}): ${text}`);
      } else {
        console.warn('Speech synthesis not supported in this browser.');
      }
    } else {
      console.log(`TTS (Mobile Mock): Reading out - "${text.substring(0, 60)}..."`);
    }
  },

  stop: () => {
    if (Platform.OS === 'web' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  },

  startSpeechToText: (
    onResult: (text: string) => void,
    onError: (err: string) => void,
    lang = 'en',
    onInterimResult?: (interimText: string) => void
  ): (() => void) => {
    const targetLangCode = voiceAssistant.getLanguageCode(lang);

    if (Platform.OS === 'web') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (SpeechRecognition) {
        let recognition: any = null;
        let isStoppedManually = false;

        const createAndStartRecognition = () => {
          if (isStoppedManually) return;

          try {
            recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.maxAlternatives = 1;
            recognition.lang = targetLangCode || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');

            recognition.onstart = () => {
              console.log(`SpeechRecognition started with language: ${recognition.lang}`);
            };

            recognition.onresult = (event: any) => {
              let finalTranscript = '';
              let interimTranscript = '';

              for (let i = 0; i < event.results.length; ++i) {
                const item = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                  finalTranscript += item + ' ';
                } else {
                  interimTranscript += item;
                }
              }

              const fullText = (finalTranscript + interimTranscript).trim();
              if (fullText) {
                if (onInterimResult) {
                  onInterimResult(fullText);
                }
                onResult(fullText);
              }
            };

            recognition.onerror = (event: any) => {
              console.warn('SpeechRecognition error:', event.error);
              if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                isStoppedManually = true;
                onError('Microphone access blocked. Please allow microphone permission in your browser settings.');
              } else if (event.error === 'audio-capture') {
                isStoppedManually = true;
                onError('No microphone hardware detected or microphone is in use by another app.');
              } else if (event.error === 'no-speech') {
                // User paused speaking; continue listening without throwing fatal error
              }
            };

            recognition.onend = () => {
              if (!isStoppedManually) {
                setTimeout(() => {
                  if (!isStoppedManually) {
                    try {
                      recognition.start();
                    } catch (e) {
                      createAndStartRecognition();
                    }
                  }
                }, 200);
              }
            };

            recognition.start();
          } catch (e) {
            console.warn('SpeechRecognition init error:', e);
          }
        };

        createAndStartRecognition();

        return () => {
          isStoppedManually = true;
          if (recognition) {
            try {
              recognition.onend = null;
              recognition.stop();
            } catch (e) {}
          }
        };
      }
    }

    onError('Speech recognition web API fallback active.');
    return () => {};
  },
};
