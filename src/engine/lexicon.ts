export const FILLER_WORDS: ReadonlySet<string> = new Set([
  'a', 'an', 'the', 'my', 'some', 'old', 'empty', 'please',
  'un', 'una', 'unos', 'unas', 'el', 'la', 'los', 'las', 'de', 'del', 'mi', 'mis',
])

// Identity entries protect singular words from the trailing-s rule.
export const IRREGULAR_SINGULARS: ReadonlyMap<string, string> = new Map([
  ['leaves', 'leaf'], ['knives', 'knife'], ['cartones', 'carton'],
  ['glass', 'glass'], ['grass', 'grass'], ['gas', 'gas'],
  ['mattress', 'mattress'], ['lens', 'lens'], ['series', 'series'],
  ['bus', 'bus'], ['its', 'its'], ['this', 'this'],
  // Spanish nouns ending in a consonant add -es ("colchones"). A general -es rule would damage English
  // plurals (phones, tires), so each noun of the Spanish terms is listed (src/engine/real-dataset.test.ts).
  ...['aerosol', 'arbol', 'celular', 'cesped', 'colchon', 'congelador', 'flor', 'limpiador', 'material', 'metal',
    'nopal', 'pan', 'papel', 'pulidor', 'refrigerador', 'sillon', 'television', 'televisor', 'tenedor', 'tocon', 'unicel',
  ].map((noun): [string, string] => [`${noun}es`, noun]),
])

// Allows one adjacent transposition in a six-letter term, but requires confirmation.
export const SUGGEST_THRESHOLD = 0.8
export const MAX_SUGGESTIONS = 5
