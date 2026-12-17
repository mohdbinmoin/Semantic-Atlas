import type { LanguageMetadata, ScheduledLanguageId } from '../types/atlas';

export const SCHEDULED_LANGUAGES: LanguageMetadata[] = [
  {
    id: 'as',
    scheduledIndex: 1,
    name: 'Assamese',
    nativeName: 'অসমীয়া',
    script: 'Bengali-Assamese',
    iso639_3: 'asm',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#38BDF8',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Parallel and curated topic samples embedded via Param 2.',
  },
  {
    id: 'bn',
    scheduledIndex: 2,
    name: 'Bengali',
    nativeName: 'বাংলা',
    script: 'Bengali',
    iso639_3: 'ben',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#22D3EE',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Parallel benchmark and multi-domain samples verified.',
  },
  {
    id: 'brx',
    scheduledIndex: 3,
    name: 'Bodo',
    nativeName: 'बड़ो',
    script: 'Devanagari',
    iso639_3: 'brx',
    family: 'Sino-Tibetan',
    rtl: false,
    color: '#A3E635',
    coverageStatus: 'awaiting_validation',
    coverageNote: 'Devanagari script samples included; native-speaker cross-lingual evaluation awaiting validation.',
  },
  {
    id: 'doi',
    scheduledIndex: 4,
    name: 'Dogri',
    nativeName: 'डोगरी',
    script: 'Devanagari',
    iso639_3: 'doi',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#FBBF24',
    coverageStatus: 'awaiting_validation',
    coverageNote: 'Curated Devanagari samples present; formal benchmark validation pending.',
  },
  {
    id: 'gu',
    scheduledIndex: 5,
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    script: 'Gujarati',
    iso639_3: 'guj',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#F59E0B',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Parallel and domain samples embedded and verified.',
  },
  {
    id: 'hi',
    scheduledIndex: 6,
    name: 'Hindi',
    nativeName: 'हिन्दी',
    script: 'Devanagari',
    iso639_3: 'hin',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#FB923C',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Full 10-domain coverage with verified parallel evaluation anchors.',
  },
  {
    id: 'kn',
    scheduledIndex: 7,
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    script: 'Kannada',
    iso639_3: 'kan',
    family: 'Dravidian',
    rtl: false,
    color: '#F472B6',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Parallel benchmark and domain samples verified.',
  },
  {
    id: 'ks',
    scheduledIndex: 8,
    name: 'Kashmiri',
    nativeName: 'कॉशुर / کٲشُر',
    script: 'Perso-Arabic / Devanagari',
    iso639_3: 'kas',
    family: 'Indo-Aryan',
    rtl: true,
    color: '#E879F9',
    coverageStatus: 'awaiting_validation',
    coverageNote: 'Perso-Arabic RTL samples embedded; formal retrieval accuracy awaiting native validation.',
  },
  {
    id: 'kok',
    scheduledIndex: 9,
    name: 'Konkani',
    nativeName: 'कोंकणी',
    script: 'Devanagari',
    iso639_3: 'kok',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#34D399',
    coverageStatus: 'awaiting_validation',
    coverageNote: 'Devanagari Konkani samples included; Romi/Kannada script variants awaiting validation.',
  },
  {
    id: 'mai',
    scheduledIndex: 10,
    name: 'Maithili',
    nativeName: 'मैथिली',
    script: 'Devanagari',
    iso639_3: 'mai',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#2DD4BF',
    coverageStatus: 'awaiting_validation',
    coverageNote: 'Curated Maithili samples embedded; benchmark recall evaluation awaiting validation.',
  },
  {
    id: 'ml',
    scheduledIndex: 11,
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    script: 'Malayalam',
    iso639_3: 'mal',
    family: 'Dravidian',
    rtl: false,
    color: '#06B6D4',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Verified Dravidian anchor language with full parallel and cross-lingual bridge tests.',
  },
  {
    id: 'mni',
    scheduledIndex: 12,
    name: 'Manipuri (Meitei)',
    nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ',
    script: 'Meitei Mayek',
    iso639_3: 'mni',
    family: 'Sino-Tibetan',
    rtl: false,
    color: '#60A5FA',
    coverageStatus: 'awaiting_validation',
    coverageNote: 'Meitei Mayek Unicode script samples included; tokenization and alignment awaiting validation.',
  },
  {
    id: 'mr',
    scheduledIndex: 13,
    name: 'Marathi',
    nativeName: 'मराठी',
    script: 'Devanagari',
    iso639_3: 'mar',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#F97316',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Parallel and multi-domain samples verified.',
  },
  {
    id: 'ne',
    scheduledIndex: 14,
    name: 'Nepali',
    nativeName: 'नेपाली',
    script: 'Devanagari',
    iso639_3: 'nep',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#4ADE80',
    coverageStatus: 'curated_reference',
    coverageNote: 'Devanagari samples verified across education, geography, and culture.',
  },
  {
    id: 'or',
    scheduledIndex: 15,
    name: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    script: 'Odia',
    iso639_3: 'ory',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#3B82F6',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Parallel and curated domain samples verified.',
  },
  {
    id: 'pa',
    scheduledIndex: 16,
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    script: 'Gurmukhi',
    iso639_3: 'pan',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#FACC15',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Gurmukhi parallel and domain samples verified; Shahmukhi variant awaiting validation.',
  },
  {
    id: 'sa',
    scheduledIndex: 17,
    name: 'Sanskrit',
    nativeName: 'संस्कृतम्',
    script: 'Devanagari',
    iso639_3: 'san',
    family: 'Indo-Aryan',
    rtl: false,
    color: '#FDE047',
    coverageStatus: 'curated_reference',
    coverageNote: 'Classical and scientific philosophical sentences embedded for semantic alignment study.',
  },
  {
    id: 'sat',
    scheduledIndex: 18,
    name: 'Santali',
    nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ',
    script: 'Ol Chiki',
    iso639_3: 'sat',
    family: 'Austroasiatic',
    rtl: false,
    color: '#10B981',
    coverageStatus: 'awaiting_validation',
    coverageNote: 'Ol Chiki script samples included; low-resource cross-lingual alignment awaiting validation.',
  },
  {
    id: 'sd',
    scheduledIndex: 19,
    name: 'Sindhi',
    nativeName: 'سنڌي',
    script: 'Perso-Arabic',
    iso639_3: 'snd',
    family: 'Indo-Aryan',
    rtl: true,
    color: '#FB7185',
    coverageStatus: 'awaiting_validation',
    coverageNote: 'Perso-Arabic RTL samples embedded; Devanagari Sindhi and formal benchmark awaiting validation.',
  },
  {
    id: 'ta',
    scheduledIndex: 20,
    name: 'Tamil',
    nativeName: 'தமிழ்',
    script: 'Tamil',
    iso639_3: 'tam',
    family: 'Dravidian',
    rtl: false,
    color: '#14B8A6',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Full parallel and domain coverage verified.',
  },
  {
    id: 'te',
    scheduledIndex: 21,
    name: 'Telugu',
    nativeName: 'తెలుగు',
    script: 'Telugu',
    iso639_3: 'tel',
    family: 'Dravidian',
    rtl: false,
    color: '#0EA5E9',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Full parallel and domain coverage verified.',
  },
  {
    id: 'ur',
    scheduledIndex: 22,
    name: 'Urdu',
    nativeName: 'اردو',
    script: 'Perso-Arabic (Nastaliq)',
    iso639_3: 'urd',
    family: 'Indo-Aryan',
    rtl: true,
    color: '#F43F5E',
    coverageStatus: 'verified_parallel',
    coverageNote: 'RTL Perso-Arabic script rendering and cross-script alignment verified.',
  },
  {
    id: 'en',
    scheduledIndex: null,
    name: 'English',
    nativeName: 'English',
    script: 'Latin',
    iso639_3: 'eng',
    family: 'Germanic',
    rtl: false,
    color: '#94A3B8',
    coverageStatus: 'verified_parallel',
    coverageNote: 'Reference bridge language for cross-script alignment evaluation.',
  },
];

