import React, { useMemo, useRef } from 'react';
import { Play, RotateCcw } from 'lucide-react';

interface CodeEditorProps {
  code: string;
  compileError: string | null;
  hasUnsavedChanges: boolean;
  onChangeCode: (nextCode: string) => void;
  onApplyCode: () => void;
  onResetCode: () => void;
}

const SNIPPETS = [
  {
    label: 'Círculo',
    code: `\nctx.beginPath();\nctx.arc(w * 0.5, h * 0.5, w * 0.12, 0, Math.PI * 2);\nctx.fillStyle = palette.primary;\nctx.fill();\n`,
  },
  {
    label: 'Texto',
    code: `\nctx.textAlign = 'center';\nctx.fillStyle = palette.text;\nctx.font = '800 ' + Math.round(w * 0.07) + 'px "Plus Jakarta Sans", sans-serif';\nctx.fillText('TU TEXTO', w * 0.5, h * 0.15);\n`,
  },
  {
    label: 'Nota',
    code: `\nplayNote(Math.floor(t * 2) % 8, 0.7, 0.35);\n`,
  },
];

export const CodeEditor: React.FC<CodeEditorProps> = ({
  code,
  compileError,
  hasUnsavedChanges,
  onChangeCode,
  onApplyCode,
  onResetCode,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const lineNumbers = useMemo(() => {
    const count = code.split('\n').length;
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [code]);

  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onApplyCode();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.slice(0, start) + '  ' + code.slice(end);
      onChangeCode(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const insertSnippet = (snippet: string) => {
    const target = textareaRef.current;
    if (!target) {
      onChangeCode(code + snippet);
      return;
    }
    const start = target.selectionStart;
    const end = target.selectionEnd;
    const next = code.slice(0, start) + snippet + code.slice(end);
    onChangeCode(next);
    requestAnimationFrame(() => {
      target.focus();
      target.selectionStart = target.selectionEnd = start + snippet.length;
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Toolbar */}
      <div className="px-3 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {SNIPPETS.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => insertSnippet(s.code)}
              className="px-2 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-[11px] text-[#C7CCD9] whitespace-nowrap transition-colors"
            >
              + {s.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onResetCode}
          title="Restaurar código original"
          className="p-1.5 rounded-md text-[#8F95A8] hover:text-white hover:bg-white/[0.06] transition-colors shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Variables reference strip */}
      <div className="px-3 py-1.5 bg-[#0C0E13] border-b border-white/[0.06] text-[10px] font-mono-code text-[#7A8299] truncate">
        Disponibles: ctx, w, h, t, dt, progress, params, palette, state, rand, playNote
      </div>

      {/* Editor surface */}
      <div className="relative flex-1 min-h-0 flex bg-[#090A0E] overflow-hidden">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-10 py-3 pr-2 text-right font-mono-code text-[11px] leading-[1.65] text-[#4E5568] bg-[#0B0C11] border-r border-white/[0.06] select-none overflow-hidden shrink-0 tabular-nums"
        >
          {lineNumbers.map((n) => (
            <div key={n}>{n}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={code}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          onChange={(e) => onChangeCode(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          className="flex-1 w-full h-full resize-none bg-transparent py-3 px-3 font-mono-code text-[12px] leading-[1.65] text-[#E6E9F2] focus:outline-none overflow-auto whitespace-pre"
        />
      </div>

      {/* Error banner if compile error */}
      {compileError && (
        <div className="px-3 py-2 bg-[#211316] border-t border-[#FF4D4D]/40 text-[11px] font-mono-code text-[#FF9B9B] break-words">
          {compileError}
        </div>
      )}

      {/* Apply footer */}
      <div className="px-3 py-2.5 border-t border-white/[0.08] bg-[#111319] flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#7F869B]">
          {hasUnsavedChanges ? 'Cambios sin aplicar · Ctrl+Enter' : 'Sincronizado con el lienzo'}
        </span>
        <button
          type="button"
          onClick={onApplyCode}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
            hasUnsavedChanges
              ? 'bg-[#FF4D4D] hover:bg-[#FF6161] text-white'
              : 'bg-white/[0.08] hover:bg-white/[0.14] text-white'
          }`}
        >
          <Play className="w-3 h-3 fill-current" />
          Ejecutar
        </button>
      </div>
    </div>
  );
};
