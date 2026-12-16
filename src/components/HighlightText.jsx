export default function HighlightText({ text, wordRange, style, className = 'ltr' }) {
  if (!wordRange || wordRange.start < 0 || wordRange.start >= text.length) {
    return (
      <span className={className} style={style}>
        {text}
      </span>
    );
  }
  const start = wordRange.start;
  let end = wordRange.len > 0 ? start + wordRange.len : text.indexOf(' ', start);
  if (end < 0 || end > text.length) end = text.length;

  return (
    <span className={className} style={style}>
      {text.slice(0, start)}
      <mark
        style={{
          background: 'var(--primary)',
          color: '#ffffff',
          borderRadius: 5,
          padding: '1px 3px',
        }}
      >
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </span>
  );
}
