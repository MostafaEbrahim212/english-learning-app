import { useState, useRef } from 'react';
import { Play, Square, RotateCcw, Eye, EyeOff, Volume2, CheckCircle2, XCircle } from 'lucide-react';
import { playAudio, stopAudio } from '../utils/audio';
import HighlightText from './HighlightText';

export default function ListeningSection({ tracks, onAnswerQuestion, onCompleteSection, isDone }) {
  const [trackIdx, setTrackIdx] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [showText, setShowText] = useState(true);
  const [showAr, setShowAr] = useState(false);
  const [activeLine, setActiveLine] = useState(-1);
  const [wordRange, setWordRange] = useState({ start: -1, len: 0 });
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [selected, setSelected] = useState({});
  const cancelRef = useRef(false);

  const track = tracks[trackIdx];

  const handleStop = () => {
    cancelRef.current = true;
    stopAudio();
    setIsPlayingAll(false);
    setActiveLine(-1);
    setWordRange({ start: -1, len: 0 });
  };

  const handlePlayAll = async () => {
    if (isPlayingAll) {
      handleStop();
      return;
    }
    cancelRef.current = false;
    setIsPlayingAll(true);
    for (let i = 0; i < track.lines.length; i++) {
      if (cancelRef.current) break;
      setActiveLine(i);
      await playAudio(track.lines[i].audio, track.lines[i].en, speed, (start, len) =>
        setWordRange({ start, len })
      );
    }
    if (!cancelRef.current) {
      setActiveLine(-1);
      setWordRange({ start: -1, len: 0 });
      setIsPlayingAll(false);
    }
  };

  const handlePlayLine = async (idx) => {
    cancelRef.current = true;
    setIsPlayingAll(false);
    setActiveLine(idx);
    await playAudio(track.lines[idx].audio, track.lines[idx].en, speed, (start, len) =>
      setWordRange({ start, len })
    );
    setActiveLine(-1);
    setWordRange({ start: -1, len: 0 });
  };

  const handleSelectQ = (q, optId) => {
    if (selected[q.id]) return;
    setSelected((prev) => ({ ...prev, [q.id]: optId }));
    onAnswerQuestion({
      id: q.id,
      skill: 'listening',
      isCorrect: optId === q.correct,
      questionAr: q.qAr,
      promptEn: track.titleEn,
      correctAnswer: q.options.find((o) => o.id === q.correct)?.text || '',
      explainAr: q.explainAr,
    });
  };

  return (
    <div className="stack">
      {/* Track selector if multiple */}
      {tracks.length > 1 && (
        <div className="grid-2">
          {tracks.map((t, idx) => (
            <button
              key={t.id}
              className={`btn btn-sm ${trackIdx === idx ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                handleStop();
                setTrackIdx(idx);
              }}
            >
              مقطع {idx + 1}
            </button>
          ))}
        </div>
      )}

      {/* Player Card */}
      <div className="card stack">
        <div className="row-between">
          <div>
            <div className="card-title" style={{ margin: 0 }}>{track.titleAr}</div>
            <div className="ltr muted" style={{ fontSize: '0.85rem' }}>{track.titleEn}</div>
          </div>
          <span className="pill primary">{track.levelTag}</span>
        </div>

        {/* Speed & Text Controls */}
        <div className="grid-2">
          <button
            className={`btn btn-sm ${speed === 1.0 ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSpeed(1.0)}
          >
            سرعة عادية (1.0x)
          </button>
          <button
            className={`btn btn-sm ${speed === 0.75 ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSpeed(0.75)}
          >
            سرعة بطيئة (0.75x)
          </button>
        </div>

        <div className="row">
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={handlePlayAll}>
            {isPlayingAll ? <Square size={18} /> : <Play size={18} />}
            {isPlayingAll ? 'إيقاف الصوت' : 'تشغيل الحوار كامل'}
          </button>
          <button
            className="icon-btn"
            title={showText ? 'إخفاء النص للتدريب' : 'إظهار النص'}
            onClick={() => setShowText((v) => !v)}
          >
            {showText ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>

        <div className="row-between">
          <span className="muted" style={{ fontSize: '0.82rem' }}>
            {showText ? '💡 جرب تخفي النص وتسمع أولاً عشان تدرب ودنك!' : 'النص مخفي — ركز في السمع، أو اضغط أيقونة العين لإظهاره.'}
          </span>
          {showText && (
            <button className="btn btn-sm btn-secondary" onClick={() => setShowAr((v) => !v)}>
              {showAr ? 'إخفاء العربي' : 'ترجمة عربية'}
            </button>
          )}
        </div>

        {/* Dialogue Lines */}
        <div className="stack" style={{ gap: 8 }}>
          {track.lines.map((line, idx) => {
            const active = activeLine === idx;
            return (
              <div
                key={idx}
                className="card"
                style={{
                  padding: 12,
                  boxShadow: 'none',
                  background: active ? 'var(--primary-soft)' : 'var(--surface-2)',
                  borderColor: active ? 'var(--primary)' : 'var(--border)',
                }}
              >
                <div className="row-between" style={{ marginBottom: showText ? 6 : 0 }}>
                  <span className="pill">{line.speaker}</span>
                  <div className="row" style={{ gap: 6 }}>
                    <button
                      className="btn btn-sm btn-soft"
                      onClick={() => handlePlayLine(idx)}
                      title="إعادة الجملة"
                    >
                      <RotateCcw size={15} />
                      إعادة الجملة
                    </button>
                    <button className="icon-btn" onClick={() => handlePlayLine(idx)} aria-label="Play line">
                      <Volume2 size={18} />
                    </button>
                  </div>
                </div>
                {showText && (
                  <>
                    <div className="ltr" style={{ fontWeight: 600, fontSize: '1rem' }}>
                      <HighlightText
                        text={line.en}
                        wordRange={active ? wordRange : null}
                      />
                    </div>
                    {showAr && (
                      <div className="muted" style={{ marginTop: 4, fontSize: '0.88rem' }}>{line.ar}</div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Listening Questions */}
      <div className="card stack">
        <div className="card-title" style={{ margin: 0 }}>أسئلة الفهم على الاستماع</div>
        {track.questions.map((q) => {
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
        {isDone ? 'تم إتمام الاستماع (اضغط للمتابعة)' : 'أنهيت تدريب الاستماع ✓'}
      </button>
    </div>
  );
}
