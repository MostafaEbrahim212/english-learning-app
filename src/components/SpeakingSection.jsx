import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Volume2, Play, CheckCircle2 } from 'lucide-react';
import { playAudio, getVoiceSettings } from '../utils/audio';
import HighlightText from './HighlightText';

export default function SpeakingSection({ items, onCompleteSection, isDone, onRecordSpeaking }) {
  const [idx, setIdx] = useState(0);
  const [wordRange, setWordRange] = useState({ start: -1, len: 0 });
  const [recording, setRecording] = useState(false);
  const [userAudioUrl, setUserAudioUrl] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const mediaRecorderRef = useRef(null);
  const micStreamRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);

  const item = items[idx];
  const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  const SpeechRec = !isIOS && typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const startRecording = async () => {
    setErrorMsg('');
    setTranscript('');
    if (userAudioUrl) {
      try {
        URL.revokeObjectURL(userAudioUrl);
      } catch {
        // ignore
      }
    }
    setUserAudioUrl(null);
    chunksRef.current = [];

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('المتصفح لا يدعم تسجيل الصوت هنا — تأكد من فتح الموقع عبر HTTPS في Safari أو Chrome.');
      return;
    }

    try {
      let stream = micStreamRef.current;
      const isLive = stream && stream.getAudioTracks().some((t) => t.readyState === 'live');
      if (!isLive) {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStreamRef.current = stream;
      }
      const preferredTypes = ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm'];
      const supportedType = preferredTypes.find((t) => {
        try {
          return MediaRecorder.isTypeSupported(t);
        } catch {
          return false;
        }
      });

      const mr = supportedType ? new MediaRecorder(stream, { mimeType: supportedType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const finalType = mr.mimeType || supportedType || 'audio/mp4';
        const blob = new Blob(chunksRef.current, { type: finalType });
        if (blob.size > 0) {
          setUserAudioUrl(URL.createObjectURL(blob));
        } else {
          setErrorMsg('لم يتم التقاط صوت — تأكد من إعطاء إذن الميكروفون وحاول التحدث بوضوح.');
        }
      };
      mr.start(250);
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
      setErrorMsg('من فضلك اسمح للمتصفح باستخدام الميكروفون من إعدادات Safari لتسجيل صوتك.');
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
                if (recording) stopRecording();
                setIdx(i);
                setUserAudioUrl(null);
                setTranscript('');
                setErrorMsg('');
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
            playAudio(item.audio, item.en, getVoiceSettings().rate || 0.95, (start, len) =>
              setWordRange({ start, len })
            )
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
                onClick={() => {
                  const a = new Audio(userAudioUrl);
                  a.play().catch(() => {});
                }}
              >
                <Play size={16} />
                اسمع تسجيلك
              </button>
            </div>
            <audio controls src={userAudioUrl} style={{ width: '100%', height: 38 }} />
            {(!SpeechRec || !transcript) && (
              <div className="muted" style={{ fontSize: '0.84rem' }}>
                يمكنك الاستماع لتسجيلك ومقارنته مباشرة بالصوت الأصلي أعلاه.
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
