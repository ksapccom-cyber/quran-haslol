export interface Surah {
  id: number;
  name: string;
  transliteration: string;
  translation: string;
  type: string;
  totalVerses: number;
  startPage: number;
  endPage: number;
}

export interface Verse {
  id: number;
  surahId: number;
  verseNumber: number;
  text: string;
  page: number;
  juz: number;
  hizbQuarter: number;
  sajda?: boolean;
}

export interface Reciter {
  id: string;
  name: string;
  style: string;
  type: string;
}

export interface TajweedRule {
  name: string;
  description: string;
  arabicName: string;
  example: string;
  color: string;
}

export interface TestQuestion {
  id: number;
  surahId: number;
  verseNumber: number;
  text: string;
  blank: string;
  options: string[];
  correct: string;
}

export interface ReciterResponse {
  id: string;
  reciter_id: string;
  name: string;
  arabic_name: string;
  style: string;
  moshaf: string;
}

export interface TestResult {
  type: 'hifdh' | 'tajweed' | 'recitation';
  score: number;
  total: number;
  date: string;
}
