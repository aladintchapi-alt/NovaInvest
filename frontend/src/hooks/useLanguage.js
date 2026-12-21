import { useContext } from 'react';
import { LanguageContext } from '../context/languageContext.js';

export function useLanguage() {
  return useContext(LanguageContext);
}
