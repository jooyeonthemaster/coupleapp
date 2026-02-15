import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import ko from './locales/ko/common.json';
import en from './locales/en/common.json';
import ja from './locales/ja/common.json';

const resources = {
  ko: { translation: ko },
  en: { translation: en },
  ja: { translation: ja },
};

function getDeviceLanguage(): string {
  const locales = getLocales();
  if (locales.length > 0) {
    const languageCode = locales[0].languageCode ?? 'ko';
    if (languageCode in resources) {
      return languageCode;
    }
  }
  return 'ko';
}

i18n.use(initReactI18next).init({
  resources,
  lng: getDeviceLanguage(),
  fallbackLng: 'ko',
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
  compatibilityJSON: 'v4',
});

export default i18n;
