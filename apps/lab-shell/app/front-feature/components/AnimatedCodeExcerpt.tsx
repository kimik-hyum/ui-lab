'use client';

import { useMemo } from 'react';
import { useMediaQuery } from '@base-ui/react/unstable-use-media-query';
import { codeToKeyedTokens, syncTokenKeys, type KeyedTokensInfo } from '@shikijs/magic-move/core';
import { ShikiMagicMoveRenderer } from '@shikijs/magic-move/react';
import { createHighlighterCoreSync } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import tsx from 'shiki/langs/tsx.mjs';
import darkPlus from 'shiki/themes/dark-plus.mjs';
import '@shikijs/magic-move/style.css';

// This module is loaded only when the compact code viewer opens.
const highlighter = createHighlighterCoreSync({
  langs: [tsx], themes: [darkPlus], engine: createJavaScriptRegexEngine(),
});
const syntax = { lang: 'tsx', theme: 'dark-plus' } as const;
const motionOptions = { duration: 360, delayLeave: 0, delayMove: 0.12, delayEnter: 0.45, animateContainer: false, containerStyle: false };

function markChanges(step: KeyedTokensInfo, other: KeyedTokensInfo, tint: string) {
  const shared = new Set(other.tokens.map((token) => token.key));
  return {
    ...step,
    tokens: step.tokens.map((token) => ({
      ...token,
      bgColor: !shared.has(token.key) && token.content.trim() ? tint : 'transparent',
    })),
  };
}

export default function AnimatedCodeExcerpt({ left, right, side }: { left: string; right: string; side: 'left' | 'right' }) {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)', {});
  const steps = useMemo(() => {
    const { from, to } = syncTokenKeys(codeToKeyedTokens(highlighter, left, syntax), codeToKeyedTokens(highlighter, right, syntax));
    return { left: markChanges(from, to, '#502e35'), right: markChanges(to, from, '#233e61') };
  }, [left, right]);

  return <ShikiMagicMoveRenderer tokens={steps[side]} animate={!reduceMotion} options={motionOptions} />;
}
