import React from 'react';
import { useTranslation } from 'react-i18next';
import { HugeiconsIcon } from '@hugeicons/react';
import { AlertCircleIcon } from '@hugeicons/core-free-icons';

/**
 * Shared clean empty state shown across all planning tabs when no curriculum plan is published yet.
 */
export function CurriculumUnpublishedState({ title, description }) {
  const { t } = useTranslation();

  return (
    <div className="w-full h-[calc(100vh-140px)] flex flex-col items-center justify-center p-8 text-center bg-background select-none">
      <div className="max-w-sm flex flex-col items-center space-y-2">
        <div className="size-11 rounded-none bg-muted/60 border border-border/80 flex items-center justify-center text-muted-foreground mb-1.5">
          <HugeiconsIcon icon={AlertCircleIcon} size={20} />
        </div>
        <h3 className="text-[15px] font-semibold text-foreground tracking-tight">
          {title || t('planning.curriculumUnpublishedTitle', 'Chưa có kế hoạch giáo dục')}
        </h3>
        <p className="text-[13px] text-muted-foreground leading-relaxed">
          {description ||
            t(
              'planning.curriculumUnpublishedDesc',
              'Ban Giám Hiệu chưa công bố bộ chủ đề và mục tiêu cho khối lớp này. Vui lòng quay lại sau khi kế hoạch được ban hành.',
            )}
        </p>
      </div>
    </div>
  );
}
