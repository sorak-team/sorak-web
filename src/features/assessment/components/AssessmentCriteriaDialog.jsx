import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export function AssessmentCriteriaDialog({ open, onOpenChange }) {
  const { t, i18n } = useTranslation();
  const isVi = (i18n?.language || 'vi').startsWith('vi');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] p-5 gap-0 rounded-none border border-border bg-card">
        <DialogHeader className="pb-3 border-b border-border/60 text-left pr-6">
          <DialogTitle className="text-[15px] font-semibold text-foreground tracking-tight">
            {t('schoolOverview.criteriaDialogTitle', 'Cơ sở phân loại đánh giá học sinh')}
          </DialogTitle>
          <DialogDescription className="text-[12.5px] text-muted-foreground pt-0.5">
            {t(
              'schoolOverview.criteriaDialogDesc',
              'Hệ thống tự động tổng hợp từ kết quả đánh giá hoạt động hằng ngày theo từng mục tiêu của học sinh.',
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-4 text-[12.5px]">
          {/* 1. Quy tắc xếp loại cấp mục tiêu */}
          <div className="border border-border/80 bg-muted/15 rounded-none">
            <div className="px-3.5 py-2 border-b border-border/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isVi ? 'Quy tắc xếp loại cấp mục tiêu' : 'Goal-level classification rules'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border/60">
              <div className="px-3.5 py-2.5 space-y-1">
                <div className="text-[12.5px] font-semibold text-foreground">
                  {isVi ? 'Mục tiêu Chưa đạt' : 'Not Achieved Goal'}
                </div>
                <p className="text-[12px] text-muted-foreground leading-relaxed">
                  {isVi ? (
                    <>
                      Tỷ lệ lượt đánh giá ở mức Chưa đạt{' '}
                      <strong className="font-medium text-foreground">&gt; 40%</strong> tổng số lượt
                      đánh giá của mục tiêu.
                    </>
                  ) : (
                    <>
                      Rate of Not Achieved ratings{' '}
                      <strong className="font-medium text-foreground">&gt; 40%</strong> of total
                      assessments for the goal.
                    </>
                  )}
                </p>
              </div>
              <div className="px-3.5 py-2.5 space-y-1">
                <div className="text-[12.5px] font-semibold text-foreground">
                  {isVi ? 'Mục tiêu Vượt trội' : 'Outstanding Goal'}
                </div>
                <p className="text-[12px] text-muted-foreground leading-relaxed">
                  {isVi ? (
                    <>
                      Tỷ lệ lượt đánh giá ở mức Vượt trội{' '}
                      <strong className="font-medium text-foreground">≥ 40%</strong> tổng số lượt
                      đánh giá của mục tiêu.
                    </>
                  ) : (
                    <>
                      Rate of Outstanding ratings{' '}
                      <strong className="font-medium text-foreground">≥ 40%</strong> of total
                      assessments for the goal.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* 2. Tiêu chí phân loại học sinh */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="border border-border/80 bg-card p-3.5 space-y-2 rounded-none">
              <div className="pb-1.5 border-b border-border/50">
                <span className="font-semibold text-foreground text-[13px]">
                  {t('schoolOverview.criteriaSupportTitle', 'Nhóm Trẻ cần hỗ trợ')}
                </span>
              </div>
              <p className="text-[12px] text-muted-foreground leading-relaxed">
                {isVi
                  ? 'Áp dụng khi thỏa mãn ít nhất một trong các điều kiện sau:'
                  : 'Applied when at least one of the following conditions is met:'}
              </p>
              <ul className="list-disc pl-4 space-y-1.5 leading-relaxed text-[12px] text-muted-foreground">
                <li>
                  {isVi ? (
                    <>
                      Tỷ lệ mục tiêu chưa đạt{' '}
                      <strong className="font-medium text-foreground">≥ 20%</strong> tổng số mục
                      tiêu đã đánh giá.
                    </>
                  ) : (
                    <>
                      Not Achieved goals{' '}
                      <strong className="font-medium text-foreground">≥ 20%</strong> of total
                      assessed goals.
                    </>
                  )}
                </li>
                <li>
                  {isVi ? (
                    <>
                      <strong className="font-medium text-foreground">Hỗ trợ theo lĩnh vực:</strong>{' '}
                      Có <strong className="font-medium text-foreground">≥ 20%</strong> mục tiêu
                      chưa đạt trong 1 lĩnh vực.
                    </>
                  ) : (
                    <>
                      <strong className="font-medium text-foreground">Domain-level support:</strong>{' '}
                      <strong className="font-medium text-foreground">≥ 20%</strong> Not Achieved
                      goals in a single domain.
                    </>
                  )}
                </li>
                <li>
                  {isVi ? (
                    <>
                      <strong className="font-medium text-foreground">Hỗ trợ toàn phần:</strong>{' '}
                      Xuất hiện mục tiêu chưa đạt ở từ{' '}
                      <strong className="font-medium text-foreground">2 lĩnh vực</strong> trở lên.
                    </>
                  ) : (
                    <>
                      <strong className="font-medium text-foreground">Comprehensive support:</strong>{' '}
                      Not Achieved goals appear in{' '}
                      <strong className="font-medium text-foreground">2 or more domains</strong>.
                    </>
                  )}
                </li>
                <li>
                  {isVi ? (
                    <>
                      Có mục tiêu{' '}
                      <strong className="font-medium text-foreground">chưa đạt liên tục</strong>{' '}
                      trong các lượt đánh giá gần nhất.
                    </>
                  ) : (
                    <>
                      Has goals{' '}
                      <strong className="font-medium text-foreground">
                        continuously Not Achieved
                      </strong>{' '}
                      in recent assessments.
                    </>
                  )}
                </li>
              </ul>
            </div>

            <div className="border border-border/80 bg-card p-3.5 space-y-2 rounded-none">
              <div className="pb-1.5 border-b border-border/50">
                <span className="font-semibold text-foreground text-[13px]">
                  {t('schoolOverview.criteriaOutstandingTitle', 'Nhóm Trẻ vượt trội')}
                </span>
              </div>
              <p className="text-[12px] text-muted-foreground leading-relaxed">
                {isVi
                  ? 'Toàn bộ mục tiêu đã đánh giá đạt từ mức Đạt trở lên (không có mục tiêu Chưa đạt), đồng thời:'
                  : 'All assessed goals are Achieved or higher (no Not Achieved goals), and:'}
              </p>
              <ul className="list-disc pl-4 space-y-1.5 leading-relaxed text-[12px] text-muted-foreground">
                <li>
                  {isVi ? (
                    <>
                      <strong className="font-medium text-foreground">
                        Vượt trội theo lĩnh vực:
                      </strong>{' '}
                      Có <strong className="font-medium text-foreground">≥ 30%</strong> mục tiêu đạt
                      mức Vượt trội trong 1 lĩnh vực.
                    </>
                  ) : (
                    <>
                      <strong className="font-medium text-foreground">
                        Domain-level outstanding:
                      </strong>{' '}
                      <strong className="font-medium text-foreground">≥ 30%</strong> Outstanding
                      goals in a single domain.
                    </>
                  )}
                </li>
                <li>
                  {isVi ? (
                    <>
                      <strong className="font-medium text-foreground">Vượt trội toàn diện:</strong>{' '}
                      Có mục tiêu đạt mức Vượt trội ở từ{' '}
                      <strong className="font-medium text-foreground">2 lĩnh vực</strong> trở lên
                      (không tính theo tỷ lệ %).
                    </>
                  ) : (
                    <>
                      <strong className="font-medium text-foreground">
                        Comprehensive outstanding:
                      </strong>{' '}
                      Outstanding goals in{' '}
                      <strong className="font-medium text-foreground">2 or more domains</strong>{' '}
                      (regardless of percentage).
                    </>
                  )}
                </li>
              </ul>
            </div>
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-8 px-4 text-[12.5px] rounded-none border-border cursor-pointer"
          >
            {t('common.close', 'Đóng')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
