import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useSkatingStore } from '../../store/useSkatingStore';

interface AiStudioBindPanelProps {
  onBound?: () => void;
  compact?: boolean;
}

export function AiStudioBindPanel({ onBound, compact = false }: AiStudioBindPanelProps) {
  const {
    t,
    apiKey,
    geminiStatus,
    geminiError,
    saveAndConnectApiKey,
    clearApiKey,
  } = useSkatingStore();

  const [inputKey, setInputKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);

  const handleBind = async () => {
    if (!inputKey.trim()) return;
    setTesting(true);
    const ok = await saveAndConnectApiKey(inputKey);
    setTesting(false);
    if (ok) {
      onBound?.();
    }
  };

  return (
    <div className="space-y-3.5">
      <div
        className={`p-3 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
          geminiStatus === 'connected'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : geminiStatus === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-indigo-50/70 border-indigo-200/70 text-indigo-950'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {geminiStatus === 'connected' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : testing || geminiStatus === 'connecting' ? (
            <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
          ) : (
            <KeyRound className="w-4 h-4 text-indigo-600 shrink-0" />
          )}
          <span className="font-bold truncate">
            {geminiStatus === 'connected' && t.bindPanel.statusConnected}
            {(testing || geminiStatus === 'connecting') && t.bindPanel.statusConnecting}
            {geminiStatus === 'disconnected' && !testing && t.bindPanel.statusDisconnected}
            {geminiStatus === 'error' && !testing && (geminiError || t.bindPanel.statusError)}
          </span>
        </div>
      </div>

      {!compact && (
        <div className="app-card p-3.5 space-y-2 text-xs text-slate-600">
          <div className="font-extrabold text-slate-900">{t.bindPanel.guideTitle}</div>
          <ol className="space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-indigo-600 font-bold underline mr-1"
              >
                Google AI Studio <ExternalLink className="w-3 h-3" />
              </a>
              <span>— {t.bindPanel.step1}</span>
            </li>
            <li>{t.bindPanel.step2}</li>
            <li>{t.bindPanel.step3}</li>
          </ol>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="relative">
          <input
            type={showKey ? 'text' : 'password'}
            value={inputKey}
            onChange={(e) => setInputKey(e.target.value)}
            placeholder={t.bindPanel.placeholder}
            autoComplete="off"
            spellCheck={false}
            className="w-full h-12 pl-4 pr-11 rounded-2xl bg-white border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-sm text-slate-900 outline-none transition"
          />
          <button
            type="button"
            onClick={() => setShowKey((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 flex items-center justify-center"
            aria-label="Toggle visibility"
          >
            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!inputKey.trim() || testing}
            onClick={handleBind}
            className="flex-1 h-11 rounded-2xl bg-slate-900 disabled:opacity-40 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
          >
            {testing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.bindPanel.verifying}</span>
              </>
            ) : (
              <span>{t.bindPanel.testSave}</span>
            )}
          </button>

          {apiKey && (
            <button
              type="button"
              onClick={() => {
                setInputKey('');
                clearApiKey();
              }}
              className="h-11 px-3.5 rounded-2xl bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-1 active:scale-95 transition shrink-0"
              aria-label={t.bindPanel.clear}
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.bindPanel.clear}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
