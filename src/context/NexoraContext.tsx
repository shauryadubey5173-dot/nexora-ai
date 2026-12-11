import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ApiRequestError,
  fetchApiHealth,
  fetchAvailableModels,
  streamChatRequest,
} from '../services/apiClient.ts';
import type {
  ApiHealthStatus,
  AppSettings,
  ChatMessage,
  Conversation,
  FreeModel,
  ToastNotification,
} from '../types/chat.ts';
import {
  DEFAULT_SETTINGS,
  exportConversationAsMarkdown,
  generateConversationTitle,
  loadActiveConversationId,
  loadConversations,
  loadSettings,
  saveActiveConversationId,
  saveConversations,
  saveSettings,
  triggerFileDownload,
} from '../utils/storage.ts';

interface NexoraContextValue {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  activeConversationId: string | null;
  models: FreeModel[];
  modelsLoading: boolean;
  modelsError: string | null;
  modelsCachedAt: string | null;
  selectedModelId: string;
  selectedModel: FreeModel | null;
  settings: AppSettings;
  resolvedTheme: 'dark' | 'light';
  apiHealth: ApiHealthStatus | null;
  healthLoading: boolean;
  isStreaming: boolean;
  streamingMessageId: string | null;
  toasts: ToastNotification[];
  isSettingsOpen: boolean;
  isSidebarOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  setIsSidebarOpen: (open: boolean) => void;
  setSelectedModelId: (modelId: string) => void;
  refreshModels: (force?: boolean) => Promise<void>;
  checkHealth: () => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => void;
  createNewChat: () => void;
  selectConversation: (id: string) => void;
  renameConversation: (id: string, title: string) => void;
  deleteConversation: (id: string) => void;
  toggleSaveConversation: (id: string) => void;
  exportConversation: (id: string, format: 'markdown' | 'json') => void;
  clearAllConversations: () => void;
  sendMessage: (content: string) => Promise<void>;
  regenerateResponse: (assistantMessageId?: string) => Promise<void>;
  stopGeneration: () => void;
  addToast: (toast: Omit<ToastNotification, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const NexoraContext = createContext<NexoraContextValue | undefined>(undefined);

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function NexoraProvider({ children }: { children: React.ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations(),
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    () => {
      const savedId = loadActiveConversationId();
      const loaded = loadConversations();
      return savedId && loaded.some((c) => c.id === savedId) ? savedId : null;
    },
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [models, setModels] = useState<FreeModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState<boolean>(true);
  const [modelsError, setModelsError] = useState<string | null>(null);
  const [modelsCachedAt, setModelsCachedAt] = useState<string | null>(null);
  const [draftModelId, setDraftModelId] = useState<string>(
    () => loadSettings().defaultModelId,
  );

  const [apiHealth, setApiHealth] = useState<ApiHealthStatus | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(false);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(
    null,
  );
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const conversationsRef = useRef<Conversation[]>(conversations);

  useEffect(() => {
    conversationsRef.current = conversations;
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveActiveConversationId(activeConversationId);
  }, [activeConversationId]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    settings.theme === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastNotification, 'id'>) => {
      const id = createId();
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6000);
    },
    [],
  );

  const checkHealth = useCallback(async () => {
    setHealthLoading(true);
    try {
      const data = await fetchApiHealth();
      setApiHealth(data);
    } catch {
      setApiHealth({
        status: 'error',
        apiKeyConfigured: false,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setHealthLoading(false);
    }
  }, []);

  const refreshModels = useCallback(
    async (force = false) => {
      setModelsLoading(true);
      setModelsError(null);
      try {
        const result = await fetchAvailableModels(force);
        setModels(result.models);
        setModelsCachedAt(result.cachedAt);

        if (result.models.length === 0) {
          setModelsError(
            'No free models are currently listed on OpenRouter. Try refreshing shortly.',
          );
        } else {
          setDraftModelId((current) => {
            if (current && result.models.some((m) => m.id === current)) {
              return current;
            }
            const preferredDefault = settings.defaultModelId;
            if (
              preferredDefault &&
              result.models.some((m) => m.id === preferredDefault)
            ) {
              return preferredDefault;
            }
            return result.models[0].id;
          });
        }
        if (force) {
          addToast({
            type: 'success',
            title: 'Models updated',
            message: `Loaded ${result.models.length} free AI models from OpenRouter.`,
          });
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load available free models from OpenRouter.';
        setModelsError(message);
        if (force) {
          addToast({
            type: 'error',
            title: 'Model refresh failed',
            message,
          });
        }
      } finally {
        setModelsLoading(false);
      }
    },
    [addToast, settings.defaultModelId],
  );

  useEffect(() => {
    void checkHealth();
    void refreshModels(false);
  }, [checkHealth, refreshModels]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );

  const selectedModelId = useMemo(() => {
    if (activeConversation?.modelId) {
      return activeConversation.modelId;
    }
    if (draftModelId) {
      return draftModelId;
    }
    if (settings.defaultModelId) {
      return settings.defaultModelId;
    }
    return models[0]?.id || '';
  }, [activeConversation?.modelId, draftModelId, settings.defaultModelId, models]);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? null,
    [models, selectedModelId],
  );

  const setSelectedModelId = useCallback(
    (modelId: string) => {
      setDraftModelId(modelId);
      if (activeConversationId) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConversationId ? { ...c, modelId } : c,
          ),
        );
      }
    },
    [activeConversationId],
  );

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({
      ...DEFAULT_SETTINGS,
      ...prev,
      ...partial,
    }));
  }, []);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setStreamingMessageId(null);
  }, []);

  const createNewChat = useCallback(() => {
    if (isStreaming) {
      stopGeneration();
    }
    setActiveConversationId(null);
    setIsSidebarOpen(false);
  }, [isStreaming, stopGeneration]);

  const selectConversation = useCallback(
    (id: string) => {
      if (isStreaming) {
        stopGeneration();
      }
      setActiveConversationId(id);
      setIsSidebarOpen(false);
    },
    [isStreaming, stopGeneration],
  );

  const renameConversation = useCallback((id: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, title: trimmed, updatedAt: new Date().toISOString() }
          : c,
      ),
    );
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      if (isStreaming && activeConversationId === id) {
        stopGeneration();
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
      }
    },
    [activeConversationId, isStreaming, stopGeneration],
  );

  const toggleSaveConversation = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isSaved: !c.isSaved } : c)),
    );
  }, []);

  const exportConversation = useCallback(
    (id: string, format: 'markdown' | 'json') => {
      const target = conversationsRef.current.find((c) => c.id === id);
      if (!target) return;
      const safeSlug =
        target.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'nexora-chat';

      if (format === 'markdown') {
        const md = exportConversationAsMarkdown(target);
        triggerFileDownload(`${safeSlug}.md`, md, 'text/markdown;charset=utf-8');
      } else {
        triggerFileDownload(
          `${safeSlug}.json`,
          JSON.stringify(target, null, 2),
          'application/json;charset=utf-8',
        );
      }

      addToast({
        type: 'success',
        title: 'Conversation exported',
        message: `Downloaded "${target.title}" as ${format.toUpperCase()}.`,
      });
    },
    [addToast],
  );

  const clearAllConversations = useCallback(() => {
    if (isStreaming) {
      stopGeneration();
    }
    setConversations([]);
    setActiveConversationId(null);
    addToast({
      type: 'info',
      title: 'History cleared',
      message: 'All saved and recent conversations were removed from this browser.',
    });
  }, [addToast, isStreaming, stopGeneration]);

  const executeStream = useCallback(
    async (
      conversationId: string,
      assistantMsgId: string,
      modelId: string,
      apiMessages: Array<{
        role: 'system' | 'user' | 'assistant';
        content: string;
      }>,
      systemPromptText?: string,
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);
      setStreamingMessageId(assistantMsgId);

      let accumulatedText = '';

      try {
        await streamChatRequest({
          model: modelId,
          messages: apiMessages,
          systemPrompt: systemPromptText || undefined,
          signal: controller.signal,
          onToken: (token) => {
            accumulatedText += token;
            const latestText = accumulatedText;
            setConversations((prev) =>
              prev.map((conv) => {
                if (conv.id !== conversationId) return conv;
                return {
                  ...conv,
                  updatedAt: new Date().toISOString(),
                  messages: conv.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: latestText } : m,
                  ),
                };
              }),
            );
          },
          onDone: () => {
            // If stream ended with zero content, handle gracefully
            if (!accumulatedText.trim()) {
              setConversations((prev) =>
                prev.map((conv) => {
                  if (conv.id !== conversationId) return conv;
                  return {
                    ...conv,
                    messages: conv.messages.map((m) =>
                      m.id === assistantMsgId
                        ? {
                            ...m,
                            content:
                              'The selected model returned an empty response. Try regenerating or choosing a different free model.',
                            isError: true,
                            errorCode: 'EMPTY_RESPONSE',
                          }
                        : m,
                    ),
                  };
                }),
              );
            }
          },
        });
      } catch (err) {
        if (controller.signal.aborted) {
          if (!accumulatedText.trim()) {
            setConversations((prev) =>
              prev.map((conv) => {
                if (conv.id !== conversationId) return conv;
                return {
                  ...conv,
                  messages: conv.messages.filter(
                    (m) => m.id !== assistantMsgId,
                  ),
                };
              }),
            );
          }
          return;
        }

        const errorCode =
          err instanceof ApiRequestError ? err.code : 'NETWORK_ERROR';
        const errorMessage =
          err instanceof Error
            ? err.message
            : 'Unable to complete the AI response. Please try again.';

        setConversations((prev) =>
          prev.map((conv) => {
            if (conv.id !== conversationId) return conv;
            return {
              ...conv,
              updatedAt: new Date().toISOString(),
              messages: conv.messages.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: accumulatedText
                        ? `${accumulatedText}\n\n---\n*Stream interrupted: ${errorMessage}*`
                        : errorMessage,
                      isError: true,
                      errorCode,
                    }
                  : m,
              ),
            };
          }),
        );

        addToast({
          type: 'error',
          title:
            errorCode === 'MODEL_UNAVAILABLE'
              ? 'Model unavailable'
              : errorCode === 'MISSING_API_KEY'
                ? 'API key not configured'
                : 'Response error',
          message: errorMessage,
        });
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsStreaming(false);
        setStreamingMessageId(null);
      }
    },
    [addToast],
  );

  const sendMessage = useCallback(
    async (rawContent: string) => {
      const content = rawContent.trim();
      if (!content) {
        addToast({
          type: 'error',
          title: 'Empty message',
          message: 'Please enter a message before sending.',
        });
        return;
      }

      if (isStreaming) {
        return;
      }

      const activeModelId = selectedModelId;
      if (!activeModelId) {
        addToast({
          type: 'error',
          title: 'No model selected',
          message:
            'Please wait for free OpenRouter models to load or click Refresh Models.',
        });
        return;
      }

      const modelInfo = models.find((m) => m.id === activeModelId);
      const now = new Date().toISOString();

      const userMessage: ChatMessage = {
        id: createId(),
        role: 'user',
        content,
        createdAt: now,
      };

      const assistantMessage: ChatMessage = {
        id: createId(),
        role: 'assistant',
        content: '',
        createdAt: now,
        modelId: activeModelId,
        modelName: modelInfo?.name || activeModelId,
      };

      let targetConversationId = activeConversationId;
      let priorMessages: ChatMessage[] = [];

      if (targetConversationId) {
        const existing = conversationsRef.current.find(
          (c) => c.id === targetConversationId,
        );
        if (existing) {
          priorMessages = existing.messages.filter((m) => !m.isError);
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== targetConversationId) return c;
              const shouldAutoTitle =
                c.messages.length === 0 || c.title === 'New Conversation';
              return {
                ...c,
                title: shouldAutoTitle
                  ? generateConversationTitle(content)
                  : c.title,
                modelId: activeModelId,
                updatedAt: now,
                messages: [...c.messages, userMessage, assistantMessage],
              };
            }),
          );
        } else {
          targetConversationId = null;
        }
      }

      if (!targetConversationId) {
        targetConversationId = createId();
        const newConv: Conversation = {
          id: targetConversationId,
          title: generateConversationTitle(content),
          modelId: activeModelId,
          isSaved: false,
          createdAt: now,
          updatedAt: now,
          messages: [userMessage, assistantMessage],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(targetConversationId);
      }

      const apiMessages: Array<{
        role: 'system' | 'user' | 'assistant';
        content: string;
      }> = [];

      for (const msg of priorMessages) {
        apiMessages.push({
          role: msg.role,
          content: msg.content,
        });
      }

      apiMessages.push({
        role: 'user',
        content,
      });

      await executeStream(
        targetConversationId,
        assistantMessage.id,
        activeModelId,
        apiMessages,
        settings.systemPrompt.trim(),
      );
    },
    [
      activeConversationId,
      addToast,
      executeStream,
      isStreaming,
      models,
      selectedModelId,
      settings.systemPrompt,
    ],
  );

  const regenerateResponse = useCallback(
    async (assistantMessageId?: string) => {
      if (isStreaming || !activeConversationId) return;

      const conv = conversationsRef.current.find(
        (c) => c.id === activeConversationId,
      );
      if (!conv || conv.messages.length === 0) return;

      let targetAssistantIndex = -1;
      if (assistantMessageId) {
        targetAssistantIndex = conv.messages.findIndex(
          (m) => m.id === assistantMessageId && m.role === 'assistant',
        );
      } else {
        for (let i = conv.messages.length - 1; i >= 0; i -= 1) {
          if (conv.messages[i].role === 'assistant') {
            targetAssistantIndex = i;
            break;
          }
        }
      }

      if (targetAssistantIndex === -1) return;

      const contextSlice = conv.messages
        .slice(0, targetAssistantIndex)
        .filter((m) => !m.isError);

      if (!contextSlice.some((m) => m.role === 'user')) {
        return;
      }

      const activeModelId = selectedModelId || conv.modelId;
      if (!activeModelId) {
        addToast({
          type: 'error',
          title: 'No model selected',
          message: 'Please select a free AI model before regenerating.',
        });
        return;
      }

      const modelInfo = models.find((m) => m.id === activeModelId);
      const newAssistantId = createId();
      const now = new Date().toISOString();

      const replacementMessage: ChatMessage = {
        id: newAssistantId,
        role: 'assistant',
        content: '',
        createdAt: now,
        modelId: activeModelId,
        modelName: modelInfo?.name || activeModelId,
      };

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== conv.id) return c;
          const preserved = c.messages.slice(0, targetAssistantIndex);
          return {
            ...c,
            modelId: activeModelId,
            updatedAt: now,
            messages: [...preserved, replacementMessage],
          };
        }),
      );

      const apiMessages: Array<{
        role: 'system' | 'user' | 'assistant';
        content: string;
      }> = [];

      for (const msg of contextSlice) {
        apiMessages.push({
          role: msg.role,
          content: msg.content,
        });
      }

      await executeStream(
        conv.id,
        newAssistantId,
        activeModelId,
        apiMessages,
        settings.systemPrompt.trim(),
      );
    },
    [
      activeConversationId,
      addToast,
      executeStream,
      isStreaming,
      models,
      selectedModelId,
      settings.systemPrompt,
    ],
  );

  const value: NexoraContextValue = {
    conversations,
    activeConversation,
    activeConversationId,
    models,
    modelsLoading,
    modelsError,
    modelsCachedAt,
    selectedModelId,
    selectedModel,
    settings,
    resolvedTheme,
    apiHealth,
    healthLoading,
    isStreaming,
    streamingMessageId,
    toasts,
    isSettingsOpen,
    isSidebarOpen,
    setIsSettingsOpen,
    setIsSidebarOpen,
    setSelectedModelId,
    refreshModels,
    checkHealth,
    updateSettings,
    createNewChat,
    selectConversation,
    renameConversation,
    deleteConversation,
    toggleSaveConversation,
    exportConversation,
    clearAllConversations,
    sendMessage,
    regenerateResponse,
    stopGeneration,
    addToast,
    dismissToast,
  };

  return (
    <NexoraContext.Provider value={value}>{children}</NexoraContext.Provider>
  );
}

export function useNexora(): NexoraContextValue {
  const context = useContext(NexoraContext);
  if (!context) {
    throw new Error('useNexora must be used inside a NexoraProvider');
  }
  return context;
}
