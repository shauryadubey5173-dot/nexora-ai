import type { AppSettings, Conversation } from '../types/chat.ts';

const CONVERSATIONS_KEY = 'nexora_ai_conversations_v1';
const ACTIVE_CONVERSATION_KEY = 'nexora_ai_active_conversation_v1';
const SETTINGS_KEY = 'nexora_ai_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultModelId: '',
  systemPrompt:
    'You are Nexora AI, a helpful, accurate, and concise AI assistant. Use clear formatting and provide working code examples when relevant.',
  userName: 'Workspace User',
};

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is Conversation =>
        typeof c === 'object' &&
        c !== null &&
        typeof c.id === 'string' &&
        typeof c.title === 'string' &&
        Array.isArray(c.messages),
    );
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch (err) {
    console.warn('Unable to persist conversations to localStorage:', err);
  }
}

export function loadActiveConversationId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_CONVERSATION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveConversationId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_CONVERSATION_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme:
        parsed.theme === 'dark' ||
        parsed.theme === 'light' ||
        parsed.theme === 'system'
          ? parsed.theme
          : DEFAULT_SETTINGS.theme,
      defaultModelId:
        typeof parsed.defaultModelId === 'string'
          ? parsed.defaultModelId
          : DEFAULT_SETTINGS.defaultModelId,
      systemPrompt:
        typeof parsed.systemPrompt === 'string'
          ? parsed.systemPrompt
          : DEFAULT_SETTINGS.systemPrompt,
      userName:
        typeof parsed.userName === 'string' && parsed.userName.trim()
          ? parsed.userName
          : DEFAULT_SETTINGS.userName,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Unable to persist settings to localStorage:', err);
  }
}

export function generateConversationTitle(firstMessage: string): string {
  const cleaned = firstMessage
    .replace(/\s+/g, ' ')
    .replace(/[#`*]/g, '')
    .trim();
  if (!cleaned) return 'New Conversation';
  if (cleaned.length <= 44) return cleaned;
  const sliced = cleaned.slice(0, 44);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced).trim() + '...';
}

export function exportConversationAsMarkdown(conversation: Conversation): string {
  const lines: string[] = [
    `# ${conversation.title}`,
    '',
    `- **Created:** ${new Date(conversation.createdAt).toLocaleString()}`,
    `- **Updated:** ${new Date(conversation.updatedAt).toLocaleString()}`,
    `- **Model:** \`${conversation.modelId || 'Auto'}\``,
    '',
    '---',
    '',
  ];

  for (const msg of conversation.messages) {
    const speaker =
      msg.role === 'user'
        ? 'You'
        : `Nexora AI${msg.modelName ? ` (${msg.modelName})` : ''}`;
    lines.push(`### ${speaker}`);
    lines.push('');
    lines.push(msg.content);
    lines.push('');
  }

  return lines.join('\n');
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
