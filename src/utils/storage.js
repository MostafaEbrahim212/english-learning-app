// LocalStorage persistence, progress tracking, weak points, and JSON backup

const STORAGE_KEY = 'english_buddy_state_v1';

export function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

export const DEFAULT_STATE = {
  onboarded: false,
  level: 'A1',
  goal: 'reading_listening',
  dailyGoalMinutes: 15,
  theme: 'light',
  placementResult: null,
  streak: 0,
  lastActiveDate: null,
  minutesByDate: {}, // { '2026-12-16': 8 }
  completedSteps: {}, // { 'a1_u1_vocab': true, ... }
  savedWords: [], // [{ word, ar, ex, audio, srs: { interval, ease, reps, nextReview } }]
  mistakes: [], // [{ id, questionAr, promptEn, correctAnswer, explainAr, skill, srs }]
  skillStats: {
    reading: { right: 0, total: 0 },
    listening: { right: 0, total: 0 },
    grammar: { right: 0, total: 0 },
    vocabulary: { right: 0, total: 0 },
    speaking: { right: 0, total: 0 },
  },
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      skillStats: {
        ...structuredClone(DEFAULT_STATE.skillStats),
        ...(parsed.skillStats || {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function recordActivityMinutes(state, addMinutes = 1) {
  const today = getTodayKey();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  let streak = state.streak || 0;

  if (state.lastActiveDate !== today) {
    if (state.lastActiveDate === yesterday) {
      streak += 1;
    } else {
      streak = 1;
    }
  }

  const prevToday = state.minutesByDate?.[today] || 0;
  return {
    ...state,
    streak,
    lastActiveDate: today,
    minutesByDate: {
      ...(state.minutesByDate || {}),
      [today]: prevToday + addMinutes,
    },
  };
}

export function getWeakPoints(skillStats) {
  const labels = {
    reading: 'القراءة والفهم',
    listening: 'الاستماع',
    grammar: 'القواعد',
    vocabulary: 'المفردات',
    speaking: 'التحدث',
  };
  const weak = [];
  for (const [key, val] of Object.entries(skillStats || {})) {
    if (val.total >= 2) {
      const pct = Math.round((val.right / val.total) * 100);
      if (pct < 75) {
        weak.push({ skill: key, label: labels[key] || key, pct, right: val.right, total: val.total });
      }
    }
  }
  return weak.sort((a, b) => a.pct - b.pct);
}

export function exportBackup(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `english-buddy-backup-${getTodayKey()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseBackupFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (typeof data !== 'object' || data === null) throw new Error('ملف غير صالح');
        resolve({
          ...structuredClone(DEFAULT_STATE),
          ...data,
          skillStats: {
            ...structuredClone(DEFAULT_STATE.skillStats),
            ...(data.skillStats || {}),
          },
        });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
    reader.readAsText(file);
  });
}
