'use client';

import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useMediaQuery } from '@base-ui/react/unstable-use-media-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import React, { Activity, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ComparisonTopic } from './ComparisonTypes';
import { ComparisonCodeBlock } from './ComparisonCodeBlock';
import { ComparisonDetails } from './ComparisonDetails';
import { MobileComparisonCode } from './MobileComparisonCode';
import { stripAnchorLines } from './codeAnchors';
import { resolveLineTopic } from './lineTopics';

export type { ComparisonTopic } from './ComparisonTypes';

interface ComparisonTemplateProps {
  title: string;
  description: React.ReactNode;
  leftTitle: string;
  rightTitle: string;
  implementationLabels?: { left: string; right: string };
  leftCode: string;
  rightCode: string;
  topics: ComparisonTopic[];
  leftComponent: React.ReactNode;
  rightComponent: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  codeActions?: React.ReactNode;
}

export function ComparisonTemplate({
  title, description, leftTitle, rightTitle, implementationLabels, leftCode, rightCode, topics,
  leftComponent, rightComponent, headerActions, footer, codeActions,
}: ComparisonTemplateProps) {
  const leftLabel = implementationLabels?.left ?? '기존 구현';
  const rightLabel = implementationLabels?.right ?? '비교 구현';
  const rightMobileLabel = implementationLabels?.right ?? '기능 적용';
  const [showCode, setShowCode] = useState(false);
  const compact = useMediaQuery('(width < 64rem)', {});
  const [mobileSide, setMobileSide] = useState<'left' | 'right'>('left');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(topics[0]?.id ?? null);
  const [hoveredTopicId, setHoveredTopicId] = useState<string | null>(null);
  const leftScrollRef = useRef<HTMLDivElement | null>(null);
  const rightScrollRef = useRef<HTMLDivElement | null>(null);
  const selectedTopic = topics.find((topic) => topic.id === selectedTopicId) ?? topics[0];
  const activeTopic = compact ? selectedTopic : topics.find((topic) => topic.id === hoveredTopicId) ?? selectedTopic;
  const sources = useMemo(() => ({ left: stripAnchorLines(leftCode), right: stripAnchorLines(rightCode) }), [leftCode, rightCode]);
  const allLeftLines = useMemo(() => topics.flatMap((topic) => topic.leftLines), [topics]);
  const allRightLines = useMemo(() => topics.flatMap((topic) => topic.rightLines), [topics]);

  const scrollToLine = useCallback((side: 'left' | 'right', lineNumber?: number) => {
    if (!lineNumber) return;
    const container = side === 'left' ? leftScrollRef.current : rightScrollRef.current;
    const target = container?.querySelector<HTMLElement>(`[data-line="${lineNumber}"]`);
    if (!container || !target || container.clientHeight === 0) return;
    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    if (targetRect.top >= containerRect.top + 12 && targetRect.bottom <= containerRect.bottom - 12) return;
    // Keep matching code in view without moving the page.
    container.scrollTo({ top: container.scrollTop + targetRect.top - containerRect.top - container.clientHeight / 3, behavior: 'instant' });
  }, []);

  const selectedTopicRef = useRef(selectedTopic);
  useEffect(() => { selectedTopicRef.current = selectedTopic; }, [selectedTopic]);
  // Base UI mounts the panel after changing tabs; restore its position on mount.
  // Keep these refs stable so selecting a code line does not remount or scroll its pane.
  const attachLeftCode = useCallback((node: HTMLDivElement | null) => {
    leftScrollRef.current = node;
    if (node) requestAnimationFrame(() => scrollToLine('left', selectedTopicRef.current?.leftLines[0]));
  }, [scrollToLine]);
  const attachRightCode = useCallback((node: HTMLDivElement | null) => {
    rightScrollRef.current = node;
    if (node) requestAnimationFrame(() => scrollToLine('right', selectedTopicRef.current?.rightLines[0]));
  }, [scrollToLine]);

  const topicForLine = (side: 'left' | 'right', line: number) =>
    resolveLineTopic(topics, line, (topic) => side === 'left' ? topic.leftLines : topic.rightLines, selectedTopicId);

  const handleLineHover = (side: 'left' | 'right', line: number | null) => {
    if (line === null) {
      setHoveredTopicId(null);
      return;
    }
    const topic = topicForLine(side, line);
    if (!topic) return;
    setHoveredTopicId(topic.id);
    const sourceLines = side === 'left' ? topic.leftLines : topic.rightLines;
    const targetLines = side === 'left' ? topic.rightLines : topic.leftLines;
    const index = sourceLines.indexOf(line);
    const fraction = sourceLines.length > 1 ? index / (sourceLines.length - 1) : 0;
    const targetLine = targetLines[Math.round(fraction * (targetLines.length - 1))];
    scrollToLine(side === 'left' ? 'right' : 'left', targetLine);
  };

  const selectTopic = (topic: ComparisonTopic) => {
    setSelectedTopicId(topic.id);
    setHoveredTopicId(null);
  };

  const changeView = (value: unknown) => {
    setHoveredTopicId(null);
    setShowCode(value === 'code');
  };

  function renderCode(side: 'left' | 'right') {
    const isLeft = side === 'left';
    const label = compact ? (isLeft ? leftTitle : rightTitle) : (isLeft ? leftLabel : rightLabel);
    return <ComparisonCodeBlock code={sources[side]} title={`${isLeft ? 'A' : 'B'} · ${label}`} badge="TSX" color={isLeft ? 'red' : 'blue'}
      sourceLabel={isLeft ? leftTitle : rightTitle}
      highlightedLines={(isLeft ? activeTopic?.leftLines : activeTopic?.rightLines) ?? []} interactiveLines={isLeft ? allLeftLines : allRightLines}
      onLineHover={compact ? undefined : (line) => handleLineHover(side, line)}
      showLineTooltips={!compact}
      getLineHint={(line) => {
        const topic = topicForLine(side, line);
        return topic && { title: topic.title, description: topic.summary[side] };
      }}
      onLineSelect={(line) => { const topic = topicForLine(side, line); if (topic) selectTopic(topic); }}
      scrollRef={isLeft ? attachLeftCode : attachRightCode} />;
  }

  return (
    <div className="min-w-0 bg-background text-foreground">
      <Tabs value={showCode ? "code" : "preview"} onValueChange={changeView} className="gap-0">
        <header className="shrink-0 border-b border-border bg-white px-5 py-5 sm:px-7 lg:px-8">
          <div className="mb-2 flex items-center gap-2.5 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />FEATURE COMPARISON
            <span className="font-mono font-normal tracking-normal text-subtle-foreground">A / B</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
          <div className="mt-2 max-w-5xl text-[13px] leading-relaxed text-muted-foreground">{description}</div>
        </header>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-white px-5 py-3 sm:px-7 lg:px-8">
          <TabsList aria-label="비교 화면" className="h-11">
            <TabsTrigger value="preview" className="px-4 data-active:text-primary">실행 결과</TabsTrigger>
            <TabsTrigger value="code" className="px-4 data-active:text-primary">코드 비교</TabsTrigger>
          </TabsList>
          {(showCode ? codeActions : headerActions) ? <div className="min-w-0 max-w-full [&>div]:flex-wrap">{showCode ? codeActions : headerActions}</div> : null}
        </div>

        <div role="group" aria-label="비교 대상" className="mx-5 mt-4 grid shrink-0 grid-cols-2 gap-1 rounded-lg border border-border bg-white p-1 sm:mx-7 lg:hidden">
          {(['left', 'right'] as const).map((side) => (
            <Button variant="ghost" type="button" key={side} aria-label={side === 'left' ? `A ${leftLabel}` : `B ${rightMobileLabel}`} aria-pressed={mobileSide === side} onClick={() => setMobileSide(side)}
              className={`min-h-11 min-w-0 rounded-md px-3 text-xs font-semibold ${mobileSide === side ? 'bg-primary-subtle text-primary' : 'text-muted-foreground'}`}>
              <span className="mr-2 font-mono">{side === 'left' ? 'A' : 'B'}</span>{side === 'left' ? leftLabel : rightMobileLabel}
            </Button>
          ))}
        </div>

        {(['preview', 'code'] as const).map((mode) => <TabsContent key={mode} value={mode} className="m-0">
          {mode === 'code' && compact ? (
            <MobileComparisonCode side={mobileSide} title={mobileSide === 'left' ? leftTitle : rightTitle}
              leftCode={sources.left} rightCode={sources.right} topic={selectedTopic} topics={topics}
              onSelect={(topic) => {
                selectTopic(topic);
                scrollToLine(mobileSide, mobileSide === 'left' ? topic.leftLines[0] : topic.rightLines[0]);
              }}>
              {(['left', 'right'] as const).map((side) => (
                <Activity key={side} mode={mobileSide === side ? 'visible' : 'hidden'}>
                  {renderCode(side)}
                </Activity>
              ))}
            </MobileComparisonCode>
          ) : <TooltipProvider><div className="grid min-w-0 grid-cols-1 gap-4 p-5 sm:p-7 lg:grid-cols-2 lg:p-6">
            {(['left', 'right'] as const).map((side) => {
              const isLeft = side === 'left';
              return <section key={side} aria-label={isLeft ? leftTitle : rightTitle} className={`${mobileSide === side ? 'flex' : 'hidden lg:flex'} min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card`}>
                <div className="flex min-h-16 items-center gap-3 border-b border-border px-5 py-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold ${isLeft ? 'bg-surface-elevated text-muted-foreground' : 'bg-primary-subtle text-primary'}`}>{isLeft ? 'A' : 'B'}</span>
                  <div className="min-w-0"><p className="mb-0.5 text-xs text-muted-foreground">{isLeft ? leftLabel : rightLabel}</p><h2 className="text-sm font-semibold">{isLeft ? leftTitle : rightTitle}</h2></div>
                </div>
                {mode === 'preview' ? <div className="min-h-64 p-4 lg:p-5">{isLeft ? leftComponent : rightComponent}</div> : <div className="h-[clamp(360px,55dvh,640px)] min-w-0 p-2.5">
                  {renderCode(side)}
                </div>}
              </section>;
            })}
          </div>
            {mode === 'code' && selectedTopic && <div className="mx-6 mb-5 rounded-lg border border-border bg-card px-4">
              <ComparisonDetails key={selectedTopic.id} topic={selectedTopic} showTitle />
            </div>}
          </TooltipProvider>}
        </TabsContent>)}

        {!showCode && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-white px-5 py-3 text-[11px] text-muted-foreground sm:px-7 lg:px-8">
            <span>같은 조건에서 두 구현을 실행하고 동작을 비교하세요.</span>
            <button type="button" onClick={() => changeView('code')} className="min-h-7 font-medium text-primary hover:underline">구현 코드와 {topics.length}개 비교 포인트 보기 <span aria-hidden="true">↗</span></button>
          </div>
        )}
      </Tabs>
      {footer ? <div className="border-t border-border bg-white">{footer}</div> : null}
    </div>
  );
}
