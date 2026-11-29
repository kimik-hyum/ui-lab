import { ChevronDown } from 'lucide-react';
import type { ComparisonTopic } from './ComparisonTypes';

export function ComparisonDetails({ topic, showTitle = false }: { topic: ComparisonTopic; showTitle?: boolean }) {
  return (
    <details className="group">
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-sm text-xs font-medium text-primary hover:underline [&::-webkit-details-marker]:hidden">
        {showTitle && <span className="mr-1 font-semibold text-foreground">{topic.title}</span>}
        <span className="group-open:hidden">자세히 보기</span>
        <span className="hidden group-open:inline">설명 접기</span>
        <ChevronDown aria-hidden="true" size={14} className="group-open:rotate-180" />
      </summary>
      <div className="space-y-2 border-t border-border py-3 text-[13px] leading-relaxed text-muted-foreground [&_.text-red-300]:text-red-700 [&_.text-blue-300]:text-blue-700">
        {topic.description}
      </div>
    </details>
  );
}
