import {
  AlertCircle,
  Check,
  Copy,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { useNexora } from '../context/NexoraContext.tsx';
import type { ChatMessage as ChatMessageType } from '../types/chat.ts';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { NexoraLogo } from './NexoraLogo.tsx';

interface ChatMessageProps {
  message: ChatMessageType;
  isLastAssistant: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function ChatMessage({ message, isLastAssistant }: ChatMessageProps) {
  const {
    isStreaming,
    streamingMessageId,
    regenerateResponse,
    settings,
  } = useNexora();
  const [copied, setCopied] = useState(false);

  const isUser = message.role === 'user';
  const isActivelyStreaming = isStreaming && streamingMessageId === message.id;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  if (isUser) {
    return (
      <div className="w-full py-3">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 flex justify-end">
          <div className="flex items-start gap-3 max-w-[85%] sm:max-w-[78%]">
            <div className="rounded-2xl rounded-tr-sm px-4 py-3 bg-indigo-600 text-white shadow-sm">
              <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                {message.content}
              </p>
            </div>
            <div
              className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5 select-none"
              aria-hidden="true"
            >
              {getInitials(settings.userName)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-4">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 flex items-start gap-3.5">
        <div className="mt-0.5 shrink-0">
          <NexoraLogo size={28} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Nexora AI
            </span>
            {message.modelName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[220px] sm:max-w-xs">
                  {message.modelName}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {formatMessageTime(message.createdAt)}
            </span>
          </div>

          {message.isError ? (
            <div className="p-3.5 rounded-xl border border-red-300 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-900 dark:text-red-200">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0 text-sm leading-relaxed">
                  {message.content}
                </div>
              </div>
              {!isStreaming && (
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void regenerateResponse(message.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry response</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {isActivelyStreaming && !message.content ? (
                <div
                  className="flex items-center gap-2 py-2 text-sm text-slate-500 dark:text-slate-400"
                  aria-label="Generating response"
                >
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                  </span>
                  <span className="text-xs">Generating response...</span>
                </div>
              ) : (
                <div className="relative">
                  <MarkdownRenderer content={message.content} />
                  {isActivelyStreaming && (
                    <span
                      className="inline-block w-2 h-4 ml-1 align-middle bg-indigo-500 animate-pulse rounded-xs"
                      aria-hidden="true"
                    />
                  )}
                </div>
              )}

              {!isActivelyStreaming && message.content && (
                <div className="mt-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    aria-label="Copy response"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Copied
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  {!isStreaming && (
                    <button
                      type="button"
                      onClick={() => void regenerateResponse(message.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/8 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      aria-label={
                        isLastAssistant
                          ? 'Regenerate response'
                          : 'Regenerate from this response'
                      }
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Regenerate</span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
