import { useRef, useState } from 'react';
import { Moon, Sun, Download, Upload, RotateCcw, Award, Flame, Target, Volume2, Sliders } from 'lucide-react';
import { CONTENT_SOURCES } from '../data/curriculum';
import { exportBackup, parseBackupFile, getTodayKey, getWeakPoints } from '../utils/storage';
import { getVoiceSettings, setVoiceSettings, playAudio } from '../utils/audio';

const SKILL_NAMES = {
  reading: 'القراءة والفهم',
  listening: 'الاستماع',
  grammar: 'القواعد',
  vocabulary: 'المفردات',
  speaking: 'التحدث',
};

const SPEED_OPTIONS = [
  { val: 0.75, label: '0.75x' },
  { val: 1.0, label: '1x' },
  { val: 1.25, label: '1.25x' },
  { val: 1.5, label: '1.5x' },
];

export default function ProgressSettingsView({
  state,
  onToggleTheme,
  onUpdateGoal,
  onRetakePlacement,
  onImportState,
}) {
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [vSettings, setVSettings] = useState(getVoiceSettings);

  const updateVoice = (patch) => {
    setVoiceSettings(patch);
    setVSettings(getVoiceSettings());
    setSavedNotice('تم حفظ الإعدادات ✓');
    setTimeout(() => setSavedNotice(''), 2000);
  };

  const todayMin = state.minutesByDate?.[getTodayKey()] || 0;
  const weakPoints = getWeakPoints(state.skillStats);

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await parseBackupFile(file);
      onImportState(imported);
      setMsg('تم استيراد النسخة الاحتياطية بنجاح ✓');
    } catch {
      setMsg('تعذر قراءة الملف — تأكد إنه ملف نسخة احتياطية صحيح.');
    }
    e.target.value = '';
  };

  return (
    <div className="main-content">
      {/* Stats Summary */}
      <div className="grid-2">
        <div className="card" style={{ textAlign: 'center' }}>
          <Flame size={24} color="var(--accent)" />
          <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{state.streak || 0} يوم</div>
          <div className="muted">سلسلة الاستمرار</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <Target size={24} color="var(--primary)" />
          <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>
            {todayMin} / {state.dailyGoalMinutes} د
          </div>
          <div className="muted">هدف النهاردة</div>
        </div>
      </div>

      {/* Skills Breakdown */}
      <div className="card stack">
        <div className="row-between">
          <div className="card-title" style={{ margin: 0 }}>مستواك في المهارات</div>
          <span className="pill primary">المستوى: {state.level}</span>
        </div>
        {Object.entries(state.skillStats || {}).map(([key, val]) => {
          const pct = val.total > 0 ? Math.round((val.right / val.total) * 100) : null;
          return (
            <div key={key} className="stack" style={{ gap: 4 }}>
              <div className="row-between" style={{ fontSize: '0.92rem' }}>
                <span>{SKILL_NAMES[key] || key}</span>
                <span className="muted">{pct !== null ? `${pct}% (${val.right}/${val.total})` : 'لسه مفيش تمارين'}</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${pct ?? 0}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Weak Points */}
      <div className="card stack">
        <div className="card-title" style={{ margin: 0 }}>نقاط الضعف</div>
        {weakPoints.length === 0 ? (
          <div className="muted">ممتاز! مفيش نقاط ضعف مسجلة حالياً (أو كمل تمارين أكثر للتقييم).</div>
        ) : (
          weakPoints.map((w) => (
            <div key={w.skill} className="row-between pill" style={{ borderRadius: 12, padding: '8px 12px' }}>
              <span>{w.label}</span>
              <strong style={{ color: 'var(--danger)' }}>{w.pct}%</strong>
            </div>
          ))
        )}
      </div>

      {/* Voice & Speed Settings (ONLY the 2 locked offline voices) */}
      <div className="card stack">
        <div className="row">
          <Volume2 size={20} color="var(--primary)" />
          <div className="card-title" style={{ margin: 0 }}>الصوت والسرعة (أوفلاين)</div>
        </div>

        <div className="grid-2">
          <button
            className={`btn btn-sm ${vSettings.gender === 'female' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => updateVoice({ gender: 'female' })}
          >
            👩 Jenny (سيدة)
          </button>
          <button
            className={`btn btn-sm ${vSettings.gender === 'male' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => updateVoice({ gender: 'male' })}
          >
            👨 Guy (رجل)
          </button>
        </div>

        <div className="row-between">
          <span>السرعة (مثل يوتيوب):</span>
          <div className="row" style={{ gap: 6 }}>
            {SPEED_OPTIONS.map((r) => (
              <button
                key={r.val}
                className={`btn btn-sm ${vSettings.rate === r.val ? 'btn-primary' : 'btn-secondary'}`}
                style={{ minWidth: 48, padding: '4px 10px' }}
                onClick={() => updateVoice({ rate: r.val })}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <button
          className="btn btn-soft btn-block"
          onClick={() =>
            playAudio(
              vSettings.gender === 'male' ? 'book_male/intro_0' : 'book_female/intro_0',
              '',
              vSettings.rate
            )
          }
        >
          <Volume2 size={18} />
          جرب الصوت الآن
        </button>
        {savedNotice && <div className="pill primary" style={{ alignSelf: 'center' }}>{savedNotice}</div>}
      </div>

      {/* General Settings */}
      <div className="card stack">
        <div className="row">
          <Sliders size={18} color="var(--primary)" />
          <div className="card-title" style={{ margin: 0 }}>الإعدادات العامة</div>
        </div>

        <button className="btn btn-secondary btn-block" onClick={onToggleTheme}>
          {state.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          {state.theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
        </button>

        <div className="row-between">
          <span>الهدف اليومي (دقائق):</span>
          <div className="row" style={{ gap: 6 }}>
            {[10, 15, 20, 30].map((m) => (
              <button
                key={m}
                className={`btn btn-sm ${state.dailyGoalMinutes === m ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onUpdateGoal(m)}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <button className="btn btn-soft btn-block" onClick={onRetakePlacement}>
          <RotateCcw size={18} />
          إعادة اختبار تحديد المستوى
        </button>
      </div>

      {/* Backup Export/Import */}
      <div className="card stack">
        <div className="card-title" style={{ margin: 0 }}>النسخ الاحتياطي (على جهازك)</div>
        <div className="muted" style={{ fontSize: '0.86rem' }}>
          كل تقدمك محفوظ تلقائياً على جهازك. تقدر تحفظ نسخة احتياطية كملف أو ترجعها في أي وقت.
        </div>
        <div className="grid-2">
          <button className="btn btn-secondary" onClick={() => exportBackup(state)}>
            <Download size={18} />
            تصدير نسخة
          </button>
          <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={18} />
            استيراد نسخة
          </button>
        </div>
        <input ref={fileRef} type="file" accept=".json" hidden onChange={handleImport} />
        {msg && <div className="pill primary">{msg}</div>}
      </div>

      {/* Open Content Sources */}
      <div className="card stack">
        <div className="row">
          <Award size={18} color="var(--primary)" />
          <div className="card-title" style={{ margin: 0 }}>مصادر المحتوى والترخيص</div>
        </div>
        {CONTENT_SOURCES.map((src, i) => (
          <div key={i} style={{ fontSize: '0.86rem' }}>
            <strong className="ltr">{src.name}</strong>
            <div className="muted">{src.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
