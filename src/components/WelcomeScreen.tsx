import { AlertTriangle, ArrowUpRight, Settings } from 'lucide-react';
import { motion } from 'motion/react';
import { useNexora } from '../context/NexoraContext.tsx';
import { SUGGESTED_PROMPTS } from '../utils/prompts.ts';
import { NexoraLogo } from './NexoraLogo.tsx';

export function WelcomeScreen() {
  const { sendMessage, apiHealth, setIsSettingsOpen, selectedModel } =
    useNexora();

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-10 max-w-3xl mx-auto w-full">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center mb-8"
      >
        <div className="mb-4 p-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131823]">
          <NexoraLogo size={36} />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
          What can I help you with?
        </h1>
        <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-lg">
          One Interface. Infinite Intelligence. Ask questions, write code, or
          analyze ideas using free OpenRouter models
          {selectedModel ? ` — currently on ${selectedModel.name}.` : '.'}
        </p>
      </motion.div>

      {apiHealth && !apiHealth.apiKeyConfigured && (
        <div className="w-full mb-6 flex items-start justify-between gap-4 p-4 rounded-xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-900 dark:text-amber-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm leading-relaxed">
              <p className="font-semibold">
                Server API key required to start chatting
              </p>
              <p className="text-amber-800/90 dark:text-amber-200/80 mt-0.5">
                Configure <code className="font-mono">OPENROUTER_API_KEY</code>{' '}
                in your server environment variables or Secrets panel to enable
                live OpenRouter completions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-900/10 dark:bg-white/10 hover:bg-amber-900/20 dark:hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Status</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
        {SUGGESTED_PROMPTS.map((item, idx) => (
          <motion.button
            key={item.id}
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.18,
              delay: idx * 0.04,
              ease: [0.16, 1, 0.3, 1],
            }}
            onClick={() => void sendMessage(item.prompt)}
            className="group text-left p-4 rounded-xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#111620] hover:border-indigo-400/60 dark:hover:border-indigo-400/40 hover:bg-slate-50/70 dark:hover:bg-[#161C29] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {item.category}
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-colors shrink-0" />
            </div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {item.title}
            </h2>
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400 line-clamp-2">
              {item.prompt}
            </p>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
