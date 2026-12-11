import { z } from 'zod';
const MAX_MESSAGES = 100;
const MAX_MESSAGE_CHARS = 50_000;
const MAX_TOTAL_CHARS = 250_000;
export const chatMessageSchema = z.object({
    role: z.enum(['system', 'user', 'assistant'], {
        errorMap: () => ({
            message: 'Message role must be "system", "user", or "assistant".',
        }),
    }),
    content: z
        .string({
        required_error: 'Message content is required.',
        invalid_type_error: 'Message content must be a string.',
    })
        .max(MAX_MESSAGE_CHARS, `Each message must not exceed ${MAX_MESSAGE_CHARS.toLocaleString()} characters.`),
});
export const chatRequestSchema = z
    .object({
    model: z
        .string({
        required_error: 'Model ID is required.',
        invalid_type_error: 'Model ID must be a string.',
    })
        .trim()
        .min(1, 'Model ID cannot be empty.')
        .max(200, 'Model ID is too long.')
        .refine((val) => !/\s/.test(val), {
        message: 'Model ID must not contain whitespace.',
    })
        .refine((val) => val.endsWith(':free'), {
        message: 'Only free OpenRouter models (ending with ":free") are supported.',
    }),
    messages: z
        .array(chatMessageSchema, {
        required_error: 'Messages array is required.',
        invalid_type_error: 'Messages must be an array.',
    })
        .min(1, 'At least one message is required.')
        .max(MAX_MESSAGES, `Conversation cannot exceed ${MAX_MESSAGES} messages.`),
    systemPrompt: z
        .string()
        .max(15_000, 'System prompt must not exceed 15,000 characters.')
        .optional(),
})
    .superRefine((data, ctx) => {
    let totalChars = data.systemPrompt ? data.systemPrompt.trim().length : 0;
    let hasNonEmptyUserMessage = false;
    for (let i = 0; i < data.messages.length; i += 1) {
        const msg = data.messages[i];
        const trimmed = msg.content.trim();
        if (msg.role === 'user') {
            if (!trimmed) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['messages', i, 'content'],
                    message: 'User message content cannot be empty.',
                });
            }
            else {
                hasNonEmptyUserMessage = true;
            }
        }
        totalChars += trimmed.length;
    }
    if (!hasNonEmptyUserMessage) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['messages'],
            message: 'At least one non-empty user message is required.',
        });
    }
    if (totalChars > MAX_TOTAL_CHARS) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['messages'],
            message: `Total conversation length exceeds ${MAX_TOTAL_CHARS.toLocaleString()} characters.`,
        });
    }
});
export function buildConversationMessages({ messages, systemPrompt }) {
    const normalized = [];
    const trimmedSystem = typeof systemPrompt === 'string' ? systemPrompt.trim() : '';
    if (trimmedSystem) {
        const hasLeadingSystem = messages[0]?.role === 'system' &&
            messages[0]?.content?.trim() === trimmedSystem;
        if (!hasLeadingSystem) {
            normalized.push({ role: 'system', content: trimmedSystem });
        }
    }
    for (const msg of messages) {
        const trimmed = msg.content.trim();
        if (!trimmed)
            continue;
        normalized.push({
            role: msg.role,
            content: msg.role === 'system' ? trimmed : msg.content,
        });
    }
    return normalized;
}
