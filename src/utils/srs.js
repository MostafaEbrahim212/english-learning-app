// Simple SM-2 Spaced Repetition helper for saved words and quiz mistakes

export function createInitialSRS() {
  return {
    interval: 0,
    ease: 2.5,
    reps: 0,
    nextReview: Date.now(), // due immediately
  };
}

export function isDue(srs) {
  if (!srs || !srs.nextReview) return true;
  return Date.now() >= srs.nextReview;
}

/**
 * quality: 'again' | 'hard' | 'good' | 'easy'
 */
export function reviewSRS(srs = createInitialSRS(), quality) {
  let { interval, ease, reps } = srs;
  const DAY = 24 * 60 * 60 * 1000;

  if (quality === 'again') {
    reps = 0;
    interval = 0;
    return { interval, ease, reps, nextReview: Date.now() + 10 * 60 * 1000 }; // 10 min
  }

  if (reps === 0) {
    interval = 1;
  } else if (reps === 1) {
    interval = 3;
  } else {
    interval = Math.round(interval * ease);
  }

  if (quality === 'hard') {
    interval = Math.max(1, Math.round(interval * 0.7));
    ease = Math.max(1.3, ease - 0.15);
  } else if (quality === 'easy') {
    interval = Math.round(interval * 1.3) + 1;
    ease = Math.min(3.0, ease + 0.15);
  }

  reps += 1;
  return {
    interval,
    ease,
    reps,
    nextReview: Date.now() + interval * DAY,
  };
}