export const LANGUAGE_MAP: Record<ScheduledLanguageId, LanguageMetadata> = Object.fromEntries(
  SCHEDULED_LANGUAGES.map((lang) => [lang.id, lang]),
) as Record<ScheduledLanguageId, LanguageMetadata>;

export function getLanguageMeta(id: ScheduledLanguageId | string): LanguageMetadata {
  return LANGUAGE_MAP[id as ScheduledLanguageId] ?? LANGUAGE_MAP.en;
}

/**
 * Conventional Unicode script-block detector (no AI).
 * Helps suggest the most likely script family when a user types or pastes text.
 * Note: Devanagari is shared across Hindi, Marathi, Nepali, Sanskrit, Konkani, Maithili, Dogri, Bodo,
 * and Perso-Arabic is shared across Urdu, Kashmiri, Sindhi — so unambiguous script identification
 * always respects explicit user selection.
 */
export function detectScriptLanguageHint(text: string): {
  detectedScript: string;
  candidateLanguages: ScheduledLanguageId[];
  isRtl: boolean;
} {
  const sample = text.trim();
  if (!sample) {
    return { detectedScript: 'Unknown', candidateLanguages: [], isRtl: false };
  }

  if (/[\u0D00-\u0D7F]/.test(sample)) {
    return { detectedScript: 'Malayalam', candidateLanguages: ['ml'], isRtl: false };
  }
  if (/[\u0B80-\u0BFF]/.test(sample)) {
    return { detectedScript: 'Tamil', candidateLanguages: ['ta'], isRtl: false };
  }
  if (/[\u0C00-\u0C7F]/.test(sample)) {
    return { detectedScript: 'Telugu', candidateLanguages: ['te'], isRtl: false };
  }
  if (/[\u0C80-\u0CFF]/.test(sample)) {
    return { detectedScript: 'Kannada', candidateLanguages: ['kn'], isRtl: false };
  }
  if (/[\u0980-\u09FF]/.test(sample)) {
    const hasAssameseChars = /[\u09F0\u09F1]/.test(sample);
    return {
      detectedScript: hasAssameseChars ? 'Bengali-Assamese' : 'Bengali',
      candidateLanguages: hasAssameseChars ? ['as', 'bn'] : ['bn', 'as'],
      isRtl: false,
    };
  }
  if (/[\u0A80-\u0AFF]/.test(sample)) {
    return { detectedScript: 'Gujarati', candidateLanguages: ['gu'], isRtl: false };
  }
  if (/[\u0A00-\u0A7F]/.test(sample)) {
    return { detectedScript: 'Gurmukhi', candidateLanguages: ['pa'], isRtl: false };
  }
  if (/[\u0B00-\u0B7F]/.test(sample)) {
    return { detectedScript: 'Odia', candidateLanguages: ['or'], isRtl: false };
  }
  if (/[\uABC0-\uABFF]/.test(sample)) {
    return { detectedScript: 'Meitei Mayek', candidateLanguages: ['mni'], isRtl: false };
  }
  if (/[\u1C50-\u1C7F]/.test(sample)) {
    return { detectedScript: 'Ol Chiki', candidateLanguages: ['sat'], isRtl: false };
  }
  if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(sample)) {
    return { detectedScript: 'Perso-Arabic (RTL)', candidateLanguages: ['ur', 'ks', 'sd'], isRtl: true };
  }
  if (/[\u0900-\u097F]/.test(sample)) {
    return {
      detectedScript: 'Devanagari',
      candidateLanguages: ['hi', 'mr', 'ne', 'sa', 'mai', 'kok', 'doi', 'brx'],
      isRtl: false,
    };
  }
  if (/[A-Za-z]/.test(sample)) {
    return { detectedScript: 'Latin', candidateLanguages: ['en'], isRtl: false };
  }

  return { detectedScript: 'Mixed / Other', candidateLanguages: [], isRtl: false };
}
