import { BookOpen, Headphones, CheckCircle2, Lock, AlertTriangle, Play, Library } from 'lucide-react';
import { LEVELS, UNITS } from '../data/curriculum';
import { getTodayKey, getWeakPoints } from '../utils/storage';

const UNIT_SECTIONS = ['vocab', 'grammar', 'listening', 'reading', 'speaking', 'quiz'];

export default function HomePathView({ state, onOpenUnit, onOpenBook }) {
  const todayMin = state.minutesByDate?.[getTodayKey()] || 0;
  const goalMin = state.dailyGoalMinutes || 15;
  const goalPct = Math.min(100, Math.round((todayMin / goalMin) * 100));
  const weakPoints = getWeakPoints(state.skillStats);

  const getUnitProgress = (unitId) => {
    const doneCount = UNIT_SECTIONS.filter((sec) => state.completedSteps?.[`${unitId}_${sec}`]).length;
    return { doneCount, total: UNIT_SECTIONS.length, pct: Math.round((doneCount / UNIT_SECTIONS.length) * 100) };
  };

  return (
    <div className="main-content">
      {/* Daily Goal Card */}
      <div className="card stack">
        <div className="row-between">
          <div>
            <div className="card-title" style={{ margin: 0 }}>هدفك اليومي</div>
            <div className="muted">
              {todayMin} من {goalMin} دقيقة النهاردة
            </div>
          </div>
          <span className="pill primary">{goalPct}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${goalPct}%` }} />
        </div>

        <div className="grid-2" style={{ marginTop: 4 }}>
          <button
            className="btn btn-soft btn-sm"
            onClick={() => onOpenUnit('a1_u1', 'listening')}
          >
            <Headphones size={18} />
            تدريب الاستماع
          </button>
          <button
            className="btn btn-soft btn-sm"
            onClick={() => onOpenUnit('a1_u1', 'reading')}
          >
            <BookOpen size={18} />
            قصة قراءة تفاعلية
          </button>
        </div>
        {onOpenBook && (
          <button className="btn btn-primary btn-block" onClick={onOpenBook}>
            <Library size={18} />
            مذاكرة كتاب القواعد كامل (25 فصل + الملاحق)
          </button>
        )}
      </div>

      {/* Weak Points Alert */}
      {weakPoints.length > 0 && (
        <div className="card" style={{ borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
          <div className="row" style={{ marginBottom: 4 }}>
            <AlertTriangle size={18} color="var(--accent)" />
            <strong>نقطة تحتاج تقوية: {weakPoints[0].label}</strong>
          </div>
          <div className="muted" style={{ color: 'var(--text)' }}>
            دقتك الحالية {weakPoints[0].pct}% — جرب تتمرن عليها 5 دقائق دلوقتي.
          </div>
        </div>
      )}

      {/* Learning Path A1 - C1 */}
      <div className="card-title" style={{ margin: '4px 0 0' }}>مسار التعلم (A1 → C1)</div>

      {LEVELS.map((lvl) => {
        const levelUnits = UNITS.filter((u) => u.level === lvl.id);
        const isRecommended = state.level === lvl.id;
        return (
          <div key={lvl.id} className="stack" style={{ gap: 8 }}>
            <div className="row-between" style={{ paddingInline: 2 }}>
              <div>
                <strong style={{ fontSize: '1rem' }}>{lvl.title}</strong>
                <div className="muted" style={{ fontSize: '0.84rem' }}>{lvl.desc}</div>
              </div>
              {isRecommended && <span className="pill accent">مستواك الحالي</span>}
            </div>

            {levelUnits.map((unit) => {
              const prog = getUnitProgress(unit.id);
              return (
                <div
                  key={unit.id}
                  className="card stack"
                  style={{ opacity: unit.ready ? 1 : 0.72 }}
                >
                  <div className="row-between">
                    <div>
                      <div className="row" style={{ gap: 6 }}>
                        <span className="pill primary">{unit.level}</span>
                        <strong style={{ fontSize: '1.02rem' }}>{unit.titleAr}</strong>
                      </div>
                      <div className="ltr muted" style={{ fontSize: '0.84rem', marginTop: 2 }}>
                        {unit.titleEn}
                      </div>
                    </div>
                    {unit.ready ? (
                      prog.doneCount === prog.total ? (
                        <CheckCircle2 size={24} color="var(--success)" />
                      ) : (
                        <span className="pill">{prog.doneCount}/{prog.total}</span>
                      )
                    ) : (
                      <Lock size={20} color="var(--text-muted)" />
                    )}
                  </div>

                  <p className="muted" style={{ margin: 0 }}>{unit.descAr}</p>

                  {unit.ready ? (
                    <>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${prog.pct}%` }} />
                      </div>
                      <button
                        className="btn btn-primary btn-block"
                        onClick={() => onOpenUnit(unit.id, 'vocab')}
                      >
                        <Play size={18} />
                        {prog.doneCount > 0 ? 'كمّل الوحدة' : 'ابدأ الوحدة'}
                      </button>
                    </>
                  ) : (
                    <div className="pill" style={{ alignSelf: 'flex-start' }}>
                      قريباً في التحديث القادم
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
