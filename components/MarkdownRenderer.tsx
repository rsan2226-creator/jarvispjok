'use client';

import React from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
  compact?: boolean;
  variant?: 'dark' | 'light';
}

export default function MarkdownRenderer({
  content,
  compact = false,
  variant = 'dark',
}: MarkdownRendererProps) {
  const isDark = variant === 'dark';

  return (
    <div
      className={
        compact
          ? `jarvis-md text-sm leading-relaxed ${isDark ? 'text-slate-200 tracking-[0.01em]' : 'text-slate-800'}`
          : `jarvis-md text-[15px] leading-relaxed ${isDark ? 'text-slate-200 tracking-[0.01em]' : 'text-slate-800'}`
      }
    >
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => {
            const text = typeof children === 'string' ? children : '';
            const isModulTitle = /PERENCANAAN PEMBELAJARAN MENDALAM/i.test(text);
            return (
              <h1
                className={
                  isModulTitle
                    ? `font-display text-lg sm:text-xl font-bold tracking-tight text-center mt-4 mb-4 first:mt-0 ${
                        isDark ? 'text-cyan-100' : 'text-slate-950'
                      }`
                    : `font-display text-xl font-semibold tracking-tight mt-5 mb-2.5 first:mt-0 ${
                        isDark ? 'text-white' : 'text-slate-950'
                      }`
                }
              >
                {children}
              </h1>
            );
          },
          h2: ({ children }) => {
            const text = typeof children === 'string' ? children : '';
            const isTemplateBand =
              /^(IDENTITAS|A\.\s*Identifikasi|B\.\s*Desain Pembelajaran|C\.\s*Pengalaman Belajar|D\.\s*Asesmen Pembelajaran)/i.test(
                text.trim()
              );
            if (isTemplateBand) {
              return (
                <h2
                  className={
                    isDark
                      ? 'font-display text-sm sm:text-[15px] font-semibold text-cyan-100 bg-cyan-500/15 border border-cyan-400/25 rounded-t-lg px-3.5 py-2 mt-5 mb-0 first:mt-0'
                      : 'font-display text-sm sm:text-[15px] font-bold text-slate-950 bg-amber-300/85 border border-slate-300 rounded-t-lg px-3.5 py-2 mt-5 mb-0 first:mt-0'
                  }
                >
                  {children}
                </h2>
              );
            }
            return (
              <h2
                className={`font-display text-lg font-semibold tracking-tight mt-5 mb-2 first:mt-0 pb-1.5 border-b ${
                  isDark ? 'text-white border-white/10' : 'text-slate-950 border-slate-200'
                }`}
              >
                {children}
              </h2>
            );
          },
          h3: ({ children }) => (
            <h3
              className={`font-display text-[15px] font-semibold mt-4 mb-1.5 first:mt-0 ${
                isDark ? 'text-cyan-200' : 'text-slate-900'
              }`}
            >
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4
              className={`font-display text-sm font-semibold mt-3 mb-1 ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="my-2.5 first:mt-0 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul
              className={`my-2.5 ml-5 list-disc space-y-1.5 ${
                isDark ? 'marker:text-cyan-400/70' : 'marker:text-slate-400'
              }`}
            >
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol
              className={`my-2.5 ml-5 list-decimal space-y-1.5 marker:font-mono marker:text-xs ${
                isDark ? 'marker:text-cyan-300' : 'marker:text-slate-500'
              }`}
            >
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-0.5">{children}</li>,
          strong: ({ children }) => (
            <strong className={`font-semibold ${isDark ? 'text-white' : 'text-slate-950'}`}>
              {children}
            </strong>
          ),
          blockquote: ({ children }) => (
            <div
              className={`my-3 rounded-lg border px-4 py-3 text-sm ${
                isDark
                  ? 'border-cyan-400/20 bg-cyan-950/30 text-slate-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              {children}
            </div>
          ),
          hr: () => (
            <hr className={`my-4 ${isDark ? 'border-white/10' : 'border-slate-200'}`} />
          ),
          table: ({ children }) => (
            <div
              className={`my-3.5 w-full overflow-x-auto rounded-lg border ${
                isDark ? 'border-white/10 bg-[#081024]/90' : 'border-slate-200 bg-white'
              }`}
            >
              <table className="w-full border-collapse text-left text-xs sm:text-[13px] tabular-nums">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead
              className={
                isDark
                  ? 'bg-slate-900/90 text-cyan-100 border-b border-white/10'
                  : 'bg-slate-100/90 text-slate-900 border-b border-slate-200'
              }
            >
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody
              className={
                isDark
                  ? 'divide-y divide-white/10 bg-transparent'
                  : 'divide-y divide-slate-200/80 bg-white'
              }
            >
              {children}
            </tbody>
          ),
          tr: ({ children }) => (
            <tr
              className={
                isDark
                  ? 'transition-colors hover:bg-cyan-500/5'
                  : 'transition-colors hover:bg-slate-50/70'
              }
            >
              {children}
            </tr>
          ),
          th: ({ children }) => (
            <th
              className={`px-3.5 py-2.5 font-semibold align-top ${
                isDark ? 'text-cyan-100' : 'text-slate-900'
              }`}
            >
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td
              className={`px-3.5 py-2.5 align-top leading-snug ${
                isDark ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              {children}
            </td>
          ),
          code: ({ children }) => (
            <code
              className={`rounded px-1.5 py-0.5 font-mono text-xs ${
                isDark
                  ? 'bg-cyan-500/15 text-cyan-200'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre
              className={`my-3 overflow-x-auto rounded-lg border p-4 font-mono text-xs ${
                isDark
                  ? 'border-white/10 bg-[#050914] text-cyan-100'
                  : 'border-slate-200 bg-slate-900 text-slate-100'
              }`}
            >
              {children}
            </pre>
          ),
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
