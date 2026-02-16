import { useCallback } from 'react';

// Import translations
import arTranslations from '../translations/ar.json';

export type Language = 'ar' | 'en';

const translations = {
  ar: arTranslations,
  en: {} // English is in code, no translation needed
};

// Create a context-like hook for translations
let currentLanguage: Language = localStorage.getItem('language') as Language || 'ar';

export const useTranslation = () => {
  const t = useCallback((key: string, defaultValue: string = key): string => {
    // Parse key like "dashboard.title"
    const keys = key.split('.');
    let value: any = translations[currentLanguage];
    for (const k of keys) {
      value = value?.[k];
    }
    if (!value) {
      if (process.env.NODE_ENV === 'development') {
        // eslint-disable-next-line no-console
        console.warn(`[i18n] Missing translation key: '${key}' for language '${currentLanguage}'`);
      }
    }
    return value || defaultValue;
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    currentLanguage = lang;
    localStorage.setItem('language', lang);
    // Trigger re-render by dispatching custom event
    window.dispatchEvent(new Event('language-change'));
  }, []);

  const getLanguage = useCallback(() => currentLanguage, []);

  const isArabic = useCallback(() => currentLanguage === 'ar', []);

  return {
    t,
    setLanguage,
    getLanguage,
    isArabic,
    language: currentLanguage
  };
};

// Export for use in non-React code
export const i18n = {
  t: (key: string, defaultValue: string = key): string => {
    const keys = key.split('.');
    let value: any = translations[currentLanguage];
    
    for (const k of keys) {
      value = value?.[k];
    }
    
    return value || defaultValue;
  },
  setLanguage: (lang: Language) => {
    currentLanguage = lang;
    localStorage.setItem('language', lang);
    window.dispatchEvent(new Event('language-change'));
  },
  getLanguage: () => currentLanguage,
  isArabic: () => currentLanguage === 'ar'
};
