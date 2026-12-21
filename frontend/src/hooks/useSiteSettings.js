import { useContext } from 'react';
import { SiteSettingsContext } from '../context/siteSettingsContext.js';

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
