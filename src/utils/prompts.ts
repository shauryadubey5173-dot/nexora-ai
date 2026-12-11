export interface SuggestedPrompt {
  id: string;
  category: string;
  title: string;
  prompt: string;
}

export const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    id: 'architecture',
    category: 'Engineering',
    title: 'Design a scalable rate limiter',
    prompt:
      'Design a distributed token-bucket rate limiter using Redis and Node.js. Include edge cases, Lua script atomicity, and clean TypeScript code.',
  },
  {
    id: 'explain',
    category: 'Concepts',
    title: 'Explain Server-Sent Events vs WebSockets',
    prompt:
      'Compare Server-Sent Events (SSE) and WebSockets for streaming AI responses. When should I choose one over the other in production?',
  },
  {
    id: 'refactor',
    category: 'Code Review',
    title: 'Optimize a slow React rendering tree',
    prompt:
      'What are the most effective ways to diagnose and eliminate unnecessary re-renders in a large React 19 dashboard with live streaming data?',
  },
  {
    id: 'writing',
    category: 'Strategy',
    title: 'Draft a crisp technical RFC',
    prompt:
      'Write a structured technical RFC template for migrating a monolith API to modular services, including risks, rollback plan, and metrics.',
  },
];

export const KEYBOARD_SHORTCUTS = [
  { keys: ['Enter'], description: 'Send message' },
  { keys: ['Shift', 'Enter'], description: 'New line' },
  { keys: ['Ctrl / Cmd', 'Shift', 'O'], description: 'New conversation' },
  { keys: ['Ctrl / Cmd', 'K'], description: 'Search conversations' },
  { keys: ['Ctrl / Cmd', ','], description: 'Open settings' },
  { keys: ['Esc'], description: 'Stop streaming or close modal' },
];
