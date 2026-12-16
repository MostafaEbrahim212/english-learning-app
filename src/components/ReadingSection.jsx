import { useState } from 'react';
import { Volume2, BookmarkPlus, BookmarkCheck, X, CheckCircle2, XCircle } from 'lucide-react';
import { lookupWord } from '../data/dictionary';
import { playAudio } from '../utils/audio';

export default function ReadingSection({
  stories,
  savedWords,
  onSaveWord,
  onAnswerQuestion,
  onCompleteSection,
  isDone,
}) {
  const [storyIdx, setStoryIdx] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [showAr, setShowAr] = useState(false);
  const [activeWordInfo, setActiveWordInfo] = useState(null);
  const [selected, setSelected] = useState({});
  const [playingParaIdx, setPlayingParaIdx] = useState(-1);
  const [wordRange, setWordRange] = useState({ start: -1, len: 0 });

  const story = stories[storyIdx];
  const isWordSaved = (w) => savedWords.some((item) => item.word.toLowerCase() === w.toLowerCase());

  const handleTapWord = (token) => {
    const info = lookupWord(token);
    if (!info) return;
    setActiveWordInfo(info);
    playAudio(info.audio, info.word, 0.95);
  };

  const handleSelectQ = (q, optId) => {
    if (selected[q.id]) return;
    setSelected((prev) => ({ ...prev, [q.id]: optId }));
    onAnswerQuestion({
      id: q.id,
      skill: 'reading',
      isCorrect: optId === q.correct,
      questionAr: q.qAr,
      promptEn: story.titleEn,
      correctAnswer: q.options.find((o) => o.id === q.correct)?.text || '',
      explainAr: q.explainAr,
    });
  };

  return (
    <div className="stack">
      {stories.length > 1 && (
        <div className="grid-2">
          {stories.map((st, idx) => (
            <button
              key={st.id}
              className={`btn btn-sm ${storyIdx === idx ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStoryIdx(idx)}
            >
              قصة {idx + 1}
            </button>
          ))}
        </div>
      )}

      <div className="card stack">
        <div className="row-between">
          <div>
            <div className="card-title" style={{ margin: 0 }}>{story.titleAr}</div>
            <div className="ltr muted" style={{ fontSize: '0.85rem' }}>{story.titleEn}</div>
          </div>
          <button className="btn btn-sm btn-secondary" onClick={() => setShowAr((v) => !v)}>
            {showAr ? 'إخفاء الترجمة' : 'ترجمة الفقرات'}
          </button>
        </div>

        <div className="pill primary" style={{ borderRadius: 12, padding: '8px 12px' }}>
          👆 {story.hintAr}
        </div>

        <div className="grid-2">
          <button
            className={`btn btn-sm ${speed === 1.0 ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSpeed(1.0)}
          >
            قراءة عادية (1.0x)
          </button>
          <button
            className={`btn btn-sm ${speed === 0.75 ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSpeed(0.75)}
          >
            قراءة بطيئة (0.75x)
          </button>
        </div>

        <div className="stack" style={{ gap: 12 }}>
          {story.paragraphs.map((p, idx) => {
            const tokens = p.en.split(/(\s+)/);
            return (
              <div
                key={idx}
                className="card"
                style={{ padding: 14, background: 'var(--surface-2)', boxShadow: 'none' }}
              >
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <span className="muted" style={{ fontSize: '0.8rem' }}>فقرة {idx + 1}</span>
                  <button
                    className="btn btn-sm btn-soft"
                    onClick={async () => {
                      setPlayingParaIdx(idx);
                      await playAudio(p.audio, p.en, speed, (start, len) =>
                        setWordRange({ start, len })
                      );
                      setPlayingParaIdx(-1);
                      setWordRange({ start: -1, len: 0 });
                    }}
                  >
                    <Volume2 size={16} />
                    اسمع الفقرة
                  </button>
                </div>

                <div className="ltr" style={{ fontSize: '1.08rem', lineHeight: 1.85 }}>
                  {(() => {
                    let cursor = 0;
                    const isParaPlaying = playingParaIdx === idx && wordRange.start >= 0;
                    return tokens.map((tok, tIdx) => {
                      const tokStart = cursor;
                      cursor += tok.length;
                      if (/^\s+$/.test(tok)) return tok;
                      const isActive =
                        activeWordInfo &&
                        tok.toLowerCase().replace(/[^a-z]/g, '') === activeWordInfo.word.toLowerCase();
                      const isSpoken =
                        isParaPlaying &&
                        wordRange.start >= tokStart &&
                        wordRange.start < tokStart + tok.length;
                      return (
                        <span
                          key={tIdx}
                          className={`tappable-word ${isActive ? 'active-word' : ''}`}
                          style={
                            isSpoken
                              ? { background: 'var(--primary)', color: '#ffffff', borderRadius: 5 }
                              : undefined
                          }
                          onClick={() => handleTapWord(tok)}
                        >
                          {tok}
                        </span>
                      );
                    });
                  })()}
                </div>

                {showAr && (
                  <div className="muted" style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    {p.ar}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Reading Questions */}
      <div className="card stack">
        <div className="card-title" style={{ margin: 0 }}>أسئلة الفهم على القراءة</div>
        {story.questions.map((q) => {
          const picked = selected[q.id];
          return (
            <div key={q.id} className="stack" style={{ gap: 8, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
              <strong>{q.qAr}</strong>
              {q.options.map((opt) => {
                const isThis = picked === opt.id;
                const isRight = opt.id === q.correct;
                let cls = 'choice-btn';
                if (picked) {
                  if (isRight) cls += ' correct';
                  else if (isThis) cls += ' wrong';
                }
                return (
                  <button key={opt.id} className={cls} onClick={() => handleSelectQ(q, opt.id)}>
                    <span>{opt.text}</span>
                    {picked && isRight && <CheckCircle2 size={18} />}
                    {picked && isThis && !isRight && <XCircle size={18} />}
                  </button>
                );
              })}
              {picked && (
                <div className="pill" style={{ borderRadius: 12, padding: '8px 12px', justifyContent: 'flex-start' }}>
                  {q.explainAr}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button className="btn btn-primary btn-block" onClick={onCompleteSection}>
        <CheckCircle2 size={20} />
        {isDone ? 'تم إتمام القراءة (اضغط للمتابعة)' : 'أنهيت القراءة ✓'}
      </button>

      {/* Word Lookup Bottom Sheet */}
      {activeWordInfo && (
        <div className="modal-backdrop" onClick={() => setActiveWordInfo(null)}>
          <div className="bottom-sheet stack" onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <div>
                <div className="ltr" style={{ fontSize: '1.45rem', fontWeight: 800 }}>
                  {activeWordInfo.word}
                </div>
                <span className="pill">{activeWordInfo.pos}</span>
              </div>
              <button className="icon-btn" onClick={() => setActiveWordInfo(null)}>
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--primary-text)' }}>
              {activeWordInfo.ar}
            </div>

            {activeWordInfo.ex && (
              <div className="card ltr" style={{ background: 'var(--surface-2)', boxShadow: 'none', padding: 10 }}>
                {activeWordInfo.ex}
              </div>
            )}

            <div className="grid-2">
              <button
                className="btn btn-soft"
                onClick={() => playAudio(activeWordInfo.audio, activeWordInfo.word, 0.95)}
              >
                <Volume2 size={18} />
                اسمع النطق
              </button>
              <button
                className={`btn ${isWordSaved(activeWordInfo.word) ? 'btn-secondary' : 'btn-primary'}`}
                onClick={() => onSaveWord(activeWordInfo)}
                disabled={isWordSaved(activeWordInfo.word)}
              >
                {isWordSaved(activeWordInfo.word) ? (
                  <>
                    <BookmarkCheck size={18} />
                    محفوظة في قاموسك
                  </>
                ) : (
                  <>
                    <BookmarkPlus size={18} />
                    احفظ في قاموسي
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
