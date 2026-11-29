'use client';

import { Component, lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import type { ComparisonTopic } from './ComparisonTypes';
import { ComparisonDetails } from './ComparisonDetails';
import { codeExcerpt } from './codeExcerpt';

const AnimatedCodeExcerpt = lazy(() => import('./AnimatedCodeExcerpt'));

class ExcerptBoundary extends Component<{ text: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    const fallback = <pre>{this.props.text}</pre>;
    return this.state.failed ? fallback : <Suspense fallback={fallback}>{this.props.children}</Suspense>;
  }
}

type MobileComparisonCodeProps = {
  side: 'left' | 'right';
  title: string;
  leftCode: string;
  rightCode: string;
  topic?: ComparisonTopic;
  topics: ComparisonTopic[];
  onSelect: (topic: ComparisonTopic) => void;
  children: ReactNode;
};

export function MobileComparisonCode({ side, title, leftCode, rightCode, topic, topics, onSelect, children }: MobileComparisonCodeProps) {
  const [fullSource, setFullSource] = useState(false);
  const left = useMemo(() => codeExcerpt(leftCode, topic?.leftLines ?? []), [leftCode, topic]);
  const right = useMemo(() => codeExcerpt(rightCode, topic?.rightLines ?? []), [rightCode, topic]);
  const excerpt = side === 'left' ? left : right;
  const accent = side === 'left' ? 'border-red-400 text-red-200' : 'border-blue-400 text-blue-200';

  return (
    <section aria-label="모바일 코드 비교" className="mx-3 my-4 min-w-0 overflow-hidden rounded-xl border border-border bg-card sm:mx-7">
      {topic && <div className="flex items-end gap-3 border-b border-border px-3 py-2">
        <label className="min-w-0 flex-1 text-xs text-muted-foreground">비교 포인트
          <select value={topic.id} onChange={(event) => {
            const next = topics.find((item) => item.id === event.target.value);
            if (next) onSelect(next);
          }} className="block min-h-11 w-full truncate bg-transparent text-sm font-semibold text-foreground">
            {topics.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>
        <button type="button" aria-pressed={fullSource} onClick={() => setFullSource(!fullSource)} className="min-h-11 shrink-0 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-surface aria-pressed:bg-primary-subtle aria-pressed:text-primary">전체 코드</button>
      </div>}
      {fullSource || !topic ? <div className="h-[clamp(360px,55dvh,640px)] p-2">{children}</div> : <>
        <h2 className="bg-gray-900 px-4 py-3 text-sm font-semibold text-slate-100">{title}</h2>
        <div key={topic.id} role="region" aria-label={`${topic.title} 코드 발췌`} tabIndex={0}
          className="overflow-auto bg-[#1e1e1e] py-3 font-mono text-[13px] leading-[22px] text-[#d4d4d4]"
          style={{ height: `min(47dvh, ${Math.max(5, left.rows.length, right.rows.length) * 22 + 24}px)` }}>
          {excerpt.rows.length === 0 && <p className="px-4 font-sans text-sm text-slate-300">이 구현에는 이 포인트에 해당하는 코드가 없습니다.</p>}
          <pre className="sr-only">{excerpt.text}</pre>
          <div aria-hidden="true" className="flex w-max min-w-full items-start">
            <div className="sticky left-0 z-[2] shrink-0 select-none bg-[#1e1e1e] text-right text-xs leading-[22px] tabular-nums">
              {excerpt.rows.map((row, index) => <div key={index} className={`h-[22px] min-w-8 border-l-2 px-1 ${row.focused ? accent : 'border-transparent text-gray-400'}`}>{row.number}</div>)}
            </div>
            <div className="min-w-0 flex-1 pl-1 pr-2">
              <ExcerptBoundary text={excerpt.text}>
                <AnimatedCodeExcerpt left={left.text} right={right.text} side={side} />
              </ExcerptBoundary>
            </div>
          </div>
        </div>
      </>}
      {topic && <div className="border-t border-border px-4 pt-3">
        <p aria-live="polite" aria-atomic="true" className="flex items-baseline gap-2 text-sm leading-6 text-foreground">
          <span className={`shrink-0 rounded px-1.5 font-mono text-xs font-semibold leading-5 ${side === 'left' ? 'bg-red-50 text-red-800' : 'bg-blue-50 text-blue-800'}`}>{side === 'left' ? 'A' : 'B'}</span>
          <span className="min-w-0 break-keep [overflow-wrap:anywhere] [&_code]:font-mono [&_code]:text-[0.94em] [&_code]:font-semibold">{topic.summary[side]}</span>
        </p>
        <ComparisonDetails key={topic.id} topic={topic} />
      </div>}
    </section>
  );
}
