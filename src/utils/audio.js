// Audio engine:
// 1. Plays pre-generated neural TTS MP3s from /audio/<id>.mp3 when available.
// 2. Uses Web Speech API with sentence chunking & best natural voice selection
//    so long texts never clip or "eat" words, and supports Pause / Resume / Stop.

let currentAudio = null;
let _activeUtterance = null; // keep reference to avoid Chrome GC bug
let queueState = { cancelled: false, paused: false };
let preferredGender = typeof localStorage !== 'undefined' ? localStorage.getItem('english_buddy_voice_gender') || 'female' : 'female';
let preferredRate = typeof localStorage !== 'undefined' ? Number(localStorage.getItem('english_buddy_rate')) || 1.0 : 1.0;

export function getVoiceSettings() {
  return { gender: preferredGender, rate: preferredRate };
}

export function setVoiceSettings({ gender, rate }) {
  if (gender !== undefined) {
    preferredGender = gender;
    if (typeof localStorage !== 'undefined') localStorage.setItem('english_buddy_voice_gender', gender);
  }
  if (rate !== undefined) {
    preferredRate = rate;
    if (typeof localStorage !== 'undefined') localStorage.setItem('english_buddy_rate', String(rate));
    if (currentAudio) {
      try {
        currentAudio.playbackRate = rate;
      } catch {
        // ignore
      }
    }
  }
}

export function splitIntoSentences(text) {
  if (!text) return [];
  const cleaned = text
    .replace(/[✓✗•*]/g, ' ')
    .replace(/→/g, ', becomes ')
    .replace(/\s+/g, ' ')
    .trim();
  // Keep sentences whole (up to 350 chars) so reading is completely smooth
  const rawParts = cleaned.match(/[^.!?]+[.!?]*/g) || [cleaned];
  const chunks = [];
  let buf = '';
  for (const part of rawParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if ((buf + ' ' + trimmed).trim().length <= 350) {
      buf = (buf ? buf + ' ' : '') + trimmed;
    } else {
      if (buf) chunks.push(buf);
      buf = trimmed;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export function stopAudio() {
  queueState.cancelled = true;
  queueState.paused = false;
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  _activeUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending || window.speechSynthesis.paused) {
      window.speechSynthesis.cancel();
    }
  }
}

export function pauseAudio() {
  queueState.paused = true;
  if (currentAudio && !currentAudio.paused) {
    currentAudio.pause();
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
    window.speechSynthesis.pause();
  }
}

export function resumeAudio() {
  queueState.paused = false;
  if (currentAudio && currentAudio.paused) {
    currentAudio.play().catch(() => {});
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
}

function speakSingleChunk(text, rate = preferredRate, onBoundary = null) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
      resolve();
      return;
    }
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = rate;
    utter.pitch = 1.0;
    utter.volume = 1.0;
    if (onBoundary) {
      utter.onboundary = (ev) => {
        if (ev.name === 'word' || ev.charLength > 0) {
          onBoundary(ev.charIndex, ev.charLength || 0);
        }
      };
    }
    _activeUtterance = utter;
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        _activeUtterance = null;
        resolve();
      }
    };
    utter.onend = done;
    utter.onerror = done;
    window.speechSynthesis.speak(utter);
  });
}

export async function playFallbackTTS(text, rate = preferredRate, onEnd) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    if (onEnd) onEnd();
    return;
  }
  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
    window.speechSynthesis.cancel();
  }
  queueState = { cancelled: false, paused: false };

  const chunks = splitIntoSentences(text);
  for (const chunk of chunks) {
    if (queueState.cancelled) break;
    await speakSingleChunk(chunk, rate);
  }
  if (onEnd) onEnd();
}

/**
 * Speak an array of lines sequentially with line-by-line & word-by-word callbacks.
 */
export async function speakLines(lines, { rate = preferredRate, onLineStart, onWord, onDone } = {}) {
  stopAudio();
  queueState = { cancelled: false, paused: false };

  for (let i = 0; i < lines.length; i++) {
    if (queueState.cancelled) break;
    if (onLineStart) onLineStart(i);
    const original = lines[i];
    const chunks = splitIntoSentences(original);
    let searchFrom = 0;
    for (const chunk of chunks) {
      if (queueState.cancelled) break;
      while (queueState.paused && !queueState.cancelled) {
        await new Promise((r) => setTimeout(r, 120));
      }
      if (queueState.cancelled) break;
      const chunkOffset = Math.max(0, original.indexOf(chunk.slice(0, 12), searchFrom));
      searchFrom = chunkOffset + Math.max(1, chunk.length - 12);
      await speakSingleChunk(chunk, rate, (charIdx, charLen) => {
        if (onWord) onWord(i, chunkOffset + charIdx, charLen);
      });
    }
    if (onWord) onWord(i, -1, 0);
  }
  if (onDone) onDone(queueState.cancelled);
}

/**
 * Play pre-generated offline Neural MP3s for book paragraphs (/audio/book_female or /audio/book_male),
 * with Pause/Resume/Stop, speed control, and smooth time-synced word highlighting.
 */
