import { createChatCompletion, streamChatCompletion, } from '../services/openRouterService.js';
import { AppError } from '../utils/errors.js';
import { buildConversationMessages } from '../utils/validation.js';
function writeSseEvent(res, eventName, data) {
    if (res.writableEnded) {
        return;
    }
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
}
export async function postChat(req, res, next) {
    const { model, messages, systemPrompt } = req.validatedBody;
    const conversationMessages = buildConversationMessages({
        messages,
        systemPrompt,
    });
    const abortController = new AbortController();
    const handleResponseClose = () => {
        if (!res.writableFinished) {
            abortController.abort();
        }
    };
    res.on('close', handleResponseClose);
    try {
        const result = await createChatCompletion({
            model,
            messages: conversationMessages,
            signal: abortController.signal,
        });
        if (!res.writableEnded) {
            res.json(result);
        }
    }
    catch (err) {
        if (abortController.signal.aborted) {
            return;
        }
        next(err);
    }
    finally {
        res.off('close', handleResponseClose);
    }
}
export async function postChatStream(req, res, next) {
    const { model, messages, systemPrompt } = req.validatedBody;
    const conversationMessages = buildConversationMessages({
        messages,
        systemPrompt,
    });
    const abortController = new AbortController();
    let streamStarted = false;
    const handleResponseClose = () => {
        if (!res.writableFinished) {
            abortController.abort();
        }
    };
    res.on('close', handleResponseClose);
    try {
        await streamChatCompletion({
            model,
            messages: conversationMessages,
            signal: abortController.signal,
            onStreamStart: () => {
                res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
                res.setHeader('Cache-Control', 'no-cache, no-transform');
                res.setHeader('Connection', 'keep-alive');
                res.setHeader('X-Accel-Buffering', 'no');
                res.flushHeaders();
                streamStarted = true;
            },
            onMetadata: (metadata) => {
                writeSseEvent(res, 'metadata', metadata);
            },
            onToken: (content) => {
                writeSseEvent(res, 'token', { content });
            },
            onDone: (summary) => {
                writeSseEvent(res, 'done', summary);
                if (!res.writableEnded) {
                    res.end();
                }
            },
            onError: (code, message, statusCode) => {
                writeSseEvent(res, 'error', { code, message, statusCode });
                if (!res.writableEnded) {
                    res.end();
                }
            },
        });
        if (streamStarted && !res.writableEnded) {
            res.end();
        }
    }
    catch (err) {
        if (abortController.signal.aborted) {
            if (streamStarted && !res.writableEnded) {
                res.end();
            }
            return;
        }
        if (streamStarted) {
            const code = err instanceof AppError ? err.code : 'STREAM_ERROR';
            const message = err instanceof Error
                ? err.message
                : 'An error occurred while streaming the AI response.';
            writeSseEvent(res, 'error', { code, message });
            if (!res.writableEnded) {
                res.end();
            }
            return;
        }
        next(err);
    }
    finally {
        res.off('close', handleResponseClose);
    }
}
