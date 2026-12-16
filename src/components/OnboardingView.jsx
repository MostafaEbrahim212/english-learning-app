import { useState } from 'react';
import { Volume2, CheckCircle2, Sparkles, ArrowLeft } from 'lucide-react';
import { PLACEMENT_QUESTIONS, evaluatePlacement } from '../data/placementTest';
import { playAudio } from '../utils/audio';

const GOALS = [
  { id: 'reading_listening', label: 'القراءة والاستماع (مُوصى به لك)' },
  { id: 'conversation', label: 'المحادثة اليومية' },
  { id: 'work', label: 'الشغل والعمل' },
  { id: 'study', label: 'الدراسة' },
  { id: 'travel', label: 'السفر' },
];

export default function OnboardingView({ state, onComplete }) {
  const [step, setStep] = useState('welcome'); // welcome | test | result
  const [goal, setGoal] = useState(state.goal || 'reading_listening');
  const [dailyMin, setDailyMin] = useState(state.dailyGoalMinutes || 15);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);

  const currentQ = PLACEMENT_QUESTIONS[qIndex];

  const handleSelectOption = (optId) => {
    const nextAnswers = { ...answers, [currentQ.id]: optId };
    setAnswers(nextAnswers);

    if (qIndex + 1 < PLACEMENT_QUESTIONS.length) {
      setTimeout(() => setQIndex((i) => i + 1), 220);
    } else {
      const evalRes = evaluatePlacement(nextAnswers);
      setResult(evalRes);
      setStep('result');
    }
  };

  if (step === 'welcome') {
    return (
      <div className="main-content" style={{ paddingTop: 28 }}>
        <div className="card" style={{ textAlign: 'center', padding: 24 }}>
          <div style={{ fontSize: '2.4rem', marginBottom: 8 }}>🎧📖</div>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.45rem', fontWeight: 800 }}>
            أهلاً بك في رفيقك للإنجليزية
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            تطبيق مصمم للمتحدثين بالعربية لتقوية <strong>القراءة والاستماع</strong> بخطوات يومية بسيطة وبدون إنترنت.
          </p>
        </div>

        <div className="card stack">
          <div className="card-title">هدفك الأساسي إيه؟</div>
          <div className="stack" style={{ gap: 8 }}>
            {GOALS.map((g) => (
              <button
                key={g.id}
                className={`choice-btn ${goal === g.id ? 'selected' : ''}`}
                onClick={() => setGoal(g.id)}
              >
                <span>{g.label}</span>
                {goal === g.id && <CheckCircle2 size={20} color="var(--primary)" />}
              </button>
            ))}
          </div>
        </div>

        <div className="card stack">
          <div className="row-between">
            <span className="card-title" style={{ margin: 0 }}>وقتك اليومي</span>
            <span className="pill primary">{dailyMin} دقيقة / يوم</span>
          </div>
          <div className="grid-2">
            {[10, 15, 20, 30].map((m) => (
              <button
                key={m}
                className={`btn btn-sm ${dailyMin === m ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setDailyMin(m)}
              >
                {m} دقيقة
              </button>
            ))}
          </div>
        </div>

        <div className="stack">
          <button className="btn btn-primary btn-block" onClick={() => setStep('test')}>
            <Sparkles size={20} />
            ابدأ اختبار تحديد المستوى (دقيقتين)
          </button>
          <button
            className="btn btn-secondary btn-block"
            onClick={() => onComplete({ goal, dailyGoalMinutes: dailyMin, level: 'A1', placementResult: null })}
          >
            ابدأ من مستوى المبتدئ (A1) مباشرة
          </button>
        </div>
      </div>
    );
  }

  if (step === 'test') {
    const pct = Math.round(((qIndex + 1) / PLACEMENT_QUESTIONS.length) * 100);
    return (
      <div className="main-content" style={{ paddingTop: 20 }}>
        <div className="row-between">
          <span className="pill primary">اختبار تحديد المستوى</span>
          <span className="muted">
            سؤال {qIndex + 1} من {PLACEMENT_QUESTIONS.length}
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>

        <div className="card stack">
          <div className="row-between">
            <span className="pill">{currentQ.level}</span>
            <span className="muted">
              {currentQ.skill === 'listening'
                ? 'استماع'
                : currentQ.skill === 'reading'
                ? 'قراءة'
                : currentQ.skill === 'grammar'
                ? 'قواعد'
                : 'مفردات'}
            </span>
          </div>

          <h2 className="card-title" style={{ margin: 0 }}>{currentQ.questionAr}</h2>

          {currentQ.type === 'listening_mcq' && (
            <button
              className="btn btn-soft btn-block"
              onClick={() => playAudio(currentQ.audio, currentQ.audioText, 0.95)}
            >
              <Volume2 size={22} />
              اضغط لسماع الجملة
            </button>
          )}

          {currentQ.passageEn && (
            <div className="card ltr" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
              {currentQ.passageEn}
            </div>
          )}

          {currentQ.promptEn && (
            <div className="card ltr" style={{ background: 'var(--surface-2)', boxShadow: 'none', fontWeight: 600 }}>
              {currentQ.promptEn}
            </div>
          )}

          <div className="stack" style={{ gap: 8 }}>
            {currentQ.options.map((opt) => (
              <button
                key={opt.id}
                className={`choice-btn ${answers[currentQ.id] === opt.id ? 'selected' : ''}`}
                onClick={() => handleSelectOption(opt.id)}
              >
                <span className={/^[A-Za-z]/.test(opt.text) ? 'ltr' : ''}>{opt.text}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content" style={{ paddingTop: 28 }}>
      <div className="card stack" style={{ textAlign: 'center', padding: 24 }}>
        <div style={{ fontSize: '2.4rem' }}>🎯</div>
        <h2 style={{ margin: 0, fontWeight: 800 }}>مستواك المقترح: {result.level}</h2>
        <p style={{ margin: 0 }}>{result.summaryAr}</p>
        <div className="grid-2" style={{ marginTop: 8 }}>
          <div className="card" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
            <div className="muted">القراءة</div>
            <strong style={{ fontSize: '1.2rem' }}>{result.readingScore}</strong>
          </div>
          <div className="card" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
            <div className="muted">الاستماع</div>
            <strong style={{ fontSize: '1.2rem' }}>{result.listeningScore}</strong>
          </div>
        </div>
      </div>

      <button
        className="btn btn-primary btn-block"
        onClick={() =>
          onComplete({
            goal,
            dailyGoalMinutes: dailyMin,
            level: result.level,
            placementResult: result,
          })
        }
      >
        ابدأ التعلم الآن
        <ArrowLeft size={20} />
      </button>
    </div>
  );
}
