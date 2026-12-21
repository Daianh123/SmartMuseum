import { createContext, useContext } from 'react';
import catalogue from './visitorEnglish.json';

export type VisitorLanguage = 'VI' | 'EN';
export const LanguageContext = createContext<VisitorLanguage>('VI');
export const useVisitorLanguage = () => useContext(LanguageContext);

export function readLanguage(): VisitorLanguage {
  try { return localStorage.getItem('vme-visitor-language') === 'EN' ? 'EN' : 'VI'; }
  catch { return 'VI'; }
}

const english: Record<string, string> = catalogue;
const translate = (value: string) => english[value] ?? value;
const original = (value: string) => value;

export function useVisitorText() {
  return useVisitorLanguage() === 'EN' ? translate : original;
}
