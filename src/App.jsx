import { useState, useEffect, useRef } from 'react';
import { Home, BookOpen, Headphones, Bookmark, BarChart3, Sun, Moon, Flame, Library, Volume2, BookmarkPlus, BookmarkCheck, X, Languages } from 'lucide-react';
import { UNITS } from './data/curriculum';
import { loadState, saveState, recordActivityMinutes } from './utils/storage';
import { createInitialSRS, reviewSRS } from './utils/srs';
import { translateSelectionSmart } from './utils/translate';
import { playTranslatorClip, stopAudio, getVoiceSettings } from './utils/audio';
import OnboardingView from './components/OnboardingView';
import HomePathView from './components/HomePathView';
import UnitHubView from './components/UnitHubView';
import GrammarBookView from './components/GrammarBookView';
import DictionaryReviewView from './components/DictionaryReviewView';
import ProgressSettingsView from './components/ProgressSettingsView';

const NAV_STORAGE_KEY = 'english_buddy_nav_v1';
const SCROLL_STORAGE_KEY = 'english_buddy_last_scroll_v1';

function loadSavedNav() {
  try {
    const raw = JSON.parse(localStorage.getItem(NAV_STORAGE_KEY) || '{}');
    return {
      nav: raw.nav || 'home',
      activeUnitId: raw.activeUnitId || 'a1_u1',
      unitTab: raw.unitTab || 'vocab',
    };
  } catch {
    return { nav: 'home', activeUnitId: 'a1_u1', unitTab: 'vocab' };
  }
}

