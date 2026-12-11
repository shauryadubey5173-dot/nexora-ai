import {
  ArrowDown,
  Bookmark,
  Download,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
} from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { ChatInput } from './components/ChatInput.tsx';
import { ChatMessage } from './components/ChatMessage.tsx';
import { NexoraLogo } from './components/NexoraLogo.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { WelcomeScreen } from './components/WelcomeScreen.tsx';
import { NexoraProvider, useNexora } from './context/NexoraContext.tsx';
import { useAutoScroll } from './hooks/useAutoScroll.ts';

function Workspace() {
  const {
    activeConversation,
    isStreaming,
    resolvedTheme,
    updateSettings,
    setIsSidebarOpen,
    setIsSettingsOpen,
    createNewChat,
    stopGeneration,
    toggleSaveConversation,
    exportConversation,
    selectedModel,
  } = useNexora();

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const lastMessageContent =
    activeConversation?.messages[activeConversation.messages.length - 1]
      ?.content ?? '';

  const scrollDependency = `${activeConversation?.id ?? 'empty'}-${activeConversation?.messages.length ?? 0}-${lastMessageContent.length}`;

  const {
    containerRef,
    bottomRef,
    userScrolledUp,
    handleScroll,
    scrollToBottom,
  } = useAutoScroll(scrollDependency, isStreaming);

  const lastAssistantId = useMemo(() => {
    if (!activeConversation) return null;
    for (let i = activeConversation.messages.length - 1; i >= 0; i -= 1) {
      if (activeConversation.messages[i].role === 'assistant') {
        return activeConversation.messages[i].id;
      }
    }
    return null;
  }, [activeConversation]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;

      if (e.key === 'Escape') {
        if (isStreaming) {
          stopGeneration();
        }
        setIsSettingsOpen(false);
        return;
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        createNewChat();
        return;
      }

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSidebarOpen(true);
        window.setTimeout(() => searchInputRef.current?.focus(), 60);
        return;
      }

      if (mod && e.key === ',') {
        e.preventDefault();
        setIsSettingsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    createNewChat,
    isStreaming,
    setIsSettingsOpen,
    setIsSidebarOpen,
    stopGeneration,
  ]);

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#FAFAFC] dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100">
      <Sidebar searchInputRef={searchInputRef} />

      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* Top Header */}
        <header className="h-14 px-4 sm:px-6 border-b border-slate-200 dark:border-white/8 flex items-center justify-between gap-4 shrink-0 bg-[#FAFAFC]/90 dark:bg-[#0B0E14]/90 backdrop-blur-sm z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="lg:hidden">
              <NexoraLogo size={24} />
            </div>

            <div className="min-w-0">
              <h1 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeConversation ? activeConversation.title : 'Nexora AI'}
              </h1>
              {selectedModel && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {selectedModel.name} · {selectedModel.provider}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeConversation && (
              <>
                <button
                  type="button"
                  onClick={() => toggleSaveConversation(activeConversation.id)}
                  className={`p-2 rounded-xl transition-colors cursor-pointer ${
                    activeConversation.isSaved
                      ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/15'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-white/8'
                  }`}
                  title={
                    activeConversation.isSaved
                      ? 'Saved conversation'
                      : 'Save conversation'
                  }
                  aria-label="Toggle save conversation"
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      activeConversation.isSaved ? 'fill-current' : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportConversation(activeConversation.id, 'markdown')
                  }
                  className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-white/8 transition-colors cursor-pointer"
                  title="Export conversation as Markdown"
                  aria-label="Export conversation"
                >
                  <Download className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  theme: resolvedTheme === 'dark' ? 'light' : 'dark',
                })
              }
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-white/8 transition-colors cursor-pointer"
              title={
                resolvedTheme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
              aria-label="Toggle theme"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={createNewChat}
              className="hidden sm:inline-flex lg:hidden items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-white/8 transition-colors cursor-pointer lg:hidden"
              aria-label="Open settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Scrollable Chat Area */}
        <main
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto flex flex-col"
        >
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <WelcomeScreen />
          ) : (
            <div className="flex-1 py-4">
              {activeConversation.messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  isLastAssistant={message.id === lastAssistantId}
                />
              ))}
              <div ref={bottomRef} className="h-4" />
            </div>
          )}
        </main>

        {/* Scroll to bottom button */}
        {activeConversation &&
          activeConversation.messages.length > 0 &&
          userScrolledUp && (
            <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20">
              <button
                type="button"
                onClick={() => scrollToBottom('smooth')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-[#151B27] text-xs font-medium text-slate-700 dark:text-slate-200 shadow-lg hover:bg-slate-50 dark:hover:bg-[#1C2434] transition-colors cursor-pointer"
                aria-label="Scroll to latest message"
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span>Latest</span>
              </button>
            </div>
          )}

        {/* Bottom Input Area */}
        <ChatInput />
      </div>

      <SettingsModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <NexoraProvider>
      <Workspace />
    </NexoraProvider>
  );
}
