import { createContext } from 'react';
import { translate } from '../i18n/translations.js';

export const LANGUAGE_STORAGE_KEY = 'novainvest_lang';

export const LanguageContext = createContext({
  lang: 'fr',
  isFrench: true,
  isEnglish: false,
  isSwitching: false,
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key, vars) => translate('fr', key, vars),
});
