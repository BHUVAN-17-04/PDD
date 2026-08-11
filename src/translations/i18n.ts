import en from './en.json';
import te from './te.json';
import ta from './ta.json';
import hi from './hi.json';

const translations: Record<string, any> = { en, te, ta, hi };

let currentLanguage = 'en';

export const setLanguage = (lang: string) => {
  console.log('i18n: setLanguage called with:', lang);
  if (translations[lang]) {
    currentLanguage = lang;
    console.log('i18n: currentLanguage successfully updated to:', currentLanguage);
  } else {
    console.log('i18n: Translations dictionary not found for language code:', lang);
  }
};

export const getLanguage = () => currentLanguage;

export const t = (keyPath: string, params?: Record<string, string | number>): string => {
  const keys = keyPath.split('.');
  let value = translations[currentLanguage];

  for (const key of keys) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key];
    } else {
      // Fallback to English
      let fallbackValue = translations['en'];
      for (const fallbackKey of keys) {
        if (fallbackValue && typeof fallbackValue === 'object' && fallbackKey in fallbackValue) {
          fallbackValue = fallbackValue[fallbackKey];
        } else {
          return keyPath;
        }
      }
      value = fallbackValue;
      break;
    }
  }

  if (typeof value !== 'string') {
    console.log(`i18n: t() resolved key [${keyPath}] using lang [${currentLanguage}] to fallback/non-string:`, value);
    return keyPath;
  }

  console.log(`i18n: t() resolved key [${keyPath}] using lang [${currentLanguage}] to:`, value);
  let result = value;
  if (params) {
    Object.entries(params).forEach(([paramKey, paramVal]) => {
      result = result.replace(new RegExp(`{${paramKey}}`, 'g'), String(paramVal));
    });
  }

  return result;
};

export const useTranslation = () => {
  // Access language from AppContext so component re-renders when language changes
  try {
    const { useApp } = require('../contexts/AppContext');
    const { language } = useApp();
    return {
      t: (keyPath: string, params?: Record<string, string | number>) => t(keyPath, params),
      language,
    };
  } catch (e) {
    return {
      t: (keyPath: string, params?: Record<string, string | number>) => t(keyPath, params),
      language: getLanguage(),
    };
  }
};
