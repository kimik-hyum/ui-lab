import type React from 'react';

export type ComparisonTopic = {
    id: string;
    title: string;
    summary: { left: React.ReactNode; right: React.ReactNode };
    description: React.ReactNode;
    leftLines: number[];
    rightLines: number[];
};
