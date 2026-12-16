import { useState } from 'react';
import { ArrowRight, Volume2, BookmarkPlus, BookmarkCheck, CheckCircle2 } from 'lucide-react';
import { playAudio } from '../utils/audio';
import HighlightText from './HighlightText';
import ListeningSection from './ListeningSection';
import ReadingSection from './ReadingSection';
import SpeakingSection from './SpeakingSection';
import QuizSection from './QuizSection';

const TABS = [
  { id: 'vocab', label: 'الكلمات' },
  { id: 'grammar', label: 'القواعد' },
  { id: 'listening', label: 'الاستماع' },
  { id: 'reading', label: 'القراءة' },
  { id: 'speaking', label: 'التحدث' },
  { id: 'quiz', label: 'الاختبار' },
];

export default function UnitHubView({
  unit,
  activeTab,
  setActiveTab,
  completedSteps,
  savedWords,
  onSaveWord,
  onCompleteSection,
  onAnswerQuestion,
  onRecordSpeaking,
  onBack,
}) {
  const [playingKey, setPlayingKey] = useState('');
  const [wordRange, setWordRange] = useState({ start: -1, len: 0 });

  const playWithHighlight = async (key, audioId, text) => {
    setPlayingKey(key);
    await playAudio(audioId, text, 0.95, (start, len) => setWordRange({ start, len }));
    setPlayingKey('');
    setWordRange({ start: -1, len: 0 });
  };

  const isDone = (sec) => Boolean(completedSteps?.[`${unit.id}_${sec}`]);
  const isSaved = (w) => savedWords.some((s) => s.word.toLowerCase() === w.toLowerCase());

  const goNextTab = (current) => {
    onCompleteSection(unit.id, current);
    const idx = TABS.findIndex((t) => t.id === current);
    if (idx >= 0 && idx + 1 < TABS.length) {
      setActiveTab(TABS[idx + 1].id);
    }
  };

  return (
    <div className="main-content">
      {/* Header */}
      <div className="row-between">
        <button className="btn btn-sm btn-secondary" onClick={onBack}>
          <ArrowRight size={18} />
          المسار
        </button>
        <div style={{ textAlign: 'left' }}>
          <span className="pill primary">{unit.level}</span>
        </div>
      </div>

      <div>
        <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>{unit.titleAr}</h2>
        <div className="ltr muted" style={{ fontSize: '0.88rem' }}>{unit.titleEn}</div>
      </div>

      {/* Horizontal Scrollable Section Tabs */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
        {TABS.map((t) => {
          const active = activeTab === t.id;
          const done = isDone(t.id);
          return (
            <button
              key={t.id}
              className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flexShrink: 0 }}
              onClick={() => setActiveTab(t.id)}
            >
              {done && <CheckCircle2 size={15} />}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Section 1: Vocabulary */}
      {activeTab === 'vocab' && (
        <div className="stack">
          {unit.vocabulary.map((v) => (
            <div key={v.word} className="card stack" style={{ gap: 8 }}>
              <div className="row-between">
                <div>
                  <span className="ltr" style={{ fontSize: '1.25rem', fontWeight: 800 }}>{v.word}</span>
                  <span className="muted" style={{ marginRight: 8, fontSize: '0.85rem' }}>({v.phon})</span>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button
                    className="icon-btn"
                    onClick={() => playAudio(v.audio, v.word, 0.95)}
                    aria-label={`Listen to ${v.word}`}
                  >
                    <Volume2 size={18} />
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => onSaveWord(v)}
                    disabled={isSaved(v.word)}
                    title="حفظ في قاموسي"
                  >
                    {isSaved(v.word) ? <BookmarkCheck size={18} color="var(--primary)" /> : <BookmarkPlus size={18} />}
                  </button>
                </div>
              </div>
              <div style={{ fontWeight: 700, color: 'var(--primary-text)', fontSize: '1.05rem' }}>{v.ar}</div>
              <div className="muted" style={{ fontSize: '0.88rem' }}>{v.noteAr}</div>
              <div
                className="card row-between"
                style={{ padding: '8px 12px', background: 'var(--surface-2)', boxShadow: 'none' }}
              >
                <span className="ltr" style={{ fontSize: '0.94rem' }}>
                  <HighlightText
                    text={v.ex}
                    wordRange={playingKey === `v_${v.word}` ? wordRange : null}
                  />
                </span>
                <button
                  className="btn btn-sm btn-soft"
                  onClick={() => playWithHighlight(`v_${v.word}`, v.exAudio, v.ex)}
                >
                  <Volume2 size={16} />
                </button>
              </div>
            </div>
          ))}
          <button className="btn btn-primary btn-block" onClick={() => goNextTab('vocab')}>
            <CheckCircle2 size={20} />
            أنهيت الكلمات — انتقل للقواعد
          </button>
        </div>
      )}

      {/* Section 2: Grammar */}
      {activeTab === 'grammar' && (
        <div className="stack">
          {unit.grammar.map((g) => (
            <div key={g.id} className="card stack">
              <div className="pill" style={{ alignSelf: 'flex-start' }}>{g.sourceRef}</div>
              <h3 className="card-title" style={{ margin: 0 }}>{g.titleAr}</h3>
              <div style={{ whiteSpace: 'pre-line' }}>{g.explainAr}</div>
              {g.tipAr && (
                <div className="card" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent)', boxShadow: 'none', padding: 12 }}>
                  💡 {g.tipAr}
                </div>
              )}
              <div className="stack" style={{ gap: 8 }}>
                {g.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="card row-between"
                    style={{ padding: 12, background: 'var(--surface-2)', boxShadow: 'none' }}
                  >
                    <div>
                      <div className="ltr" style={{ fontWeight: 600 }}>
                        <HighlightText
                          text={ex.en}
                          wordRange={playingKey === `g_${g.id}_${i}` ? wordRange : null}
                        />
                      </div>
                      <div className="muted" style={{ fontSize: '0.86rem' }}>{ex.ar}</div>
                    </div>
                    <button className="icon-btn" onClick={() => playWithHighlight(`g_${g.id}_${i}`, ex.audio, ex.en)}>
                      <Volume2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <button className="btn btn-primary btn-block" onClick={() => goNextTab('grammar')}>
            <CheckCircle2 size={20} />
            فهمت القواعد — انتقل للاستماع
          </button>
        </div>
      )}

      {/* Section 3: Listening */}
      {activeTab === 'listening' && (
        <ListeningSection
          tracks={unit.listening}
          onAnswerQuestion={onAnswerQuestion}
          isDone={isDone('listening')}
          onCompleteSection={() => goNextTab('listening')}
        />
      )}

      {/* Section 4: Reading */}
      {activeTab === 'reading' && (
        <ReadingSection
          stories={unit.reading}
          savedWords={savedWords}
          onSaveWord={onSaveWord}
          onAnswerQuestion={onAnswerQuestion}
          isDone={isDone('reading')}
          onCompleteSection={() => goNextTab('reading')}
        />
      )}

      {/* Section 5: Speaking */}
      {activeTab === 'speaking' && (
        <SpeakingSection
          items={unit.speaking}
          isDone={isDone('speaking')}
          onRecordSpeaking={onRecordSpeaking}
          onCompleteSection={() => goNextTab('speaking')}
        />
      )}

      {/* Section 6: Unit Quiz */}
      {activeTab === 'quiz' && (
        <QuizSection
          questions={unit.quiz}
          isDone={isDone('quiz')}
          onAnswerQuestion={onAnswerQuestion}
          onCompleteSection={() => onCompleteSection(unit.id, 'quiz')}
        />
      )}
    </div>
  );
}
