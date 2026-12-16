import { useState, useMemo, useEffect, useRef } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ArrowRight,
  Volume2,
  Search,
  Eye,
  EyeOff,
  ChevronLeft,
  Play,
  Pause,
  Square,
  CheckSquare,
  ListChecks,
  Languages,
} from 'lucide-react';
import GRAMMAR_BOOK from '../data/grammarBook.json';
import { BOOK_GUIDES_AR } from '../data/bookGuidesAr';
import {
  playAudio,
  playBookLines,
  pauseAudio,
  resumeAudio,
  stopAudio,
  isBookAudioPausedOrActive,
  getVoiceSettings,
  setVoiceSettings,
} from '../utils/audio';

const BOOK_NAV_KEY = 'english_buddy_book_nav_v1';

function loadBookNav() {
  try {
    const raw = JSON.parse(localStorage.getItem(BOOK_NAV_KEY) || '{}');
    return {
      selectedId: raw.selectedId || null,
      tab: raw.tab || 'guide',
    };
  } catch {
    return { selectedId: null, tab: 'guide' };
  }
}

export default function GrammarBookView({ completedSteps, onCompleteChapter }) {
  const [selectedId, setSelectedId] = useState(() => loadBookNav().selectedId);
  const [tab, setTab] = useState(() => loadBookNav().tab); // guide | full | review | practice
  const [search, setSearch] = useState('');
  const [showAnswers, setShowAnswers] = useState(false);

  // Reader state
  const [readingState, setReadingState] = useState('idle'); // idle | playing | paused
  const [pausedByScroll, setPausedByScroll] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(-1);
  const [wordRange, setWordRange] = useState({ start: -1, len: 0 });
  const [selectMode, setSelectMode] = useState(false);
  const [selectedLines, setSelectedLines] = useState([]);
  const [speed, setSpeed] = useState(() => getVoiceSettings().rate || 1.0);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  const cycleSpeed = (val) => {
    setSpeed(val);
    setVoiceSettings({ rate: val });
    setShowSpeedMenu(false);
  };

  const lineRefs = useRef({});
  const isAutoScrollingRef = useRef(false);
  const autoScrollTimerRef = useRef(null);
  const pausedByTranslatorRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(BOOK_NAV_KEY, JSON.stringify({ selectedId, tab }));
    } catch {
      // ignore
    }
  }, [selectedId, tab]);

  useEffect(() => {
    return () => {
      stopAudio();
      clearTimeout(autoScrollTimerRef.current);
    };
  }, [selectedId, tab]);

  // Smoothly scroll to the active paragraph whenever activeLineIdx changes while playing
  useEffect(() => {
    if (readingState !== 'playing' || activeLineIdx < 0) return;
    const el = lineRefs.current[activeLineIdx];
    if (!el) return;
    isAutoScrollingRef.current = true;
    clearTimeout(autoScrollTimerRef.current);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    autoScrollTimerRef.current = setTimeout(() => {
      isAutoScrollingRef.current = false;
    }, 650);
  }, [activeLineIdx, readingState]);

  // Auto-pause if user manually scrolls away while reading is playing
  useEffect(() => {
    if (readingState !== 'playing') return;
    const handleUserScroll = () => {
      if (isAutoScrollingRef.current) return;
      pauseAudio();
      setReadingState('paused');
      setPausedByScroll(true);
    };
    window.addEventListener('scroll', handleUserScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleUserScroll);
  }, [readingState]);

  const selectedChapter = useMemo(
    () => GRAMMAR_BOOK.find((c) => c.id === selectedId) || null,
    [selectedId]
  );

  const doneCount = useMemo(
    () => GRAMMAR_BOOK.filter((c) => completedSteps?.[`book_${c.id}`]).length,
    [completedSteps]
  );

  const filteredChapters = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return GRAMMAR_BOOK;
    return GRAMMAR_BOOK.filter(
      (c) =>
        c.titleEn.toLowerCase().includes(q) ||
        c.titleAr.includes(q) ||
        c.body.toLowerCase().includes(q)
    );
  }, [search]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const ch of filteredChapters) {
      if (!map.has(ch.part)) map.set(ch.part, []);
      map.get(ch.part).push(ch);
    }
    return Array.from(map.entries());
  }, [filteredChapters]);

  const handleStopReading = () => {
    stopAudio();
    setReadingState('idle');
    setPausedByScroll(false);
    setActiveLineIdx(-1);
    setWordRange({ start: -1, len: 0 });
  };

  const handleReadLines = async (allLines, indicesToRead) => {
    const { rate } = getVoiceSettings();
    setReadingState('playing');
    setPausedByScroll(false);
    await playBookLines(selectedChapter.id, indicesToRead, allLines, {
      rate: rate || 1.05,
      onLineStart: (lineIdx) => {
        setActiveLineIdx(lineIdx);
        setWordRange({ start: -1, len: 0 });
      },
      onWord: (lineIdx, start, len) => {
        setActiveLineIdx(lineIdx);
        setWordRange({ start, len });
      },
      onDone: () => {
        setReadingState('idle');
        setPausedByScroll(false);
        setActiveLineIdx(-1);
        setWordRange({ start: -1, len: 0 });
      },
    });
  };

  const handleTogglePause = () => {
    if (readingState === 'playing') {
      pauseAudio();
      setReadingState('paused');
      setPausedByScroll(false);
    } else if (readingState === 'paused') {
      // Scroll back smoothly to the exact paused paragraph before resuming!
      const el = lineRefs.current[activeLineIdx];
      if (el) {
        isAutoScrollingRef.current = true;
        clearTimeout(autoScrollTimerRef.current);
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        autoScrollTimerRef.current = setTimeout(() => {
          isAutoScrollingRef.current = false;
        }, 650);
      }
      setPausedByScroll(false);
      if (isBookAudioPausedOrActive()) {
        resumeAudio();
        setReadingState('playing');
      } else if (activeLineIdx >= 0 && selectedChapter) {
        const lines = selectedChapter.body
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.length > 2);
        handleReadLines(
          lines,
          lines.slice(activeLineIdx).map((_, k) => activeLineIdx + k)
        );
      }
    }
  };

  // Pause cleanly when translator modal opens, and resume when closed if it was playing
  useEffect(() => {
    const onTranslatorOpen = () => {
      if (readingState === 'playing') {
        pausedByTranslatorRef.current = true;
        pauseAudio();
        setReadingState('paused');
      }
    };
    const onTranslatorClose = () => {
      if (pausedByTranslatorRef.current) {
        pausedByTranslatorRef.current = false;
        if (isBookAudioPausedOrActive()) {
          resumeAudio();
          setReadingState('playing');
        }
      }
    };
    window.addEventListener('app:translator-open', onTranslatorOpen);
    window.addEventListener('app:translator-close', onTranslatorClose);
    return () => {
      window.removeEventListener('app:translator-open', onTranslatorOpen);
      window.removeEventListener('app:translator-close', onTranslatorClose);
    };
  }, [readingState]);

  const toggleLineSelection = (idx) => {
    setSelectedLines((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const renderHighlightedLine = (line, isActive) => {
    if (!isActive || wordRange.start < 0 || wordRange.start >= line.length) {
      return line;
    }
    const start = wordRange.start;
    let end = wordRange.len > 0 ? start + wordRange.len : line.indexOf(' ', start);
    if (end < 0 || end > line.length) end = line.length;
    return (
      <>
        {line.slice(0, start)}
        <mark
          style={{
            background: 'var(--primary)',
            color: '#ffffff',
            borderRadius: 5,
            padding: '1px 3px',
          }}
        >
          {line.slice(start, end)}
        </mark>
        {line.slice(end)}
      </>
    );
  };

  if (selectedChapter) {
    const guide = BOOK_GUIDES_AR[selectedChapter.id];
    const isDone = Boolean(completedSteps?.[`book_${selectedChapter.id}`]);
    const bodyLines = selectedChapter.bodyLines || selectedChapter.body.split('\n').filter((l) => l.trim().length > 0);
    const currentVoice = getVoiceSettings();

    return (
      <div className="main-content" style={{ paddingBottom: readingState !== 'idle' ? 95 : 20 }}>
        <div className="row-between">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => {
              handleStopReading();
              setSelectedId(null);
              setShowAnswers(false);
              setSelectMode(false);
              setSelectedLines([]);
            }}
          >
            <ArrowRight size={18} />
            فهرس الكتاب
          </button>
          <span className="pill primary">
            ص {selectedChapter.start}–{selectedChapter.end}
          </span>
        </div>

        <div>
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>{selectedChapter.titleAr}</h2>
          <div className="ltr muted" style={{ fontSize: '0.86rem' }}>{selectedChapter.titleEn}</div>
        </div>

        {/* Chapter Tabs */}
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
          {[
            { id: 'guide', label: 'الخلاصة بالعربي' },
            { id: 'full', label: 'الكتاب كامل' },
            ...(selectedChapter.quickReview ? [{ id: 'review', label: 'Quick Review' }] : []),
            ...(selectedChapter.practice ? [{ id: 'practice', label: 'التمارين والإجابات' }] : []),
          ].map((t) => (
            <button
              key={t.id}
              className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flexShrink: 0 }}
              onClick={() => {
                handleStopReading();
                setTab(t.id);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Arabic Summary */}
        {tab === 'guide' && guide && (
          <div className="card stack">
            <div className="card-title" style={{ margin: 0 }}>ملخص الفصل بالعربي</div>
            <p style={{ margin: 0 }}>{guide.summaryAr}</p>
            <div className="card" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent)', boxShadow: 'none', padding: 12 }}>
              💡 <strong>أهم نقطة:</strong> {guide.tipAr}
            </div>
            <button className="btn btn-soft btn-block" onClick={() => setTab('full')}>
              اقرأ واسمع النص الكامل ({selectedChapter.pageCount} صفحة)
              <ChevronLeft size={18} />
            </button>
          </div>
        )}

        {/* Tab 2: Clean, distraction-free full book reader */}
        {tab === 'full' && (
          <div className="stack">
            {/* Minimalist Action Row */}
            <div className="row" style={{ gap: 8 }}>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => handleReadLines(bodyLines, bodyLines.map((_, k) => k))}
              >
                <Play size={18} />
                اقرأ الفصل ({currentVoice.gender === 'male' ? 'Guy' : 'Jenny'})
              </button>
              <button
                className={`btn btn-sm ${selectMode ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setSelectMode((v) => !v);
                  if (selectMode) setSelectedLines([]);
                }}
              >
                <ListChecks size={18} />
                {selectMode ? 'إلغاء' : 'تحديد جمل'}
              </button>
            </div>

            {selectMode && selectedLines.length > 0 && (
              <button
                className="btn btn-soft btn-block"
                onClick={() => handleReadLines(bodyLines, selectedLines)}
              >
                <Play size={18} />
                اقرأ الجمل المحددة ({selectedLines.length})
              </button>
            )}

            <div className="muted" style={{ fontSize: '0.8rem' }}>
              💡 اضغط مطولاً على أي كلمة أو ظلل أي جملة للترجمة والقراءة، واضغط على 🔊 بجانب أي فقرة للبدء منها.
            </div>

            {/* Book Paragraphs */}
            <div className="card stack" style={{ gap: 6 }}>
              {bodyLines.map((line, idx) => {
                const isActive = activeLineIdx === idx;
                const isSelected = selectedLines.includes(idx);
                const isExample = line.includes('✓') || line.includes('✗');
                const isHeading =
                  line.length < 55 &&
                  !line.endsWith('.') &&
                  !line.endsWith(':') &&
                  /^[A-Z]/.test(line.trim());

                return (
                  <div
                    key={idx}
                    data-book-audio={`${selectedChapter.id}_${idx}`}
                    ref={(el) => {
                      if (el) lineRefs.current[idx] = el;
                    }}
                    className="row-between ltr"
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: isActive
                        ? 'var(--primary-soft)'
                        : isSelected
                        ? 'var(--accent-soft)'
                        : isExample
                        ? 'var(--surface-2)'
                        : 'transparent',
                      border: isActive
                        ? '1px solid var(--primary)'
                        : isSelected
                        ? '1px solid var(--accent)'
                        : '1px solid transparent',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    <span
                      onClick={() => {
                        if (selectMode) toggleLineSelection(idx);
                      }}
                      style={{
                        flex: 1,
                        fontSize: isHeading ? '1.05rem' : '0.97rem',
                        fontWeight: isHeading ? 800 : isExample ? 500 : 400,
                        color: isHeading ? 'var(--primary-text)' : 'var(--text)',
                        lineHeight: 1.75,
                        cursor: selectMode ? 'pointer' : 'text',
                        userSelect: selectMode ? 'none' : 'text',
                      }}
                    >
                      {renderHighlightedLine(line, isActive)}
                    </span>

                    {selectMode ? (
                      <button
                        className="icon-btn"
                        style={{ width: 34, height: 34, border: 'none', background: 'transparent' }}
                        onClick={() => toggleLineSelection(idx)}
                      >
                        <CheckSquare size={18} color={isSelected ? 'var(--accent)' : 'var(--text-muted)'} />
                      </button>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <button
                          className="icon-btn"
                          style={{ width: 32, height: 32, border: 'none', background: 'transparent' }}
                          onClick={() =>
                            window.dispatchEvent(
                              new CustomEvent('app:translate', {
                                detail: { text: line, bookAudioKey: `${selectedChapter.id}_${idx}` },
                              })
                            )
                          }
                          title="ترجمة هذه الجملة/الفقرة"
                        >
                          <Languages
                            size={15}
                            color="var(--text-muted)"
                            style={{ opacity: isActive || isExample ? 0.9 : 0.45 }}
                          />
                        </button>
                        <button
                          className="icon-btn"
                          style={{ width: 32, height: 32, border: 'none', background: 'transparent' }}
                          onClick={() => handleReadLines(bodyLines, bodyLines.slice(idx).map((_, k) => idx + k))}
                          title="ابدأ القراءة من هنا"
                        >
                          <Volume2
                            size={16}
                            color={isActive ? 'var(--primary)' : 'var(--text-muted)'}
                            style={{ opacity: isActive || isExample ? 1 : 0.45 }}
                          />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Chapter Navigation Footer */}
            {(() => {
              const curIdx = GRAMMAR_BOOK.findIndex((c) => c.id === selectedChapter.id);
              const prevCh = curIdx > 0 ? GRAMMAR_BOOK[curIdx - 1] : null;
              const nextCh = curIdx >= 0 && curIdx < GRAMMAR_BOOK.length - 1 ? GRAMMAR_BOOK[curIdx + 1] : null;
              return (
                <div className="row-between" style={{ gap: 8, marginTop: 6 }}>
                  <button
                    className="btn btn-sm btn-secondary"
                    style={{ flex: 1 }}
                    disabled={!prevCh}
                    onClick={() => {
                      if (prevCh) {
                        setSelectedId(prevCh.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                  >
                    <ArrowRight size={15} />
                    الفصل السابق
                  </button>
                  <button
                    className="btn btn-sm btn-soft"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  >
                    للأعلى ↑
                  </button>
                  <button
                    className="btn btn-sm btn-primary"
                    style={{ flex: 1 }}
                    disabled={!nextCh}
                    onClick={() => {
                      if (nextCh) {
                        setSelectedId(nextCh.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                  >
                    الفصل التالي
                    <ChevronLeft size={15} />
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {/* Tab 3: Quick Review */}
        {tab === 'review' && (
          <div className="card stack">
            <div className="row-between">
              <div className="card-title" style={{ margin: 0 }}>Quick Review — مراجعة الفصل</div>
              <button
                className="btn btn-sm btn-soft"
                onClick={() => playAudio(null, selectedChapter.quickReview, currentVoice.rate || 1.05)}
              >
                <Volume2 size={16} />
                اسمع المراجعة
              </button>
            </div>
            <div className="ltr" style={{ whiteSpace: 'pre-line', lineHeight: 1.75 }}>
              {selectedChapter.quickReview}
            </div>
          </div>
        )}

        {/* Tab 4: Practice & Answers */}
        {tab === 'practice' && (
          <div className="stack">
            <div className="card stack">
              <div className="row-between">
                <div className="card-title" style={{ margin: 0 }}>Practice — تمارين الفصل</div>
                <button
                  className="btn btn-sm btn-soft"
                  onClick={() => playAudio(null, selectedChapter.practice, currentVoice.rate || 1.05)}
                >
                  <Volume2 size={16} />
                  اسمع التمارين
                </button>
              </div>
              <div className="ltr" style={{ whiteSpace: 'pre-line', lineHeight: 1.75 }}>
                {selectedChapter.practice}
              </div>
            </div>

            {selectedChapter.answers && (
              <div className="card stack">
                <button
                  className="btn btn-soft btn-block"
                  onClick={() => setShowAnswers((v) => !v)}
                >
                  {showAnswers ? <EyeOff size={18} /> : <Eye size={18} />}
                  {showAnswers ? 'إخفاء الإجابات' : 'أظهر الإجابات للتصحيح'}
                </button>
                {showAnswers && (
                  <div
                    className="card ltr"
                    style={{
                      background: 'var(--success-soft)',
                      boxShadow: 'none',
                      whiteSpace: 'pre-line',
                      lineHeight: 1.75,
                    }}
                  >
                    {selectedChapter.answers}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <button
          className={`btn btn-block ${isDone ? 'btn-secondary' : 'btn-primary'}`}
          onClick={() => onCompleteChapter(selectedChapter.id)}
        >
          <CheckCircle2 size={20} />
          {isDone ? 'تمت مذاكرة هذا الفصل ✓' : 'علّم هذا الفصل كمكتمل ✓'}
        </button>

        {/* Sleek Floating Mini-Player when reading is active */}
        {readingState !== 'idle' && (
          <div
            style={{
              position: 'fixed',
              bottom: 'calc(74px + env(safe-area-inset-bottom))',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'calc(100% - 24px)',
              maxWidth: 516,
              background: 'var(--surface)',
              border: '1.5px solid var(--primary)',
              borderRadius: 18,
              padding: '10px 14px',
              boxShadow: '0 8px 28px rgba(0,0,0,0.22)',
              zIndex: 50,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {pausedByScroll && (
              <div style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 700 }}>
                ⏸ توقفت القراءة لتصفحك — اضغط استكمال للرجوع لمكانك
              </div>
            )}
            <div className="row-between">
              <span className="pill primary">
                {activeLineIdx + 1} / {bodyLines.length}
              </span>
              <div className="row" style={{ gap: 6, position: 'relative' }}>
                {/* YouTube-style Speed Pill */}
                <button
                  className="btn btn-sm btn-secondary"
                  style={{ minHeight: 40, padding: '4px 10px', fontWeight: 800 }}
                  onClick={() => setShowSpeedMenu((v) => !v)}
                >
                  {speed}x
                </button>
                {showSpeedMenu && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 48,
                      left: 0,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      padding: 6,
                      display: 'flex',
                      gap: 4,
                      boxShadow: 'var(--shadow)',
                    }}
                  >
                    {[0.75, 1.0, 1.25, 1.5].map((s) => (
                      <button
                        key={s}
                        className={`btn btn-sm ${speed === s ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ minHeight: 34, padding: '2px 8px', fontSize: '0.82rem' }}
                        onClick={() => cycleSpeed(s)}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                )}
                <button className="btn btn-sm btn-primary" style={{ minHeight: 40 }} onClick={handleTogglePause}>
                  {readingState === 'playing' ? <Pause size={16} /> : <Play size={16} />}
                  {readingState === 'playing' ? 'إيقاف مؤقت' : 'استكمال'}
                </button>
                <button className="btn btn-sm btn-danger" style={{ minHeight: 40 }} onClick={handleStopReading}>
                  <Square size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="card stack">
        <div className="row-between">
          <div>
            <div className="card-title" style={{ margin: 0 }}>الكتاب كامل (342 صفحة)</div>
            <div className="muted">English Grammar: A Complete Guide</div>
          </div>
          <span className="pill primary">
            {doneCount} / {GRAMMAR_BOOK.length}
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${Math.round((doneCount / GRAMMAR_BOOK.length) * 100)}%` }}
          />
        </div>

        <div style={{ position: 'relative' }}>
          <input
            className="input-box"
            style={{ paddingRight: 40 }}
            placeholder="ابحث عن أي فصل أو قاعدة (مثل: passive, modals, prepositions)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Search size={18} style={{ position: 'absolute', right: 12, top: 15, color: 'var(--text-muted)' }} />
        </div>
      </div>

      {grouped.map(([partTitle, items]) => (
        <div key={partTitle} className="stack" style={{ gap: 8 }}>
          <strong style={{ paddingInline: 4, fontSize: '0.96rem', color: 'var(--primary-text)' }}>
            {partTitle}
          </strong>
          {items.map((ch) => {
            const done = Boolean(completedSteps?.[`book_${ch.id}`]);
            return (
              <button
                key={ch.id}
                className="card choice-btn"
                style={{ textAlign: 'right', padding: 14 }}
                onClick={() => {
                  setSelectedId(ch.id);
                  setTab('guide');
                  setShowAnswers(false);
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>{ch.titleAr}</div>
                  <div className="ltr muted" style={{ fontSize: '0.82rem' }}>{ch.titleEn}</div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <span className="pill" style={{ fontSize: '0.76rem' }}>
                    {ch.pageCount} ص
                  </span>
                  {done ? (
                    <CheckCircle2 size={20} color="var(--success)" />
                  ) : (
                    <BookOpen size={18} color="var(--text-muted)" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
