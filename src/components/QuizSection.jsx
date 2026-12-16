import { useState } from 'react';
import { Volume2, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { playAudio } from '../utils/audio';

export default function QuizSection({ questions, onAnswerQuestion, onCompleteSection, isDone }) {
  const [qIdx, setQIdx] = useState(0);
  const [selectedMcq, setSelectedMcq] = useState(null);
  const [textInput, setTextInput] = useState('');
  const [orderPicked, setOrderPicked] = useState([]);
  const [checked, setChecked] = useState(false);
  const [isRight, setIsRight] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const q = questions[qIdx];

  const normalize = (s) => s.trim().toLowerCase().replace(/[.!?,]+$/g, '').replace(/\s+/g, ' ');

  const submitAnswer = (correctFlag, correctAnswerText) => {
    setChecked(true);
    setIsRight(correctFlag);
    if (correctFlag) setScore((s) => s + 1);

    onAnswerQuestion({
      id: q.id,
      skill: q.skill,
      isCorrect: correctFlag,
      questionAr: q.questionAr,
      promptEn: q.promptEn || q.answer || '',
      correctAnswer: correctAnswerText,
      explainAr: q.explainAr,
    });
  };

  const handleMcq = (optId) => {
    if (checked) return;
    setSelectedMcq(optId);
    const rightText = q.options.find((o) => o.id === q.correct)?.text || '';
    submitAnswer(optId === q.correct, rightText);
  };

  const handleFillOrListen = () => {
    if (checked || !textInput.trim()) return;
    const val = normalize(textInput);
    const accepted = (q.accept || [q.answer]).map(normalize);
    submitAnswer(accepted.includes(val), q.answer);
  };

  const handleOrderCheck = () => {
    if (checked || orderPicked.length === 0) return;
    const built = normalize(orderPicked.map((i) => q.words[i]).join(' '));
    submitAnswer(built === normalize(q.answer), q.answer);
  };

  const handleNext = () => {
    if (qIdx + 1 < questions.length) {
      setQIdx((i) => i + 1);
      setSelectedMcq(null);
      setTextInput('');
      setOrderPicked([]);
      setChecked(false);
      setIsRight(false);
    } else {
      setFinished(true);
      onCompleteSection();
    }
  };

  const handleRestart = () => {
    setQIdx(0);
    setSelectedMcq(null);
    setTextInput('');
    setOrderPicked([]);
    setChecked(false);
    setIsRight(false);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="card stack" style={{ textAlign: 'center', padding: 24 }}>
        <div style={{ fontSize: '2.5rem' }}>🏆</div>
        <h2 style={{ margin: 0 }}>أحسنت! أنهيت اختبار الوحدة</h2>
        <div className="pill primary" style={{ alignSelf: 'center', fontSize: '1.05rem', padding: '8px 16px' }}>
          نتيجتك: {score} من {questions.length}
        </div>
        <p className="muted" style={{ margin: 0 }}>
          أي سؤال أخطأت فيه تم حفظه تلقائياً في قسم "المراجعة المتباعدة" عشان تراجعه بذكاء.
        </p>
        <button className="btn btn-secondary btn-block" onClick={handleRestart}>
          <RotateCcw size={18} />
          إعادة الاختبار
        </button>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="row-between">
        <span className="pill primary">
          سؤال {qIdx + 1} من {questions.length}
        </span>
        {isDone && <span className="pill">تم اجتيازه مسبقاً ✓</span>}
      </div>

      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${Math.round(((qIdx + 1) / questions.length) * 100)}%` }} />
      </div>

      <div className="card stack">
        <h3 className="card-title" style={{ margin: 0 }}>{q.questionAr}</h3>

        {q.promptEn && (
          <div className="card ltr" style={{ background: 'var(--surface-2)', boxShadow: 'none', fontWeight: 600 }}>
            {q.promptEn}
          </div>
        )}

        {/* Type 1: MCQ */}
        {q.type === 'mcq' && (
          <div className="stack" style={{ gap: 8 }}>
            {q.options.map((opt) => {
              let cls = 'choice-btn';
              if (checked) {
                if (opt.id === q.correct) cls += ' correct';
                else if (selectedMcq === opt.id) cls += ' wrong';
              }
              return (
                <button key={opt.id} className={cls} onClick={() => handleMcq(opt.id)}>
                  <span className={/^[A-Za-z]/.test(opt.text) ? 'ltr' : ''}>{opt.text}</span>
                  {checked && opt.id === q.correct && <CheckCircle2 size={18} />}
                  {checked && selectedMcq === opt.id && opt.id !== q.correct && <XCircle size={18} />}
                </button>
              );
            })}
          </div>
        )}

        {/* Type 2: Fill the blank */}
        {q.type === 'fill' && (
          <div className="stack">
            <input
              className="input-box ltr"
              placeholder="اكتب الكلمة هنا..."
              value={textInput}
              disabled={checked}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleFillOrListen()}
            />
            {!checked && (
              <button className="btn btn-primary" onClick={handleFillOrListen}>
                تحقق من الإجابة
              </button>
            )}
          </div>
        )}

        {/* Type 3: Word Order */}
        {q.type === 'order' && (
          <div className="stack">
            <div
              className="card ltr"
              style={{
                minHeight: 58,
                background: 'var(--surface-2)',
                boxShadow: 'none',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                alignItems: 'center',
              }}
            >
              {orderPicked.length === 0 ? (
                <span className="muted" style={{ fontSize: '0.88rem' }}>اضغط على الكلمات بالترتيب...</span>
              ) : (
                orderPicked.map((wordIdx, pos) => (
                  <button
                    key={pos}
                    className="btn btn-sm btn-soft"
                    disabled={checked}
                    onClick={() => setOrderPicked((p) => p.filter((_, i) => i !== pos))}
                  >
                    {q.words[wordIdx]}
                  </button>
                ))
              )}
            </div>

            <div className="ltr" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {q.words.map((w, idx) => {
                const used = orderPicked.includes(idx);
                return (
                  <button
                    key={idx}
                    className="btn btn-sm btn-secondary"
                    disabled={used || checked}
                    onClick={() => setOrderPicked((p) => [...p, idx])}
                  >
                    {w}
                  </button>
                );
              })}
            </div>

            {!checked && (
              <button className="btn btn-primary" onClick={handleOrderCheck} disabled={orderPicked.length === 0}>
                تحقق من الترتيب
              </button>
            )}
          </div>
        )}

        {/* Type 4: Listen & Type */}
        {q.type === 'listen_type' && (
          <div className="stack">
            <div className="grid-2">
              <button className="btn btn-soft" onClick={() => playAudio(q.audio, q.answer, 1.0)}>
                <Volume2 size={18} />
                سرعة عادية
              </button>
              <button className="btn btn-secondary" onClick={() => playAudio(q.audio, q.answer, 0.75)}>
                <Volume2 size={18} />
                سرعة بطيئة
              </button>
            </div>
            <input
              className="input-box ltr"
              placeholder="اكتب الجملة اللي سمعتها..."
              value={textInput}
              disabled={checked}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleFillOrListen()}
            />
            {!checked && (
              <button className="btn btn-primary" onClick={handleFillOrListen}>
                تحقق من الإجابة
              </button>
            )}
          </div>
        )}

        {/* Feedback + Arabic Explanation */}
        {checked && (
          <div
            className="card stack"
            style={{
              boxShadow: 'none',
              background: isRight ? 'var(--success-soft)' : 'var(--danger-soft)',
              borderColor: isRight ? 'var(--success)' : 'var(--danger)',
            }}
          >
            <strong style={{ color: isRight ? 'var(--success)' : 'var(--danger)' }}>
              {isRight ? 'إجابة صحيحة! ممتاز 👏' : 'إجابة غير صحيحة — والسبب:'}
            </strong>
            <div>{q.explainAr}</div>
            <button className="btn btn-primary" onClick={handleNext}>
              {qIdx + 1 < questions.length ? 'السؤال التالي' : 'عرض النتيجة'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
