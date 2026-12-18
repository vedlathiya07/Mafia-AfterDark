import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { SupportedLanguage } from '@mafia-after-dark/shared';
import en from './en.json';
import hi from './hi.json';
import gu from './gu.json';

export const resources = {
  en: { translation: en },
  hi: { translation: hi },
  gu: { translation: gu },
} as const;

export function initLocalization(initialLanguage: SupportedLanguage = 'en'): typeof i18n {
  if (!i18n.isInitialized) {
    i18n.use(initReactI18next).init({
      resources,
      lng: initialLanguage,
      fallbackLng: 'en',
      compatibilityJSON: 'v3',
      interpolation: {
        escapeValue: false,
      },
    });
  } else if (i18n.language !== initialLanguage) {
    i18n.changeLanguage(initialLanguage);
  }
  return i18n;
}

export function changeAppLanguage(language: SupportedLanguage): Promise<unknown> {
  return i18n.changeLanguage(language);
}

export { i18n };
export default i18n;