export async function playBookLines(chapterId, lineIndices, lines, { rate = preferredRate, onLineStart, onWord, onDone } = {}) {
  stopAudio();
  queueState = { cancelled: false, paused: false };
  const folder = preferredGender === 'male' ? 'book_male' : 'book_female';

  for (let i = 0; i < lineIndices.length; i++) {
    if (queueState.cancelled) break;
    const lineIdx = lineIndices[i];
    const text = lines[lineIdx] || '';
    if (onLineStart) onLineStart(lineIdx);

    const url = `/audio/${folder}/${chapterId}_${lineIdx}.mp3`;
    const playedMp3 = await new Promise((resolve) => {
      const audio = new Audio(url);
      audio.playbackRate = rate;
      currentAudio = audio;
      let settled = false;

      // Precompute word offsets for smooth time-synced highlighting
      const wordSpans = [];
      const regex = /\S+/g;
      let m;
      while ((m = regex.exec(text)) !== null) {
        wordSpans.push({ start: m.index, len: m[0].length });
      }

      audio.ontimeupdate = () => {
        if (!onWord || !audio.duration || !wordSpans.length) return;
        const progress = Math.min(0.999, audio.currentTime / audio.duration);
        const wIdx = Math.floor(progress * wordSpans.length);
        const span = wordSpans[wIdx];
        if (span) onWord(lineIdx, span.start, span.len);
      };

      const finish = (ok) => {
        if (!settled) {
          settled = true;
          if (currentAudio === audio) currentAudio = null;
          resolve(ok);
        }
      };

      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.play().catch(() => finish(false));
    });

    while (queueState.paused && !queueState.cancelled) {
      await new Promise((r) => setTimeout(r, 120));
    }
    if (queueState.cancelled) break;

    if (!playedMp3 && text) {
      // Fallback to speechSynthesis only if MP3 is missing
      const chunks = splitIntoSentences(text);
      for (const chunk of chunks) {
        if (queueState.cancelled) break;
        await speakSingleChunk(chunk, rate, (charIdx, charLen) => {
          if (onWord) onWord(lineIdx, charIdx, charLen);
        });
      }
    }
    if (onWord) onWord(lineIdx, -1, 0);
  }
  if (onDone) onDone(queueState.cancelled);
}

function computeWordSpans(text) {
  const spans = [];
  if (!text) return spans;
  const regex = /\S+/g;
  let m;
  while ((m = regex.exec(text)) !== null) {
    spans.push({ start: m.index, len: m[0].length });
  }
  return spans;
}

let translatorAudio = null;

export function isBookAudioPausedOrActive() {
  return Boolean(currentAudio) && !queueState.cancelled;
}

/**
 * Play a short word/sentence clip inside the translator popup WITHOUT
 * cancelling or overwriting the paused book reading queue.
 */
export function playTranslatorClip(audioId, fallbackText = '', rate = preferredRate) {
  if (translatorAudio) {
    try {
      translatorAudio.pause();
      translatorAudio.currentTime = 0;
    } catch {
      // ignore
    }
    translatorAudio = null;
  }
  return new Promise((resolve) => {
    if (!audioId) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && fallbackText) {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
        const chunks = splitIntoSentences(fallbackText);
        (async () => {
          for (const chunk of chunks) {
            await speakSingleChunk(chunk, rate);
          }
          resolve();
        })();
      } else {
        resolve();
      }
      return;
    }
    const audio = new Audio(`/audio/${audioId}.mp3`);
    audio.playbackRate = rate;
    translatorAudio = audio;
    const done = () => {
      if (translatorAudio === audio) translatorAudio = null;
      resolve();
    };
    audio.onended = done;
    audio.onerror = () => {
      if (translatorAudio === audio) translatorAudio = null;
      if (fallbackText) {
        playTranslatorClip(null, fallbackText, rate).then(resolve);
      } else {
        resolve();
      }
    };
    audio.play().catch(() => {
      if (translatorAudio === audio) translatorAudio = null;
      if (fallbackText) {
        playTranslatorClip(null, fallbackText, rate).then(resolve);
      } else {
        resolve();
      }
    });
  });
}

/**
 * Play a neural TTS audio clip by ID with speed control & optional live word highlight callback.
 */
export function playAudio(audioId, fallbackText = '', rate = preferredRate, onWord = null) {
  stopAudio();
  return new Promise((resolve) => {
    if (!audioId) {
      playFallbackTTS(fallbackText, rate, () => {
        if (onWord) onWord(-1, 0);
        resolve();
      });
      return;
    }
    const audio = new Audio(`/audio/${audioId}.mp3`);
    audio.playbackRate = rate;
    currentAudio = audio;

    const wordSpans = onWord && fallbackText ? computeWordSpans(fallbackText) : [];
    if (onWord && wordSpans.length) {
      audio.ontimeupdate = () => {
        if (!audio.duration) return;
        const progress = Math.min(0.999, audio.currentTime / audio.duration);
        const wIdx = Math.floor(progress * wordSpans.length);
        const span = wordSpans[wIdx];
        if (span) onWord(span.start, span.len);
      };
    }

    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        if (currentAudio === audio) currentAudio = null;
        if (onWord) onWord(-1, 0);
        resolve();
      }
    };

    audio.onended = finish;
    audio.onerror = () => {
      if (!settled) {
        settled = true;
        if (currentAudio === audio) currentAudio = null;
        playFallbackTTS(fallbackText, rate, () => {
          if (onWord) onWord(-1, 0);
          resolve();
        });
      }
    };

    audio.play().catch(() => {
      if (!settled) {
        settled = true;
        if (currentAudio === audio) currentAudio = null;
        playFallbackTTS(fallbackText, rate, () => {
          if (onWord) onWord(-1, 0);
          resolve();
        });
      }
    });
  });
}
