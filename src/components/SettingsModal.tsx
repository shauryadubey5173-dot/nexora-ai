import {
  CheckCircle2,
  Monitor,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useNexora } from '../context/NexoraContext.tsx';
import type { ThemePreference } from '../types/chat.ts';
import { KEYBOARD_SHORTCUTS } from '../utils/prompts.ts';
import { DEFAULT_SETTINGS } from '../utils/storage.ts';
import { NexoraLogo } from './NexoraLogo.tsx';

export function SettingsModal() {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
    settings,
    updateSettings,
    models,
    modelsLoading,
    refreshModels,
    apiHealth,
    healthLoading,
    checkHealth,
    clearAllConversations,
    conversations,
  } = useNexora();

  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isSettingsOpen) {
      setConfirmClear(false);
    } else {
      void checkHealth();
    }
  }, [isSettingsOpen, checkHealth]);

  const themes: Array<{
    value: ThemePreference;
    label: string;
    icon: typeof Moon;
  }> = [
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <AnimatePresence>
      {isSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setIsSettingsOpen(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#111620] shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-white/8 flex items-center justify-between gap-4">
              <div>
                <h2
                  id="settings-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  Settings
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Manage preferences, default free model, system instructions,
                  and workspace status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-7">
              {/* Theme & Profile */}
              <section className="space-y-4">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Appearance & Profile
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                      Theme
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/8">
                      {themes.map((item) => {
                        const Icon = item.icon;
                        const active = settings.theme === item.value;
                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() =>
                              updateSettings({ theme: item.value })
                            }
                            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-white dark:bg-[#1A2130] text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="settings-username"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2"
                    >
                      Display Name
                    </label>
                    <input
                      id="settings-username"
                      type="text"
                      value={settings.userName}
                      onChange={(e) =>
                        updateSettings({ userName: e.target.value })
                      }
                      maxLength={40}
                      placeholder="Workspace User"
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </section>

              <hr className="border-slate-200 dark:border-white/8" />

              {/* Default AI Model */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Default AI Model
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Automatically selected when starting a new conversation.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshModels(true)}
                    disabled={modelsLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/8 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${modelsLoading ? 'animate-spin' : ''}`}
                    />
                    <span>Refresh list</span>
                  </button>
                </div>

                <select
                  value={settings.defaultModelId}
                  onChange={(e) =>
                    updateSettings({ defaultModelId: e.target.value })
                  }
                  aria-label="Default AI model"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">
                    First available free model (Automatic)
                  </option>
                  {models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} ({model.provider})
                    </option>
                  ))}
                </select>
              </section>

              <hr className="border-slate-200 dark:border-white/8" />

              {/* System Instructions */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Custom System Instructions
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Prepended as a system prompt to every conversation request.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({
                        systemPrompt: DEFAULT_SETTINGS.systemPrompt,
                      })
                    }
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Reset default
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={settings.systemPrompt}
                  onChange={(e) =>
                    updateSettings({ systemPrompt: e.target.value })
                  }
                  placeholder="Enter custom system instructions..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 resize-y"
                />
              </section>

              <hr className="border-slate-200 dark:border-white/8" />

              {/* API Connection Status */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    API Connection Status
                  </h3>
                  <button
                    type="button"
                    onClick={() => void checkHealth()}
                    disabled={healthLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/8 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${healthLoading ? 'animate-spin' : ''}`}
                    />
                    <span>Check status</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-white/8 bg-slate-50 dark:bg-[#0B0E14] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400">
                      Backend Proxy Server
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                      {apiHealth?.status === 'ok' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          <span>Connected</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                          <span>Unavailable</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400">
                      Server OpenRouter Key
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                      {apiHealth?.apiKeyConfigured ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          <span>Configured</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          <span>Not configured</span>
                        </>
                      )}
                    </span>
                  </div>

                  <p className="pt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                    <span>
                      Credentials are stored exclusively on the backend via{' '}
                      <code className="font-mono">OPENROUTER_API_KEY</code> and
                      are never exposed to the browser.
                    </span>
                  </p>
                </div>
              </section>

              <hr className="border-slate-200 dark:border-white/8" />

              {/* Clear Chat History */}
              <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Chat History
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {conversations.length} conversation
                    {conversations.length === 1 ? '' : 's'} stored locally in
                    your browser.
                  </p>
                </div>

                {!confirmClear ? (
                  <button
                    type="button"
                    disabled={conversations.length === 0}
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-red-300 dark:border-red-500/30 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear chat history</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        clearAllConversations();
                        setConfirmClear(false);
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Confirm delete all
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </section>

              <hr className="border-slate-200 dark:border-white/8" />

              {/* Keyboard Shortcuts */}
              <section className="space-y-3">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Keyboard Shortcuts
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {KEYBOARD_SHORTCUTS.map((sc) => (
                    <div
                      key={sc.description}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-white/8 bg-slate-50/70 dark:bg-[#0B0E14] text-xs"
                    >
                      <span className="text-slate-600 dark:text-slate-300">
                        {sc.description}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {sc.keys.join(' + ')}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <hr className="border-slate-200 dark:border-white/8" />

              {/* About Nexora AI */}
              <section className="flex items-start gap-3.5">
                <NexoraLogo size={32} />
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    About Nexora AI
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    One Interface. Infinite Intelligence. Built with React,
                    TypeScript, Tailwind CSS, Express, and real-time Server-Sent
                    Events streaming via OpenRouter free models.
                  </p>
                </div>
              </section>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
