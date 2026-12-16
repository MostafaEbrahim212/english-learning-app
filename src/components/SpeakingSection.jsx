import { useState, useRef } from 'react';
import { Mic, Square, Volume2, Play, CheckCircle2 } from 'lucide-react';
import { playAudio } from '../utils/audio';
import HighlightText from './HighlightText';

export default function SpeakingSection({ items, onCompleteSection, isDone, onRecordSpeaking }) {
  const [idx, setIdx] = useState(0);
  const [wordRange, setWordRange] = useState({ start: -1, len: 0 });
  const [recording, setRecording] = useState(false);
  const [userAudioUrl, setUserAudioUrl] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);

  const item = items[idx];
  const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  const startRecording = async () => {
    setErrorMsg('');
    setTranscript('');
    setUserAudioUrl(null);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setUserAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      setRecording(true);

      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = 'en-US';
          rec.interimResults = false;
          rec.maxAlternatives = 1;
          rec.onresult = (ev) => {
            const said = ev.results?.[0]?.[0]?.transcript || '';
            setTranscript(said);
            if (onRecordSpeaking) {
              const cleanTarget = item.en.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/);
              const cleanSaid = said.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/);
              const hits = cleanTarget.filter((w) => cleanSaid.includes(w)).length;
              onRecordSpeaking(hits >= Math.ceil(cleanTarget.length * 0.6));
            }
          };
          rec.onerror = () => {};
          rec.start();
          recognitionRef.current = rec;
        } catch {
          // SpeechRecognition optional
        }
      }
    } catch {
      setErrorMsg('من فضلك اسمح للمتصفح باستخدام الميكروفون لتسجيل صوتك.');
    }
  };

  const stopRecording = () => {
    setRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
  };

  const renderWordFeedback = () => {
    if (!transcript) return null;
    const saidWords = transcript.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/);
    const targetWords = item.en.split(/\s+/);
    return (
      <div className="card stack" style={{ background: 'var(--surface-2)', boxShadow: 'none', padding: 12 }}>
        <div className="muted" style={{ fontSize: '0.85rem' }}>تقييم النطق التلقائي:</div>
        <div className="ltr" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: '1.02rem' }}>
          {targetWords.map((w, i) => {
            const clean = w.toLowerCase().replace(/[^a-z]/g, '');
            const matched = saidWords.includes(clean);
            return (
              <span
                key={i}
                style={{
                  padding: '2px 8px',
                  borderRadius: 8,
                  fontWeight: 600,
                  background: matched ? 'var(--success-soft)' : 'var(--accent-soft)',
                  color: matched ? 'var(--success)' : 'var(--accent)',
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
        <div className="ltr muted" style={{ fontSize: '0.85rem' }}>
          You said: "{transcript}"
        </div>
      </div>
    );
  };

  return (
    <div className="stack">
      <div className="row-between">
        <span className="pill primary">جملة {idx + 1} من {items.length}</span>
        <div className="row" style={{ gap: 6 }}>
          {items.map((_, i) => (
            <button
              key={i}
              className={`btn btn-sm ${i === idx ? 'btn-primary' : 'btn-secondary'}`}
              style={{ minWidth: 38, padding: '4px 10px' }}
              onClick={() => {
                setIdx(i);
                setUserAudioUrl(null);
                setTranscript('');
              }}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="card stack">
        <div className="ltr" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
          <HighlightText text={item.en} wordRange={wordRange} />
        </div>
        <div className="muted">{item.ar}</div>

        <button
          className="btn btn-soft btn-block"
          onClick={() =>
            playAudio(item.audio, item.en, 0.95, (start, len) => setWordRange({ start, len }))
          }
        >
          <Volume2 size={20} />
          1. اسمع النطق الأصلي
        </button>

        <button
          className={`btn btn-block ${recording ? 'btn-danger' : 'btn-primary'}`}
          onClick={recording ? stopRecording : startRecording}
        >
          {recording ? <Square size={20} /> : <Mic size={20} />}
          {recording ? 'إيقاف التسجيل' : '2. اضغط وسجل صوتك'}
        </button>

        {errorMsg && <div className="pill" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>{errorMsg}</div>}

        {userAudioUrl && (
          <div className="card stack" style={{ background: 'var(--surface-2)', boxShadow: 'none', padding: 12 }}>
            <div className="row-between">
              <strong>3. قارن صوتك بالأصل:</strong>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => new Audio(userAudioUrl).play()}
              >
                <Play size={16} />
                اسمع تسجيلك
              </button>
            </div>
            {!SpeechRec && (
              <div className="muted" style={{ fontSize: '0.84rem' }}>
                متصفحك الحالي لا يدعم التقييم التلقائي للنطق، لكن يمكنك الاستماع لتسجيلك ومقارنته بالصوت الأصلي.
              </div>
            )}
          </div>
        )}

        {renderWordFeedback()}
      </div>

      <button className="btn btn-primary btn-block" onClick={onCompleteSection}>
        <CheckCircle2 size={20} />
        {isDone ? 'تم إتمام التحدث (اضغط للمتابعة)' : 'أنهيت تدريب التحدث ✓'}
      </button>
    </div>
  );
}
