import {
  Bookmark,
  Check,
  Download,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNexora } from '../context/NexoraContext.tsx';
import type { Conversation } from '../types/chat.ts';
import { NexoraLogo } from './NexoraLogo.tsx';

interface SidebarProps {
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

function getDateGroup(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const targetTime = date.getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  if (targetTime >= startOfToday) return 'Today';
  if (targetTime >= startOfToday - dayMs) return 'Yesterday';
  if (targetTime >= startOfToday - 7 * dayMs) return 'Previous 7 Days';
  return 'Older';
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'N';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Sidebar({ searchInputRef }: SidebarProps) {
  const {
    conversations,
    activeConversationId,
    settings,
    isSidebarOpen,
    setIsSidebarOpen,
    setIsSettingsOpen,
    createNewChat,
    selectConversation,
    renameConversation,
    deleteConversation,
    toggleSaveConversation,
    exportConversation,
  } = useNexora();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const editInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingId) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editingId]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...conversations].sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
    if (!q) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [conversations, searchQuery]);

  const savedConversations = useMemo(
    () => filteredConversations.filter((c) => c.isSaved),
    [filteredConversations],
  );

  const recentConversations = useMemo(
    () => filteredConversations.filter((c) => !c.isSaved),
    [filteredConversations],
  );

  const groupedRecent = useMemo(() => {
    const groups: Record<string, Conversation[]> = {};
    const order = ['Today', 'Yesterday', 'Previous 7 Days', 'Older'];
    for (const conv of recentConversations) {
      const label = getDateGroup(conv.updatedAt);
      if (!groups[label]) groups[label] = [];
      groups[label].push(conv);
    }
    return order
      .filter((label) => groups[label]?.length)
      .map((label) => ({ label, items: groups[label] }));
  }, [recentConversations]);

  const commitRename = (id: string) => {
    if (editingTitle.trim()) {
      renameConversation(id, editingTitle);
    }
    setEditingId(null);
  };

  const renderConversationRow = (conv: Conversation) => {
    const isActive = conv.id === activeConversationId;
    const isEditing = editingId === conv.id;

    return (
      <div
        key={conv.id}
        className={`group relative flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm transition-colors ${
          isActive
            ? 'bg-indigo-50 dark:bg-white/[0.08] text-indigo-700 dark:text-white'
            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/[0.05]'
        }`}
      >
        <MessageSquare
          className={`w-4 h-4 shrink-0 ${
            isActive
              ? 'text-indigo-600 dark:text-indigo-400'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        />

        {isEditing ? (
          <div className="flex-1 flex items-center gap-1 min-w-0">
            <input
              ref={editInputRef}
              type="text"
              value={editingTitle}
              onChange={(e) => setEditingTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename(conv.id);
                if (e.key === 'Escape') setEditingId(null);
              }}
              onBlur={() => commitRename(conv.id)}
              className="w-full px-1.5 py-0.5 text-xs rounded border border-indigo-500 bg-white dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 focus:outline-none"
              aria-label="Conversation title"
            />
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                commitRename(conv.id);
              }}
              className="p-1 text-emerald-600 dark:text-emerald-400 cursor-pointer"
              aria-label="Save title"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => selectConversation(conv.id)}
              className="flex-1 text-left truncate text-[13px] font-medium cursor-pointer py-0.5"
              title={conv.title}
            >
              {conv.title}
            </button>

            <div className="flex items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSaveConversation(conv.id);
                }}
                className={`p-1 rounded-md hover:bg-slate-300/60 dark:hover:bg-white/10 transition-colors cursor-pointer ${
                  conv.isSaved
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
                title={conv.isSaved ? 'Remove from saved' : 'Save conversation'}
                aria-label={
                  conv.isSaved ? 'Remove from saved' : 'Save conversation'
                }
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${conv.isSaved ? 'fill-current' : ''}`}
                />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingId(conv.id);
                  setEditingTitle(conv.title);
                }}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-300/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
                title="Rename conversation"
                aria-label="Rename conversation"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  exportConversation(conv.id, 'markdown');
                }}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-300/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
                title="Export Markdown"
                aria-label="Export conversation"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteConversation(conv.id);
                }}
                className="p-1 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                title="Delete conversation"
                aria-label="Delete conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  const sidebarContent = (
    <aside className="w-[276px] h-full flex flex-col border-r border-slate-200 dark:border-white/8 bg-[#F3F4F8] dark:bg-[#0F131C] select-none">
      {/* Header + Logo */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2">
        <NexoraLogo size={28} showWordmark />
        <button
          type="button"
          onClick={() => setIsSidebarOpen(false)}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="px-3 pb-2.5">
        <button
          type="button"
          onClick={createNewChat}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors shadow-xs cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </span>
          <span className="text-[11px] text-indigo-100/80 font-mono hidden sm:inline">
            Ctrl+Shift+O
          </span>
        </button>
      </div>

      {/* Search Conversations */}
      <div className="px-3 pb-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="w-full pl-8 pr-7 py-2 text-xs rounded-xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#141925] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation Lists */}
      <div className="flex-1 overflow-y-auto px-2.5 space-y-5 pb-4">
        {filteredConversations.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {searchQuery
                ? 'No matching conversations'
                : 'No conversations yet'}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              {searchQuery
                ? 'Try a different keyword.'
                : 'Start a chat to save history locally.'}
            </p>
          </div>
        ) : (
          <>
            {savedConversations.length > 0 && (
              <div>
                <h2 className="px-2.5 mb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Saved Conversations
                </h2>
                <div className="space-y-0.5">
                  {savedConversations.map(renderConversationRow)}
                </div>
              </div>
            )}

            {groupedRecent.map((group) => (
              <div key={group.label}>
                <h2 className="px-2.5 mb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {group.label}
                </h2>
                <div className="space-y-0.5">
                  {group.items.map(renderConversationRow)}
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Footer: Settings + User Profile */}
      <div className="p-3 border-t border-slate-200 dark:border-white/8 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            setIsSettingsOpen(true);
            setIsSidebarOpen(false);
          }}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Settings</span>
          </span>
          <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
            Ctrl+,
          </span>
        </button>

        <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/70 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/6">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-xs font-bold shrink-0">
            {getUserInitials(settings.userName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {settings.userName}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Local Workspace
            </p>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block h-full shrink-0">{sidebarContent}</div>

      {/* Mobile slide-over drawer */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
