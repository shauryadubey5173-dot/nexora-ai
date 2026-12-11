export type ThemePreference = 'dark' | 'light' | 'system';

export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  modelId?: string;
  modelName?: string;
  isError?: boolean;
  errorCode?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  modelId: string;
  isSaved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ModelCapabilities {
  streaming: boolean;
  inputModalities: string[];
  outputModalities: string[];
  supportedParameters: string[];
  tools: boolean;
  reasoning: boolean;
}

export interface FreeModel {
  id: string;
  name: string;
  provider: string;
  description: string;
  contextLength: number | null;
  maxCompletionTokens: number | null;
  modality: string;
  capabilities?: ModelCapabilities;
}

export interface GenerationMetadata {
  id?: string | null;
  model?: string;
  provider?: string | null;
  finishReason?: string | null;
  usage?: Record<string, unknown> | null;
}

export interface AppSettings {
  theme: ThemePreference;
  defaultModelId: string;
  systemPrompt: string;
  userName: string;
}

export interface ApiHealthStatus {
  status: 'ok' | 'error';
  apiKeyConfigured: boolean;
  timestamp: string;
}

export interface ToastNotification {
  id: string;
  type: 'error' | 'success' | 'info';
  title: string;
  message: string;
}