export default function App() {
  const [state, setState] = useState(loadState);
  const [nav, setNav] = useState(() => loadSavedNav().nav); // home | unit | book | reading | listening | dict | progress
  const [activeUnitId, setActiveUnitId] = useState(() => loadSavedNav().activeUnitId);
  const [unitTab, setUnitTab] = useState(() => loadSavedNav().unitTab);
  const [globalWord, setGlobalWord] = useState(null);
  const [selectedSnippet, setSelectedSnippet] = useState('');
  const longPressTimerRef = useRef(null);
  const justLongPressedRef = useRef(false);
  const isFirstRenderRef = useRef(true);

  const clearNativeSelection = () => {
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      // ignore
    }
  };

  const openTranslator = async (text, bookAudioKey = null, surroundingSentence = null) => {
    const trimmed = (text || '').trim().replace(/\s+/g, ' ');
    if (!trimmed || !/[a-zA-Z]/.test(trimmed)) return;

    clearNativeSelection();
    setTimeout(clearNativeSelection, 60);
    setTimeout(clearNativeSelection, 180);
    window.dispatchEvent(new CustomEvent('app:translator-open'));

    const isMultiWord = trimmed.split(' ').length > 1;
    const gender = getVoiceSettings().gender === 'male' ? 'book_male' : 'book_female';

    setSelectedSnippet(null);
    setGlobalWord({
      word: trimmed,
      ar: 'جاري الترجمة...',
      pos: isMultiWord ? 'جملة' : 'word',
      ex: '',
      audio: isMultiWord && bookAudioKey ? `${gender}/${bookAudioKey}` : null,
      isSentence: isMultiWord,
      surroundingSentence: !isMultiWord ? surroundingSentence : null,
      bookAudioKey,
    });

    const info = await translateSelectionSmart(trimmed);
    if (info) {
      // Only attach the paragraph MP3 for multi-word sentences, never for a single word long-press
      const resolvedAudio = info.isSentence && bookAudioKey ? `${gender}/${bookAudioKey}` : info.audio;
      const enriched = {
        ...info,
        audio: resolvedAudio,
        surroundingSentence: !info.isSentence ? surroundingSentence : null,
        bookAudioKey,
      };
      setGlobalWord(enriched);
      if (resolvedAudio) {
        playTranslatorClip(resolvedAudio, '', getVoiceSettings().rate || 1.0);
      }
    }
  };

  const closeTranslator = () => {
    setGlobalWord(null);
    window.dispatchEvent(new CustomEvent('app:translator-close'));
  };

  // Detect highlighted English word or sentence cleanly without interfering with normal clicks
  const checkTextSelection = () => {
    setTimeout(() => {
      if (justLongPressedRef.current || globalWord) {
        clearNativeSelection();
        setSelectedSnippet(null);
        return;
      }
      const selObj = window.getSelection();
      const sel = selObj?.toString()?.trim() || '';
      if (sel && /[a-zA-Z]{2,}/.test(sel) && sel.length <= 450) {
        const anchorEl =
          selObj?.anchorNode?.nodeType === Node.ELEMENT_NODE
            ? selObj.anchorNode
            : selObj?.anchorNode?.parentElement;
        const bookAudioKey = anchorEl?.closest?.('[data-book-audio]')?.getAttribute('data-book-audio') || null;
        setSelectedSnippet({ text: sel, bookAudioKey });
      } else {
        setSelectedSnippet(null);
      }
    }, 30);
  };

  // Long-press (450ms) on any English word opens translator + pronunciation
  const handlePointerDown = (e) => {
    if (e.target.closest('button, input, select, textarea, a')) return;
    clearTimeout(longPressTimerRef.current);
    const clientX = e.clientX;
    const clientY = e.clientY;
    const bookAudioKey = e.target.closest?.('[data-book-audio]')?.getAttribute('data-book-audio') || null;
    longPressTimerRef.current = setTimeout(() => {
      justLongPressedRef.current = true;
      setTimeout(() => {
        justLongPressedRef.current = false;
      }, 650);
      const sel = window.getSelection()?.toString()?.trim();
      if (sel && /[a-zA-Z]/.test(sel)) {
        openTranslator(sel, bookAudioKey);
        return;
      }
      // Extract word at pointer using caretRangeFromPoint / caretPositionFromPoint
      let range = null;
      if (document.caretRangeFromPoint) {
        range = document.caretRangeFromPoint(clientX, clientY);
      } else if (document.caretPositionFromPoint) {
        const pos = document.caretPositionFromPoint(clientX, clientY);
        if (pos) {
          range = document.createRange();
          range.setStart(pos.offsetNode, pos.offset);
        }
      }
      if (range && range.startContainer?.nodeType === Node.TEXT_NODE) {
        const txt = range.startContainer.textContent || '';
        const off = range.startOffset;
        let start = off;
        let end = off;
        while (start > 0 && /[a-zA-Z']/.test(txt[start - 1])) start--;
        while (end < txt.length && /[a-zA-Z']/.test(txt[end])) end++;
        const word = txt.slice(start, end).trim();
        if (word && /[a-zA-Z]{2,}/.test(word)) {
          const blockEl = e.target.closest?.('[data-book-audio], p, li, .ltr');
          const rawBlock = (blockEl?.innerText || '').trim().replace(/\s+/g, ' ');
          const surroundingSentence =
            rawBlock && rawBlock.split(' ').length > 1 && rawBlock.length <= 450 ? rawBlock : null;
          openTranslator(word, bookAudioKey, surroundingSentence);
        }
      }
    }, 450);
  };

  const cancelLongPress = () => {
    clearTimeout(longPressTimerRef.current);
  };

  useEffect(() => {
    saveState(state);
    document.documentElement.setAttribute('data-theme', state.theme || 'light');
  }, [state]);

  // Persist current page & unit tab across refreshes
  useEffect(() => {
    try {
      localStorage.setItem(
        NAV_STORAGE_KEY,
        JSON.stringify({ nav, activeUnitId, unitTab })
      );
    } catch {
      // ignore
    }
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
    } else {
      stopAudio();
      window.scrollTo(0, 0);
    }
  }, [nav, activeUnitId, unitTab]);

  // Save & restore exact scroll position across page refreshes
  useEffect(() => {
    const savedY = Number(localStorage.getItem(SCROLL_STORAGE_KEY) || 0);
    if (savedY > 0) {
      const restore = () => window.scrollTo({ top: savedY, behavior: 'instant' });
      requestAnimationFrame(restore);
      const t = setTimeout(restore, 100);
      // Clean up timeout if unmounted quickly
      var cleanupTimer = t;
    }

    let scrollTimer = null;
    const persistScroll = () => {
      try {
        localStorage.setItem(SCROLL_STORAGE_KEY, String(Math.round(window.scrollY)));
      } catch {
        // ignore
      }
    };
    const onScroll = () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(persistScroll, 150);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('beforeunload', persistScroll);
    return () => {
      clearTimeout(cleanupTimer);
      clearTimeout(scrollTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('beforeunload', persistScroll);
    };
  }, []);

  useEffect(() => {
    const onAppTranslate = (e) => {
      const { text, bookAudioKey } = e.detail || {};
      if (text) openTranslator(text, bookAudioKey || null);
    };
    window.addEventListener('app:translate', onAppTranslate);
    return () => window.removeEventListener('app:translate', onAppTranslate);
  });

  const activeUnit = UNITS.find((u) => u.id === activeUnitId) || UNITS[0];

  const handleOpenUnit = (unitId, tab = 'vocab') => {
    setActiveUnitId(unitId);
    setUnitTab(tab);
    setNav('unit');
  };

  const handleCompleteOnboarding = ({ goal, dailyGoalMinutes, level, placementResult }) => {
    setState((prev) => ({
      ...prev,
      onboarded: true,
      goal,
      dailyGoalMinutes,
      level,
      placementResult,
    }));
  };

  const handleSaveWord = (wordObj) => {
    setState((prev) => {
      if (prev.savedWords.some((w) => w.word.toLowerCase() === wordObj.word.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        savedWords: [
          {
            word: wordObj.word,
            ar: wordObj.ar,
            ex: wordObj.ex || '',
            audio: wordObj.audio || null,
            srs: createInitialSRS(),
          },
          ...prev.savedWords,
        ],
      };
    });
  };

  const handleRemoveWord = (wordStr) => {
    setState((prev) => ({
      ...prev,
      savedWords: prev.savedWords.filter((w) => w.word.toLowerCase() !== wordStr.toLowerCase()),
    }));
  };

  const handleReviewWord = (wordStr, quality) => {
    setState((prev) =>
      recordActivityMinutes(
        {
          ...prev,
          savedWords: prev.savedWords.map((w) =>
            w.word === wordStr ? { ...w, srs: reviewSRS(w.srs, quality) } : w
          ),
        },
        1
      )
    );
  };

  const handleReviewMistake = (mistakeId, quality) => {
    setState((prev) =>
      recordActivityMinutes(
        {
          ...prev,
          mistakes: prev.mistakes.map((m) =>
            m.id === mistakeId ? { ...m, srs: reviewSRS(m.srs, quality) } : m
          ),
        },
        1
      )
    );
  };

  const handleCompleteSection = (unitId, section) => {
    setState((prev) =>
      recordActivityMinutes(
        {
          ...prev,
          completedSteps: {
            ...prev.completedSteps,
            [`${unitId}_${section}`]: true,
          },
        },
        3
      )
    );
  };

  const handleCompleteBookChapter = (chapterId) => {
    setState((prev) =>
      recordActivityMinutes(
        {
          ...prev,
          completedSteps: {
            ...prev.completedSteps,
            [`book_${chapterId}`]: true,
          },
        },
        5
      )
    );
  };

  const handleAnswerQuestion = ({ id, skill, isCorrect, questionAr, promptEn, correctAnswer, explainAr }) => {
    setState((prev) => {
      const curSkill = prev.skillStats?.[skill] || { right: 0, total: 0 };
      const nextSkill = {
        right: curSkill.right + (isCorrect ? 1 : 0),
        total: curSkill.total + 1,
      };
      let nextMistakes = prev.mistakes;
      if (!isCorrect && !prev.mistakes.some((m) => m.id === id)) {
        nextMistakes = [
          {
            id,
            skill,
            questionAr,
            promptEn,
            correctAnswer,
            explainAr,
            srs: createInitialSRS(),
          },
          ...prev.mistakes,
        ];
      }
      return recordActivityMinutes(
        {
          ...prev,
          skillStats: { ...prev.skillStats, [skill]: nextSkill },
          mistakes: nextMistakes,
        },
        1
      );
    });
  };

  const handleRecordSpeaking = (goodMatch) => {
    setState((prev) => {
      const cur = prev.skillStats?.speaking || { right: 0, total: 0 };
      return recordActivityMinutes(
        {
          ...prev,
          skillStats: {
            ...prev.skillStats,
            speaking: {
              right: cur.right + (goodMatch ? 1 : 0),
              total: cur.total + 1,
            },
          },
        },
        1
      );
    });
  };

  if (!state.onboarded) {
    return (
      <div className="app-shell">
        <OnboardingView state={state} onComplete={handleCompleteOnboarding} />
      </div>
    );
  }

  return (
    <div
      className="app-shell"
      style={globalWord ? { userSelect: 'none', WebkitUserSelect: 'none' } : undefined}
      onPointerDown={handlePointerDown}
      onPointerUp={() => {
        cancelLongPress();
        checkTextSelection();
      }}
      onPointerMove={cancelLongPress}
      onPointerCancel={cancelLongPress}
    >
      {/* Top Bar */}
      <header className="top-bar">
        <div className="top-bar-brand">
          <span>🎧</span>
          <span>رفيقك للإنجليزية</span>
        </div>
        <div className="top-bar-stats">
          <span className="pill accent">
            <Flame size={15} />
            {state.streak || 0}
          </span>
          <button
            className="icon-btn"
            style={{ width: 38, height: 38 }}
            onClick={() => setState((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))}
            aria-label="تبديل المظهر"
          >
            {state.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {/* Main Views */}
      {nav === 'home' && <HomePathView state={state} onOpenUnit={handleOpenUnit} onOpenBook={() => setNav('book')} />}

      {nav === 'book' && (
        <GrammarBookView
          completedSteps={state.completedSteps}
          onCompleteChapter={handleCompleteBookChapter}
        />
      )}

      {nav === 'unit' && (
        <UnitHubView
          unit={activeUnit}
          activeTab={unitTab}
          setActiveTab={setUnitTab}
          completedSteps={state.completedSteps}
          savedWords={state.savedWords}
          onSaveWord={handleSaveWord}
          onCompleteSection={handleCompleteSection}
          onAnswerQuestion={handleAnswerQuestion}
          onRecordSpeaking={handleRecordSpeaking}
          onBack={() => setNav('home')}
        />
      )}

      {nav === 'dict' && (
        <DictionaryReviewView
          savedWords={state.savedWords}
          mistakes={state.mistakes}
          onSaveWord={handleSaveWord}
          onRemoveWord={handleRemoveWord}
          onReviewWord={handleReviewWord}
          onReviewMistake={handleReviewMistake}
        />
      )}

      {nav === 'progress' && (
        <ProgressSettingsView
          state={state}
          onToggleTheme={() => setState((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))}
          onUpdateGoal={(m) => setState((p) => ({ ...p, dailyGoalMinutes: m }))}
          onRetakePlacement={() => setState((p) => ({ ...p, onboarded: false }))}
          onImportState={(imported) => setState(imported)}
        />
      )}

      {/* Floating Pill when user highlights any word or sentence */}
      {selectedSnippet && !globalWord && (
        <div
          style={{
            position: 'fixed',
            bottom: nav === 'book' ? 148 : 84,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 55,
            display: 'flex',
            gap: 8,
            background: 'var(--surface)',
            border: '1.5px solid var(--primary)',
            padding: '8px 12px',
            borderRadius: 999,
            boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
          }}
        >
          <button
            className="btn btn-sm btn-primary"
            style={{ minHeight: 36, borderRadius: 999, whiteSpace: 'nowrap' }}
            onClick={() => openTranslator(selectedSnippet.text, selectedSnippet.bookAudioKey)}
          >
            <Languages size={16} />
            ترجمة + قراءة المحدد
          </button>
          <button
            className="icon-btn"
            style={{ width: 36, height: 36, borderRadius: 999 }}
            onClick={() => setSelectedSnippet(null)}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Global Long-Press / Selection Word & Sentence Translator Bottom Sheet */}
      {globalWord && (
        <div className="modal-backdrop" onClick={closeTranslator}>
          <div className="bottom-sheet stack" onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <div style={{ flex: 1 }}>
                <div className="ltr" style={{ fontSize: globalWord.isSentence ? '1.08rem' : '1.45rem', fontWeight: 800 }}>
                  {globalWord.word}
                </div>
                <span className="pill">{globalWord.pos || 'word'}</span>
              </div>
              <button className="icon-btn" onClick={closeTranslator}>
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--primary-text)' }}>
              {globalWord.ar}
            </div>

            {globalWord.ex && (
              <div className="card ltr" style={{ background: 'var(--surface-2)', boxShadow: 'none', padding: 10 }}>
                {globalWord.ex}
              </div>
            )}

            <div className={globalWord.isSentence ? 'stack' : 'grid-2'}>
              <button
                className="btn btn-soft"
                onClick={() => playTranslatorClip(globalWord.audio, globalWord.word, getVoiceSettings().rate || 1.0)}
              >
                <Volume2 size={18} />
                {globalWord.isSentence ? 'اسمع الجملة' : 'اسمع النطق'}
              </button>
              {!globalWord.isSentence && (
                <button
                  className={`btn ${
                    state.savedWords.some((w) => w.word.toLowerCase() === globalWord.word.toLowerCase())
                      ? 'btn-secondary'
                      : 'btn-primary'
                  }`}
                  onClick={() => handleSaveWord(globalWord)}
                  disabled={state.savedWords.some((w) => w.word.toLowerCase() === globalWord.word.toLowerCase())}
                >
                  {state.savedWords.some((w) => w.word.toLowerCase() === globalWord.word.toLowerCase()) ? (
                    <>
                      <BookmarkCheck size={18} />
                      محفوظة
                    </>
                  ) : (
                    <>
                      <BookmarkPlus size={18} />
                      احفظ في قاموسي
                    </>
                  )}
                </button>
              )}
            </div>

            {!globalWord.isSentence && globalWord.surroundingSentence && (
              <button
                className="btn btn-soft"
                style={{ width: '100%' }}
                onClick={() => openTranslator(globalWord.surroundingSentence, globalWord.bookAudioKey)}
              >
                <Languages size={18} />
                ترجم الجملة كاملة
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="bottom-nav" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
        <button className={`nav-item ${nav === 'home' ? 'active' : ''}`} onClick={() => setNav('home')}>
          <Home size={20} />
          <span>المسار</span>
        </button>
        <button className={`nav-item ${nav === 'book' ? 'active' : ''}`} onClick={() => setNav('book')}>
          <Library size={20} />
          <span>الكتاب</span>
        </button>
        <button
          className={`nav-item ${nav === 'unit' && unitTab === 'listening' ? 'active' : ''}`}
          onClick={() => handleOpenUnit(activeUnitId, 'listening')}
        >
          <Headphones size={20} />
          <span>استماع</span>
        </button>
        <button
          className={`nav-item ${nav === 'unit' && unitTab === 'reading' ? 'active' : ''}`}
          onClick={() => handleOpenUnit(activeUnitId, 'reading')}
        >
          <BookOpen size={20} />
          <span>قراءة</span>
        </button>
        <button className={`nav-item ${nav === 'dict' ? 'active' : ''}`} onClick={() => setNav('dict')}>
          <Bookmark size={20} />
          <span>القاموس</span>
        </button>
        <button className={`nav-item ${nav === 'progress' ? 'active' : ''}`} onClick={() => setNav('progress')}>
          <BarChart3 size={20} />
          <span>تقدمي</span>
        </button>
      </nav>
    </div>
  );
}
