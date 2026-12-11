import hljs from 'highlight.js';
import { Check, Copy } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function renderHighlightedNodes(html: string): React.ReactNode[] {
  const tokenRegex = /(<span class="([^"]*)">|<\/span>)/g;
  const root: React.ReactNode[] = [];
  const stack: Array<{ className: string; children: React.ReactNode[] }> = [];
  let lastIndex = 0;
  let keyCounter = 0;

  const appendText = (segment: string) => {
    if (!segment) return;
    const decoded = decodeHtmlEntities(segment);
    if (stack.length > 0) {
      stack[stack.length - 1].children.push(decoded);
    } else {
      root.push(decoded);
    }
  };

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(html)) !== null) {
    if (match.index > lastIndex) {
      appendText(html.slice(lastIndex, match.index));
    }

    const fullTag = match[1];
    if (fullTag === '</span>') {
      const finished = stack.pop();
      if (finished) {
        const element = (
          <span key={`hljs-${keyCounter++}`} className={finished.className}>
            {finished.children}
          </span>
        );
        if (stack.length > 0) {
          stack[stack.length - 1].children.push(element);
        } else {
          root.push(element);
        }
      }
    } else {
      const cls = match[2] || '';
      stack.push({ className: cls, children: [] });
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < html.length) {
    appendText(html.slice(lastIndex));
  }

  while (stack.length > 0) {
    const leftover = stack.pop();
    if (leftover) {
      const element = (
        <span key={`hljs-${keyCounter++}`} className={leftover.className}>
          {leftover.children}
        </span>
      );
      if (stack.length > 0) {
        stack[stack.length - 1].children.push(element);
      } else {
        root.push(element);
      }
    }
  }

  return root;
}

function isSafeUrl(href?: string): boolean {
  if (!href) return false;
  const trimmed = href.trim();
  if (trimmed.startsWith('#')) return true;
  try {
    const parsed = new URL(trimmed, 'https://example.com');
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

interface CodeBlockProps {
  language?: string;
  code: string;
}

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const highlighted = useMemo(() => {
    try {
      if (language && hljs.getLanguage(language)) {
        const result = hljs.highlight(code, { language });
        return {
          nodes: renderHighlightedNodes(result.value),
          detectedLanguage: language,
        };
      }
      const auto = hljs.highlightAuto(code);
      return {
        nodes: renderHighlightedNodes(auto.value),
        detectedLanguage: language || auto.language || 'text',
      };
    } catch {
      return {
        nodes: [code],
        detectedLanguage: language || 'text',
      };
    }
  }, [code, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="my-3.5 overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D1119]">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-200 dark:border-white/8 bg-slate-100/80 dark:bg-white/[0.03]">
        <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-400">
          {highlighted.detectedLanguage}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Copy code block"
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
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-3.5">
        <pre className="m-0 text-[13px] leading-relaxed font-mono">
          <code className="hljs">{highlighted.nodes}</code>
        </pre>
      </div>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="nexora-markdown text-[15px] leading-7 text-slate-800 dark:text-slate-200 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-5 mb-2.5 first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-5 mb-2 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mt-4 mb-1.5 first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-3 last:mb-0 leading-7">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-6 mb-3 space-y-1.5 last:mb-0">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-6 mb-3 space-y-1.5 last:mb-0">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-7">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-3 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300">
              {children}
            </blockquote>
          ),
          hr: () => (
            <hr className="my-4 border-t border-slate-200 dark:border-white/10" />
          ),
          table: ({ children }) => (
            <div className="my-3.5 overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
              <table className="w-full text-left text-sm border-collapse">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-100 dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/10">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="px-3.5 py-2.5 font-semibold text-slate-900 dark:text-slate-100">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3.5 py-2.5 border-t border-slate-200/70 dark:border-white/8 text-slate-700 dark:text-slate-300">
              {children}
            </td>
          ),
          a: ({ href, children }) => {
            if (!isSafeUrl(href)) {
              return <span>{children}</span>;
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2 hover:text-indigo-500 dark:hover:text-indigo-300"
              >
                {children}
              </a>
            );
          },
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }) => {
            const match = /language-([a-zA-Z0-9_+-]+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || text.includes('\n');

            if (isBlock) {
              return <CodeBlock language={match?.[1]} code={text} />;
            }

            return (
              <code className="px-1.5 py-0.5 rounded-md text-[13px] font-mono bg-slate-100 dark:bg-white/10 text-indigo-700 dark:text-indigo-300">
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
