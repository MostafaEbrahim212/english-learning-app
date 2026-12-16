import { DICTIONARY } from '../data/dictionary';

const CACHE_KEY = 'english_buddy_word_cache_v1';

function loadWordCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveWordCache(cache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore
  }
}

export function cleanEnglishToken(raw) {
  if (!raw) return '';
  return raw.trim().toLowerCase().replace(/^[^a-z']+|[^a-z']+$/g, '');
}

/**
 * Fetch EN->AR translation from free public endpoints (no API key required).
 * Tries Google Translate gtx first (accurate for full sentences), then MyMemory.
 */
async function fetchOnlineTranslation(text) {
  if (typeof navigator === 'undefined' || !navigator.onLine) return null;
  const query = text.slice(0, 480);

  // 1) Google Translate public endpoint (handles full sentences accurately)
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ar&dt=t&q=${encodeURIComponent(query)}`
    );
    if (res.ok) {
      const data = await res.json();
      const translated = Array.isArray(data?.[0])
        ? data[0].map((seg) => (Array.isArray(seg) ? seg[0] : '')).join('').trim()
        : '';
      if (translated && translated.toLowerCase() !== query.toLowerCase()) {
        return translated;
      }
    }
  } catch {
    // try fallback
  }

  // 2) MyMemory fallback
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(query)}&langpair=en|ar`
    );
    if (res.ok) {
      const data = await res.json();
      const translated = data?.responseData?.translatedText?.trim();
      if (
        translated &&
        translated.toLowerCase() !== query.toLowerCase() &&
        !translated.toUpperCase().includes('MYMEMORY WARNING')
      ) {
        return translated;
      }
    }
  } catch {
    // offline or blocked
  }

  return null;
}

function offlineSentenceGloss(sentence, cache) {
  const tokens = sentence.split(/\s+/);
  const parts = [];
  for (const raw of tokens) {
    const cleaned = cleanEnglishToken(raw);
    if (!cleaned) continue;
    const dictHit = DICTIONARY[cleaned]?.ar || cache[cleaned];
    if (dictHit) {
      parts.push(`${cleaned}: ${dictHit.split(/[،,/]/)[0].trim()}`);
    }
  }
  return parts.length > 0 ? `ترجمة تقريبية للكلمات (أوفلاين): ${parts.slice(0, 8).join(' • ')}` : null;
}

/**
 * Look up a word in built-in offline dictionary first, then local cache,
 * and if online & unknown, fetch a free EN->AR translation and cache it offline.
 */
export async function lookupWordSmart(rawWord) {
  const cleaned = cleanEnglishToken(rawWord);
  if (!cleaned || cleaned.length < 1) return null;

  if (DICTIONARY[cleaned]) {
    return { word: cleaned, ...DICTIONARY[cleaned] };
  }

  // Try basic inflection stripping in built-in dictionary
  const candidates = [];
  if (cleaned.endsWith('ies')) candidates.push(cleaned.slice(0, -3) + 'y');
  if (cleaned.endsWith('es')) candidates.push(cleaned.slice(0, -2));
  if (cleaned.endsWith('s')) candidates.push(cleaned.slice(0, -1));
  if (cleaned.endsWith('ed')) candidates.push(cleaned.slice(0, -2), cleaned.slice(0, -1));
  if (cleaned.endsWith('ing')) candidates.push(cleaned.slice(0, -3), cleaned.slice(0, -3) + 'e');
  if (cleaned.endsWith('ly')) candidates.push(cleaned.slice(0, -2));

  for (const c of candidates) {
    if (DICTIONARY[c]) return { word: cleaned, ...DICTIONARY[c] };
  }

  // Check cached translations
  const cache = loadWordCache();
  if (cache[cleaned]) {
    return { word: cleaned, ar: cache[cleaned], pos: 'word', ex: '', audio: null };
  }

  // Try free online translation if connected, then cache locally
  const translated = await fetchOnlineTranslation(cleaned);
  if (translated) {
    cache[cleaned] = translated;
    saveWordCache(cache);
    return { word: cleaned, ar: translated, pos: 'word', ex: '', audio: null };
  }

  return {
    word: cleaned,
    ar: 'اضغط سماع النطق أو احفظ الكلمة (الترجمة الفورية تحتاج إنترنت لأول مرة للكلمات الجديدة)',
    pos: 'word',
    ex: '',
    audio: null,
  };
}

/**
 * Translate a single word OR a full highlighted sentence/phrase EN -> AR,
 * using built-in offline dictionary first, then local cache, then free online translation.
 */
export async function translateSelectionSmart(rawText) {
  if (!rawText) return null;
  const trimmed = rawText.trim().replace(/\s+/g, ' ');
  if (!trimmed || !/[a-zA-Z]/.test(trimmed)) return null;

  const words = trimmed.split(' ');
  if (words.length === 1) {
    return lookupWordSmart(trimmed);
  }

  const key = trimmed.toLowerCase();
  const cache = loadWordCache();
  if (cache[key]) {
    return { word: trimmed, ar: cache[key], pos: 'جملة', ex: '', audio: null, isSentence: true };
  }

  const translated = await fetchOnlineTranslation(trimmed);
  if (translated) {
    cache[key] = translated;
    saveWordCache(cache);
    return { word: trimmed, ar: translated, pos: 'جملة', ex: '', audio: null, isSentence: true };
  }

  const gloss = offlineSentenceGloss(trimmed, cache);
  return {
    word: trimmed,
    ar: gloss || 'تعذّر جلب الترجمة الفورية الآن — يمكنك سماع الجملة، أو الاتصال بالإنترنت لترجمتها وحفظها أوفلاين.',
    pos: 'جملة',
    ex: '',
    audio: null,
    isSentence: true,
  };
}
