import { createContext, useContext } from 'react';
import { translate } from './visitorTranslate';

export type VisitorLanguage = 'VI' | 'EN';
export const LanguageContext = createContext<VisitorLanguage>('VI');
export const useVisitorLanguage = () => useContext(LanguageContext);

export function readLanguage(): VisitorLanguage {
  try { return localStorage.getItem('vme-visitor-language') === 'EN' ? 'EN' : 'VI'; }
  catch { return 'VI'; }
}

const original = (value: string) => value;

export function useVisitorText() {
  return useVisitorLanguage() === 'EN' ? translate : original;
}
