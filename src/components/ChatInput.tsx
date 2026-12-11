import {
  AlertCircle,
  ArrowUp,
  Check,
  ChevronDown,
  Cpu,
  RefreshCw,
  Search,
  Square,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNexora } from '../context/NexoraContext.tsx';

function formatContextLength(length: number | null): string {
  if (!length) return '';
  if (length >= 1_000_000) {
    return `${(length / 1_000_000).toFixed(1).replace(/\.0$/, '')}M ctx`;
  }
  if (length >= 1_000) {
    return `${Math.round(length / 1_000)}k ctx`;
  }
  return `${length} ctx`;
}

export function ChatInput() {
  const {
    models,
    modelsLoading,
    modelsError,
    selectedModelId,
    selectedModel,
    setSelectedModelId,
    refreshModels,
    isStreaming,
    sendMessage,
    stopGeneration,
  } = useNexora();

  const [input, setInput] = useState('');
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [input]);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setModelMenuOpen(false);
      }
    };
    if (modelMenuOpen) {
      document.addEventListener('mousedown', onClickOutside);
    }
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [modelMenuOpen]);

  const filteredModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    if (!q) return models;
    return models.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q),
    );
  }, [models, modelSearch]);

  const handleSubmit = async () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    await sendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const modelUnavailableWarning =
    !modelsLoading &&
    selectedModelId &&
    models.length > 0 &&
    !models.some((m) => m.id === selectedModelId);

  return (
    <div className="w-full px-3 sm:px-6 pb-4 pt-2 bg-gradient-to-t from-[#FAFAFC] via-[#FAFAFC]/95 to-transparent dark:from-[#0B0E14] dark:via-[#0B0E14]/95 dark:to-transparent">
      <div className="max-w-3xl mx-auto relative" ref={menuContainerRef}>
        <AnimatePresence>
          {modelMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.99 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-full left-0 mb-2.5 w-full sm:w-[440px] max-w-full rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#141A26] shadow-xl z-30 overflow-hidden"
            >
              <div className="p-3 border-b border-slate-200 dark:border-white/8 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Free OpenRouter Models
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {modelsLoading
                      ? 'Fetching catalog...'
                      : `${models.length} available models`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void refreshModels(true)}
                  disabled={modelsLoading}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-white/8 hover:bg-slate-200/80 dark:hover:bg-white/12 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label="Refresh free model list"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${modelsLoading ? 'animate-spin' : ''}`}
                  />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="p-2.5 border-b border-slate-200/70 dark:border-white/8">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    placeholder="Filter by model name or provider..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D1119] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto p-1.5">
                {modelsLoading && models.length === 0 ? (
                  <div className="space-y-2 p-2">
                    {[1, 2, 3, 4].map((skeleton) => (
                      <div
                        key={skeleton}
                        className="h-12 rounded-xl bg-slate-100 dark:bg-white/5 animate-pulse"
                      />
                    ))}
                  </div>
                ) : modelsError && models.length === 0 ? (
                  <div className="p-4 text-center">
                    <AlertCircle className="w-5 h-5 text-red-500 mx-auto mb-1.5" />
                    <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">
                      {modelsError}
                    </p>
                    <button
                      type="button"
                      onClick={() => void refreshModels(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                    >
                      Try again
                    </button>
                  </div>
                ) : filteredModels.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No free models match "{modelSearch}".
                  </div>
                ) : (
                  filteredModels.map((model) => {
                    const isSelected = model.id === selectedModelId;
                    const ctxLabel = formatContextLength(model.contextLength);
                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => {
                          setSelectedModelId(model.id);
                          setModelMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-500/15'
                            : 'hover:bg-slate-100 dark:hover:bg-white/6'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-medium truncate ${
                                isSelected
                                  ? 'text-indigo-700 dark:text-indigo-300'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {model.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span>{model.provider}</span>
                            {ctxLabel && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{ctxLabel}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono truncate">{model.id}</span>
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-1" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {modelUnavailableWarning && (
          <div className="mb-2 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 flex items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200">
            <span>
              The previously selected model is no longer listed as available.
              Choose another free model below.
            </span>
            <button
              type="button"
              onClick={() => setModelMenuOpen(true)}
              className="font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch model
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#131823] shadow-sm focus-within:border-indigo-500/70 dark:focus-within:border-indigo-400/60 transition-colors">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message Nexora AI..."
            aria-label="Message input"
            className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[15px] leading-6 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none max-h-[200px]"
          />

          <div className="flex items-center justify-between gap-3 px-3 pb-2.5 pt-1">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setModelMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200/80 dark:hover:bg-white/10 transition-colors min-w-0 max-w-[230px] sm:max-w-[300px] cursor-pointer"
                aria-expanded={modelMenuOpen}
                aria-label="Select free AI model"
              >
                <Cpu className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="truncate">
                  {modelsLoading && !selectedModel
                    ? 'Loading free models...'
                    : selectedModel
                      ? selectedModel.name
                      : selectedModelId || 'Select model'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {selectedModel?.contextLength && (
                <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500 tabular-nums whitespace-nowrap">
                  {formatContextLength(selectedModel.contextLength)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden md:inline text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                Enter to send · Shift+Enter newline
              </span>

              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label="Stop generation"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSubmit()}
                  disabled={!input.trim() || !selectedModelId}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-200 dark:disabled:bg-white/8 disabled:text-slate-400 dark:disabled:text-slate-600 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  aria-label="Send message"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
