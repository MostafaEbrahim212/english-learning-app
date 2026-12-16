import { useState, useMemo } from 'react';
import { Search, Volume2, BookmarkPlus, BookmarkCheck, Trash2, RotateCw } from 'lucide-react';
import { DICTIONARY } from '../data/dictionary';
import { playAudio } from '../utils/audio';
import { isDue } from '../utils/srs';

export default function DictionaryReviewView({
  initialTab = 'dict',
  savedWords,
  mistakes,
  onSaveWord,
  onRemoveWord,
  onReviewWord,
  onReviewMistake,
}) {
  const [tab, setTab] = useState(initialTab); // dict | saved | srs
  const [query, setQuery] = useState('');
  const [flipped, setFlipped] = useState(false);

  const dictEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = Object.entries(DICTIONARY).map(([word, info]) => ({ word, ...info }));
    if (!q) return list.slice(0, 40);
    return list.filter((e) => e.word.includes(q) || e.ar.includes(q)).slice(0, 40);
  }, [query]);

  const isSaved = (w) => savedWords.some((s) => s.word.toLowerCase() === w.toLowerCase());

  // SRS queue: due saved words + due mistakes
  const dueItems = useMemo(() => {
    const wItems = savedWords
      .filter((w) => isDue(w.srs))
      .map((w) => ({ kind: 'word', key: `w_${w.word}`, data: w }));
    const mItems = mistakes
      .filter((m) => isDue(m.srs))
      .map((m) => ({ kind: 'mistake', key: `m_${m.id}`, data: m }));
    return [...wItems, ...mItems];
  }, [savedWords, mistakes]);

  const currentDue = dueItems[0];

  return (
    <div className="main-content">
      <div className="grid-2" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <button className={`btn btn-sm ${tab === 'dict' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('dict')}>
          القاموس
        </button>
        <button className={`btn btn-sm ${tab === 'saved' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('saved')}>
          كلماتي ({savedWords.length})
        </button>
        <button className={`btn btn-sm ${tab === 'srs' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('srs')}>
          مراجعة ({dueItems.length})
        </button>
      </div>

      {/* Tab 1: Dictionary */}
      {tab === 'dict' && (
        <div className="stack">
          <div style={{ position: 'relative' }}>
            <input
              className="input-box"
              style={{ paddingRight: 40 }}
              placeholder="ابحث بالإنجليزي أو العربي..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Search size={18} style={{ position: 'absolute', right: 12, top: 15, color: 'var(--text-muted)' }} />
          </div>

          {dictEntries.map((e) => (
            <div key={e.word} className="card stack" style={{ gap: 6 }}>
              <div className="row-between">
                <div>
                  <span className="ltr" style={{ fontSize: '1.15rem', fontWeight: 800 }}>{e.word}</span>
                  <span className="pill" style={{ marginRight: 8 }}>{e.pos}</span>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button className="icon-btn" onClick={() => playAudio(e.audio, e.word, 0.95)}>
                    <Volume2 size={18} />
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => onSaveWord(e)}
                    disabled={isSaved(e.word)}
                  >
                    {isSaved(e.word) ? <BookmarkCheck size={18} color="var(--primary)" /> : <BookmarkPlus size={18} />}
                  </button>
                </div>
              </div>
              <div style={{ fontWeight: 700, color: 'var(--primary-text)' }}>{e.ar}</div>
              {e.ex && <div className="ltr muted" style={{ fontSize: '0.88rem' }}>{e.ex}</div>}
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Saved Words */}
      {tab === 'saved' && (
        <div className="stack">
          {savedWords.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 24 }}>
              <p className="muted" style={{ margin: 0 }}>
                لسه مفيش كلمات محفوظة. اضغط على أي كلمة في قصص القراءة أو القاموس لحفظها هنا!
              </p>
            </div>
          ) : (
            savedWords.map((w) => (
              <div key={w.word} className="card row-between">
                <div>
                  <div className="ltr" style={{ fontWeight: 800, fontSize: '1.1rem' }}>{w.word}</div>
                  <div style={{ color: 'var(--primary-text)', fontWeight: 600 }}>{w.ar}</div>
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button className="icon-btn" onClick={() => playAudio(w.audio, w.word, 0.95)}>
                    <Volume2 size={18} />
                  </button>
                  <button className="icon-btn" onClick={() => onRemoveWord(w.word)} title="حذف">
                    <Trash2 size={18} color="var(--danger)" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Spaced Repetition Review */}
      {tab === 'srs' && (
        <div className="stack">
          {!currentDue ? (
            <div className="card stack" style={{ textAlign: 'center', padding: 24 }}>
              <div style={{ fontSize: '2.2rem' }}>✅</div>
              <h3 style={{ margin: 0 }}>خلصت كل مراجعاتك دلوقتي!</h3>
              <p className="muted" style={{ margin: 0 }}>
                احفظ كلمات جديدة من القراءة أو حل اختبارات عشان تظهر لك هنا في أوقات متباعدة ذكية.
              </p>
            </div>
          ) : (
            <div className="card stack" style={{ padding: 22 }}>
              <div className="row-between">
                <span className="pill primary">
                  {currentDue.kind === 'word' ? 'كلمة محفوظة' : 'خطأ سابق للمراجعة'}
                </span>
                <span className="muted">متبقي: {dueItems.length}</span>
              </div>

              {currentDue.kind === 'word' ? (
                <>
                  <div className="row-between" style={{ marginTop: 8 }}>
                    <div className="ltr" style={{ fontSize: '1.6rem', fontWeight: 800 }}>
                      {currentDue.data.word}
                    </div>
                    <button
                      className="icon-btn"
                      onClick={() => playAudio(currentDue.data.audio, currentDue.data.word, 0.95)}
                    >
                      <Volume2 size={20} />
                    </button>
                  </div>
                  {flipped && (
                    <div className="card stack" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
                      <strong style={{ fontSize: '1.15rem', color: 'var(--primary-text)' }}>
                        {currentDue.data.ar}
                      </strong>
                      {currentDue.data.ex && <div className="ltr muted">{currentDue.data.ex}</div>}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div style={{ fontWeight: 700, marginTop: 8 }}>{currentDue.data.questionAr}</div>
                  {currentDue.data.promptEn && (
                    <div className="card ltr" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
                      {currentDue.data.promptEn}
                    </div>
                  )}
                  {flipped && (
                    <div className="card stack" style={{ background: 'var(--success-soft)', boxShadow: 'none' }}>
                      <strong>الإجابة الصح: {currentDue.data.correctAnswer}</strong>
                      <div>{currentDue.data.explainAr}</div>
                    </div>
                  )}
                </>
              )}

              {!flipped ? (
                <button className="btn btn-primary btn-block" onClick={() => setFlipped(true)}>
                  <RotateCw size={18} />
                  أظهر الإجابة
                </button>
              ) : (
                <div className="grid-2">
                  {[
                    { id: 'again', label: 'نسيتها (أعدها)', cls: 'btn-danger' },
                    { id: 'hard', label: 'صعبة', cls: 'btn-secondary' },
                    { id: 'good', label: 'كويس', cls: 'btn-soft' },
                    { id: 'easy', label: 'سهلة جداً', cls: 'btn-primary' },
                  ].map((q) => (
                    <button
                      key={q.id}
                      className={`btn btn-sm ${q.cls}`}
                      onClick={() => {
                        setFlipped(false);
                        if (currentDue.kind === 'word') onReviewWord(currentDue.data.word, q.id);
                        else onReviewMistake(currentDue.data.id, q.id);
                      }}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
