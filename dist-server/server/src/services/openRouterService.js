import { getAppReferer, getOpenRouterApiKey } from '../config/env.js';
import { AppError, mapOpenRouterStatusToError } from '../utils/errors.js';
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
const MODELS_CACHE_TTL_MS = 5 * 60 * 1000;
let modelsCache = null;
function formatProviderName(modelId) {
    const slug = String(modelId || '').split('/')[0] || 'openrouter';
    const knownProviders = {
        'meta-llama': 'Meta',
        google: 'Google',
        deepseek: 'DeepSeek',
        qwen: 'Qwen',
        mistralai: 'Mistral AI',
        microsoft: 'Microsoft',
        nvidia: 'NVIDIA',
        openai: 'OpenAI',
        anthropic: 'Anthropic',
        nousresearch: 'Nous Research',
        cognitivecomputations: 'Cognitive Computations',
        openchat: 'OpenChat',
        huggingfaceh4: 'Hugging Face',
        liquid: 'Liquid AI',
        'arcee-ai': 'Arcee AI',
        stepfun: 'StepFun',
        zhipu: 'Zhipu AI',
        'z-ai': 'Z.ai',
        moonshotai: 'Moonshot AI',
    };
    if (knownProviders[slug]) {
        return knownProviders[slug];
    }
    return slug
        .split('-')
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
        .join(' ');
}
function normalizeCapabilities(raw) {
    const inputModalities = Array.isArray(raw?.architecture?.input_modalities)
        ? raw.architecture.input_modalities
        : ['text'];
    const outputModalities = Array.isArray(raw?.architecture?.output_modalities)
        ? raw.architecture.output_modalities
        : ['text'];
    const supportedParameters = Array.isArray(raw?.supported_parameters)
        ? raw.supported_parameters
        : [];
    return {
        streaming: true,
        inputModalities,
        outputModalities,
        supportedParameters,
        tools: supportedParameters.includes('tools'),
        reasoning: supportedParameters.includes('reasoning') ||
            supportedParameters.includes('include_reasoning'),
    };
}
function normalizeModel(raw) {
    const rawName = String(raw?.name || raw?.id || '').trim();
    const cleanName = rawName.replace(/\s*\(free\)\s*$/i, '').trim();
    return {
        id: raw.id,
        name: cleanName || raw.id,
        provider: formatProviderName(raw.id),
        description: String(raw?.description || '').trim(),
        contextLength: typeof raw?.context_length === 'number' && raw.context_length > 0
            ? raw.context_length
            : raw?.top_provider?.context_length ?? null,
        maxCompletionTokens: raw?.top_provider?.max_completion_tokens ?? null,
        modality: raw?.architecture?.modality || 'text->text',
        capabilities: normalizeCapabilities(raw),
    };
}
function buildOpenRouterHeaders(apiKey) {
    const headers = {
        Accept: 'application/json',
        'HTTP-Referer': getAppReferer(),
        'X-Title': 'Nexora AI',
    };
    if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
    }
    return headers;
}
async function parseOpenRouterErrorResponse(response, modelId = '') {
    let rawMessage = '';
    try {
        const body = await response.json();
        rawMessage =
            body?.error?.metadata?.raw ||
                body?.error?.message ||
                body?.message ||
                '';
    }
    catch {
        try {
            rawMessage = await response.text();
        }
        catch {
            rawMessage = '';
        }
    }
    return mapOpenRouterStatusToError(response.status, rawMessage, modelId);
}
export async function getFreeModels({ forceRefresh = false } = {}) {
    const now = Date.now();
    if (!forceRefresh &&
        modelsCache &&
        now - modelsCache.timestamp < MODELS_CACHE_TTL_MS) {
        return {
            models: modelsCache.models,
            cachedAt: new Date(modelsCache.timestamp).toISOString(),
            fromCache: true,
        };
    }
    const apiKey = getOpenRouterApiKey();
    let response;
    try {
        response = await fetch(`${OPENROUTER_BASE_URL}/models`, {
            method: 'GET',
            headers: buildOpenRouterHeaders(apiKey),
            signal: AbortSignal.timeout(15_000),
        });
    }
    catch {
        if (modelsCache && !forceRefresh) {
            return {
                models: modelsCache.models,
                cachedAt: new Date(modelsCache.timestamp).toISOString(),
                fromCache: true,
            };
        }
        throw new AppError(502, 'AI_PROVIDER_ERROR', 'Unable to reach OpenRouter to fetch available models. Please check your network connection and try again.');
    }
    if (!response.ok) {
        throw await parseOpenRouterErrorResponse(response);
    }
    let payload;
    try {
        payload = await response.json();
    }
    catch {
        throw new AppError(502, 'AI_PROVIDER_ERROR', 'OpenRouter returned an invalid JSON payload for the models catalog.');
    }
    const rawList = Array.isArray(payload?.data) ? payload.data : [];
    const freeModels = rawList
        .filter((item) => typeof item?.id === 'string' && item.id.endsWith(':free'))
        .map(normalizeModel)
        .sort((a, b) => a.name.localeCompare(b.name));
    modelsCache = {
        models: freeModels,
        timestamp: now,
    };
    return {
        models: freeModels,
        cachedAt: new Date(now).toISOString(),
        fromCache: false,
    };
}
export async function createChatCompletion({ model, messages, signal }) {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
        throw new AppError(401, 'MISSING_API_KEY', 'OpenRouter API key is not configured on the server. Set OPENROUTER_API_KEY in your environment variables.');
    }
    let response;
    try {
        response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                ...buildOpenRouterHeaders(apiKey),
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model,
                messages,
                stream: false,
            }),
            signal,
        });
    }
    catch (err) {
        if (signal?.aborted || err?.name === 'AbortError') {
            throw new AppError(499, 'REQUEST_CANCELLED', 'Request was cancelled.');
        }
        throw new AppError(502, 'AI_PROVIDER_ERROR', 'Unable to connect to OpenRouter. Please check your network connection and try again.');
    }
    if (!response.ok) {
        throw await parseOpenRouterErrorResponse(response, model);
    }
    let data;
    try {
        data = await response.json();
    }
    catch {
        throw new AppError(502, 'AI_PROVIDER_ERROR', 'OpenRouter returned an invalid response payload.');
    }
    if (data?.error) {
        const codeNum = Number(data.error.code) || 502;
        throw mapOpenRouterStatusToError(codeNum, data.error.message, model);
    }
    const choice = data?.choices?.[0];
    const content = choice?.message?.content;
    if (typeof content !== 'string') {
        throw new AppError(502, 'AI_PROVIDER_ERROR', 'The selected model returned an empty or malformed response.');
    }
    return {
        id: data.id || null,
        model: data.model || model,
        provider: data.provider || formatProviderName(model),
        message: {
            role: 'assistant',
            content,
        },
        finishReason: choice?.finish_reason || null,
        usage: data.usage || null,
    };
}
export async function streamChatCompletion({ model, messages, signal, onStreamStart, onToken, onMetadata, onDone, onError, }) {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
        throw new AppError(401, 'MISSING_API_KEY', 'OpenRouter API key is not configured on the server. Set OPENROUTER_API_KEY in your environment variables.');
    }
    let upstreamResponse;
    try {
        upstreamResponse = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                ...buildOpenRouterHeaders(apiKey),
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model,
                messages,
                stream: true,
            }),
            signal,
        });
    }
    catch (err) {
        if (signal?.aborted || err?.name === 'AbortError') {
            return;
        }
        throw new AppError(502, 'AI_PROVIDER_ERROR', 'Unable to connect to OpenRouter. Please check your network connection and try again.');
    }
    if (!upstreamResponse.ok) {
        throw await parseOpenRouterErrorResponse(upstreamResponse, model);
    }
    if (!upstreamResponse.body) {
        throw new AppError(502, 'AI_PROVIDER_ERROR', 'OpenRouter returned an empty response stream.');
    }
    onStreamStart?.();
    const reader = upstreamResponse.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let finishReason = null;
    let lastMetadata = {
        id: null,
        model,
        provider: null,
        usage: null,
    };
    let metadataSent = false;
    let doneHandled = false;
    try {
        while (true) {
            if (signal?.aborted) {
                break;
            }
            const { done, value } = await reader.read();
            if (done) {
                break;
            }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? '';
            for (const rawLine of lines) {
                const line = rawLine.trim();
                if (!line || line.startsWith(':') || !line.startsWith('data:')) {
                    continue;
                }
                const dataStr = line.slice(5).trim();
                if (!dataStr)
                    continue;
                if (dataStr === '[DONE]') {
                    doneHandled = true;
                    onDone({
                        finishReason,
                        ...lastMetadata,
                    });
                    return;
                }
                let parsed;
                try {
                    parsed = JSON.parse(dataStr);
                }
                catch {
                    continue;
                }
                if (parsed?.error) {
                    const mapped = mapOpenRouterStatusToError(Number(parsed.error.code) || 502, parsed.error.message || 'Streaming error from AI provider.', model);
                    onError(mapped.code, mapped.message, mapped.statusCode);
                    return;
                }
                if (parsed?.id)
                    lastMetadata.id = parsed.id;
                if (parsed?.model)
                    lastMetadata.model = parsed.model;
                if (parsed?.provider)
                    lastMetadata.provider = parsed.provider;
                if (parsed?.usage)
                    lastMetadata.usage = parsed.usage;
                if (!metadataSent && (lastMetadata.id || lastMetadata.provider)) {
                    metadataSent = true;
                    onMetadata?.({ ...lastMetadata });
                }
                const choice = parsed?.choices?.[0];
                if (choice?.finish_reason) {
                    finishReason = choice.finish_reason;
                }
                const deltaContent = choice?.delta?.content;
                if (typeof deltaContent === 'string' && deltaContent.length > 0) {
                    onToken(deltaContent);
                }
            }
        }
        if (!doneHandled && !signal?.aborted) {
            onDone({
                finishReason,
                ...lastMetadata,
            });
        }
    }
    catch (err) {
        if (signal?.aborted || err?.name === 'AbortError') {
            return;
        }
        onError('STREAM_INTERRUPTED', 'The streaming response was interrupted unexpectedly. Please try again.', 502);
    }
    finally {
        try {
            await reader.cancel();
        }
        catch {
            // Ignore cleanup error
        }
    }
}
