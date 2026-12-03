import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Cancel01Icon,
  RefreshIcon,
  PlusSignIcon,
  ArrowUp01Icon,
  ArrowDown01Icon,
  PencilEdit02Icon,
  MoreHorizontalIcon,
  Delete02Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/shared/lib/utils';

const formatGoalCode = (code) => {
  if (!code) return '';
  const raw = String(code).trim().toUpperCase();
  const digitsMatch = raw.match(/\d+/);
  if (digitsMatch) {
    const num = parseInt(digitsMatch[0], 10);
    if (!isNaN(num)) {
      return `MT ${num < 10 ? '0' + num : num}`;
    }
  }
  return raw;
};

const getRoutineSlotNames = (t) => ({
  ARRIVAL_PLAY: t('routineSlots.ARRIVAL_PLAY.name', 'Đón trẻ, chơi'),
  MORNING_EXERCISE: t('routineSlots.MORNING_EXERCISE.name', 'Thể dục sáng'),
  DIRECTED_STUDY: t('routineSlots.DIRECTED_STUDY.name', 'Học'),
  CORNER_PLAY: t('routineSlots.CORNER_PLAY.name', 'Chơi, hoạt động ở các góc'),
  OUTDOOR_PLAY: t('routineSlots.OUTDOOR_PLAY.name', 'Chơi ngoài trời'),
  AFTERNOON_ACTIVITY: t(
    'routineSlots.AFTERNOON_ACTIVITY.name',
    'Chơi, hoạt động theo ý thích (Chiều)',
  ),
  RETURN_CHILD: t('routineSlots.RETURN_CHILD.name', 'Trả trẻ'),
});

const getDomainNames = (t) => ({
  PHYSICAL: t('domains.physicalTitle', 'Phát triển thể chất'),
  COGNITIVE: t('domains.cognitiveTitle', 'Phát triển nhận thức'),
  LANGUAGE: t('domains.languageTitle', 'Phát triển ngôn ngữ'),
  SOCIO_EMOTIONAL: t('domains.socialEmotionalTitle', 'Phát triển tình cảm và kỹ năng xã hội'),
  AESTHETIC: t('domains.aestheticTitle', 'Phát triển thẩm mỹ'),
  Physical: t('domains.physicalTitle', 'Phát triển thể chất'),
  Cognitive: t('domains.cognitiveTitle', 'Phát triển nhận thức'),
  Language: t('domains.languageTitle', 'Phát triển ngôn ngữ'),
  'Socio-emotional': t('domains.socialEmotionalTitle', 'Phát triển tình cảm và kỹ năng xã hội'),
  'Socio Emotional': t('domains.socialEmotionalTitle', 'Phát triển tình cảm và kỹ năng xã hội'),
  Aesthetic: t('domains.aestheticTitle', 'Phát triển thẩm mỹ'),
  'Thể chất': t('domains.physicalTitle', 'Phát triển thể chất'),
  'Nhận thức': t('domains.cognitiveTitle', 'Phát triển nhận thức'),
  'Ngôn ngữ': t('domains.languageTitle', 'Phát triển ngôn ngữ'),
  'Tình cảm - Kỹ năng xã hội': t(
    'domains.socialEmotionalTitle',
    'Phát triển tình cảm và kỹ năng xã hội',
  ),
  'Thẩm mỹ': t('domains.aestheticTitle', 'Phát triển thẩm mỹ'),
});

const getDomainText = (slot, domainNames) => {
  const d =
    slot.domainLabel ||
    slot.criteria?.domainLabel ||
    slot.domain ||
    slot.criteria?.domain ||
    slot.goal?.domain ||
    '';
  if (!d) return '';
  const str = typeof d === 'string' ? d.trim() : '';
  return domainNames[str.toUpperCase()] || domainNames[str] || str;
};

const getIndicatorText = (slot, t) => {
  const val =
    slot.indicatorCode ||
    slot.indicator ||
    slot.criteria?.indicatorCode ||
    slot.criteria?.indicator ||
    (typeof slot.goal === 'object' ? slot.goal?.indicatorCode || slot.goal?.indicator : '');
  if (val && typeof val === 'string' && val.trim()) {
    return val.trim();
  }
  return t('planning.notApplicableCreche', 'Không áp dụng (Khối Nhà trẻ)');
};

export function ActivitySlotPopover({
  slot,
  day,
  allSlotsInCell = [],
  isOpen,
  onClose,
  onClearSlot,
  onChangeActivity,
  onAddActivity,
  onEditActivity,
  onReorderActivities,
  onSelectSlot,
  readOnly = false,
}) {
  const { t } = useTranslation();
  const ROUTINE_SLOT_NAMES = useMemo(() => getRoutineSlotNames(t), [t]);
  const DOMAIN_NAMES = useMemo(() => getDomainNames(t), [t]);
  const [localSlots, setLocalSlots] = useState([]);
  const [activeSlotId, setActiveSlotId] = useState(slot?.id);

  useEffect(() => {
    if (allSlotsInCell && allSlotsInCell.length > 0) {
      setLocalSlots(allSlotsInCell);
    } else if (slot) {
      setLocalSlots([slot]);
    } else {
      setLocalSlots([]);
    }
  }, [allSlotsInCell, slot]);

  useEffect(() => {
    if (slot?.id) {
      setActiveSlotId(slot.id);
    }
  }, [slot?.id]);

  const displaySlots = localSlots.length > 0 ? localSlots : slot ? [slot] : [];
  const routineKey = slot?.routineSlot || slot?.routine_slot;
  const routineName =
    ROUTINE_SLOT_NAMES[routineKey] || t('planning.educActivityFallback', 'Hoạt động giáo dục');

  // Lắng nghe phím Delete / Backspace để xoá hoạt động giáo dục đang chọn
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target.isContentEditable
      ) {
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        const target = displaySlots.find((s) => s.id === activeSlotId) || displaySlots[0] || slot;
        if (target && onClearSlot) {
          e.preventDefault();
          e.stopImmediatePropagation();
          onClearSlot(target);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeSlotId, displaySlots, slot, onClearSlot]);

  if (!isOpen || !slot) return null;

  // Lấy riêng ngày (bỏ chữ Thứ)
  const rawDate = day?.date || slot.date || slot.dayLabel || '';
  const dateOnly = rawDate ? rawDate.split(/[·,]/).pop().trim() : '';

  // Hoán đổi thứ tự của hoạt động
  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= displaySlots.length) return;
    const updated = [...displaySlots];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setLocalSlots(updated);
    if (onReorderActivities) {
      onReorderActivities(updated);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in-0 duration-200"
      onClick={onClose}
      data-name="WeeklySlotDetailDrawer"
    >
      <div
        className="w-full max-w-[580px] h-full bg-card border-l border-border shadow-2xl flex flex-col justify-between text-foreground select-none overflow-hidden animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Drawer Header: Tiêu đề + 2 Badge (Loại hoạt động & Ngày) đồng bộ chuẩn giao diện Sorak */}
        <div className="flex items-start justify-between p-6 border-b border-border bg-card shrink-0">
          <div className="flex flex-col gap-1 min-w-0 pr-4">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[18px] font-semibold text-foreground tracking-tight truncate">
                {t('planning.weeklySlotDetailTitle', 'Chi tiết slot tuần')}
              </h2>
              {/* Badge 1: Loại hoạt động giáo dục (Xanh nhẹ) */}
              <span className="inline-flex items-center h-6 px-2.5 text-[11.5px] font-medium bg-blue-500/10 text-[#1447e6] dark:text-blue-400 border border-blue-500/20 rounded-none shrink-0 select-none whitespace-nowrap">
                {routineName}
              </span>
              {/* Badge 2: Ngày (Muted neutral) */}
              {dateOnly && (
                <span className="inline-flex items-center h-6 px-2 text-[11.5px] font-medium bg-muted/80 text-foreground border border-border/80 shrink-0 select-none">
                  {dateOnly}
                </span>
              )}
              {/* Badge 3: Khóa dạy do ngày lễ / sự kiện hoặc chuyển lịch */}
              {day?.isLocked && (
                <span className="inline-flex items-center h-6 px-2 text-[11px] font-semibold bg-blue-500/10 text-[#1447e6] dark:text-blue-400 border border-blue-500/25 rounded-none shrink-0 select-none">
                  {day?.holiday?.makeupDate ? (
                    (() => {
                      const parts = day.holiday.makeupDate.split('-');
                      return t('planning.holidayMovedSaturday', {
                        date: `${parts[2]}/${parts[1]}`,
                        defaultValue: `Lịch dạy dời sang T7 (${parts[2]}/${parts[1]})`,
                      });
                    })()
                  ) : (
                    <span>
                      {day.lockReason
                        ? t('planning.dayOffReason', {
                            reason: day.lockReason,
                            defaultValue: `Lịch nghỉ: ${day.lockReason}`,
                          })
                        : t('planning.dayOff', 'Ngày nghỉ')}
                    </span>
                  )}
                </span>
              )}
              {/* Badge 4: Dạy bù nếu có */}
              {(slot?.notes?.includes('[Dạy bù') || day?.isSaturdayMakeup) && (() => {
                const makeupDateMatch = slot?.notes?.match(/\[Dạy bù ngày (.*?)\]/);
                return (
                  <span className="inline-flex items-center h-6 px-2 text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 rounded-none shrink-0 select-none">
                    {makeupDateMatch
                      ? t('planning.makeupDateBadge', {
                          date: makeupDateMatch[1],
                          defaultValue: `[Dạy bù ngày ${makeupDateMatch[1]}]`,
                        })
                      : t('planning.bghMakeupLabel', 'Dạy bù BGH')}
                  </span>
                );
              })()}
            </div>

            <p className="text-[12px] text-muted-foreground font-normal mt-0.5">
              {t(
                'planning.weeklySlotDetailDesc',
                'Xem chi tiết các hoạt động giáo dục, nội dung mục tiêu và tiến trình bài dạy trong khung giờ sinh hoạt của tuần.',
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="size-8.5 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors rounded-none cursor-pointer shrink-0"
            title={t('planning.closeDrawerTooltip', 'Đóng drawer')}
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} />
          </button>
        </div>

        {/* 2. Drawer Scrollable Body: Bắt đầu ngay với các thẻ bài dạy thoáng đãng */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-background">
          {/* Danh sách các hoạt động giáo dục trong slot */}
          <div className="space-y-5">
            {displaySlots.map((itemSlot, index) => {
              const activityNumber = index + 1;
              const isSelected = activeSlotId === itemSlot.id;
              const domainText = getDomainText(itemSlot, DOMAIN_NAMES);
              const indicatorText = getIndicatorText(itemSlot, t);

              return (
                <div
                  key={itemSlot.id || index}
                  onClick={() => {
                    setActiveSlotId(itemSlot.id);
                    if (onSelectSlot) onSelectSlot(itemSlot);
                  }}
                  className={cn(
                    'p-5 border bg-card shadow-2xs rounded-none flex flex-col gap-3.5 transition-all cursor-pointer',
                    isSelected
                      ? 'border-foreground/70 ring-1 ring-foreground/20'
                      : 'border-border hover:border-foreground/30',
                  )}
                >
                  {/* Hàng Header: Tiêu đề + Cụm điều hướng thứ tự & Menu 3 chấm gom gọn trên 1 hàng */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1 flex-1 min-w-0 pr-1">
                      <span className="text-[11.5px] font-mono font-semibold text-muted-foreground tracking-wider uppercase">
                        {t('planning.activityNumber', {
                          number: activityNumber,
                          defaultValue: `Hoạt động ${activityNumber}`,
                        })}
                      </span>
                      <h4 className="text-[16px] font-semibold text-foreground leading-snug break-words">
                        {itemSlot.title}
                      </h4>
                    </div>

                    {/* Cụm thao tác trên cùng 1 hàng: Nút lên/xuống (nếu >1) + Menu 3 chấm (...) */}
                    <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                      {displaySlots.length > 1 && (
                        <>
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMove(index, -1);
                            }}
                            className="size-8 border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-25 disabled:hover:bg-background disabled:cursor-not-allowed flex items-center justify-center transition-colors rounded-none cursor-pointer"
                            title={t('planning.moveUpTooltip', 'Di chuyển lên trên')}
                          >
                            <HugeiconsIcon icon={ArrowUp01Icon} size={15} />
                          </button>
                          <button
                            type="button"
                            disabled={index === displaySlots.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMove(index, 1);
                            }}
                            className="size-8 border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-25 disabled:hover:bg-background disabled:cursor-not-allowed flex items-center justify-center transition-colors rounded-none cursor-pointer"
                            title={t('planning.moveDownTooltip', 'Di chuyển xuống dưới')}
                          >
                            <HugeiconsIcon icon={ArrowDown01Icon} size={15} />
                          </button>
                        </>
                      )}

                      {/* Menu 3 chấm gom gọn các thao tác: Sửa giáo án, Đổi hoạt động, Gỡ khỏi slot */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="size-8 border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors rounded-none cursor-pointer"
                            title={t('planning.actionOptionsTooltip', 'Tùy chọn thao tác')}
                          >
                            <HugeiconsIcon icon={MoreHorizontalIcon} size={16} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 rounded-none shadow-md">
                          {onEditActivity && (
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditActivity(itemSlot);
                              }}
                              className="cursor-pointer gap-2.5 text-[12.5px] py-2 rounded-none"
                            >
                              <HugeiconsIcon
                                icon={PencilEdit02Icon}
                                size={15}
                                className="text-muted-foreground"
                              />
                              <span>
                                {readOnly
                                  ? t('planning.viewLessonPlanDetail', 'Xem chi tiết giáo án')
                                  : t('planning.editLessonPlan', 'Chỉnh sửa giáo án')}
                              </span>
                            </DropdownMenuItem>
                          )}
                          {!readOnly && !day?.isLocked && onChangeActivity && (
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                onChangeActivity(itemSlot, day);
                              }}
                              className="cursor-pointer gap-2.5 text-[12.5px] py-2 rounded-none"
                            >
                              <HugeiconsIcon
                                icon={RefreshIcon}
                                size={15}
                                className="text-muted-foreground"
                              />
                              <span>
                                {t('planning.switchAnotherActivity', 'Đổi hoạt động khác')}
                              </span>
                            </DropdownMenuItem>
                          )}
                          {!readOnly && onClearSlot && (
                            <>
                              <DropdownMenuSeparator className="my-1" />
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onClearSlot(itemSlot);
                                }}
                                className="cursor-pointer gap-2.5 text-[12.5px] py-2 text-destructive focus:text-destructive focus:bg-destructive/10 rounded-none"
                              >
                                <HugeiconsIcon icon={Delete02Icon} size={15} />
                                <span>{t('planning.removeFromSlot', 'Gỡ khỏi slot')}</span>
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  {/* Người thêm vào lịch tuần & Giáo viên soạn bài */}
                  {(itemSlot.slotCreatorName ||
                    itemSlot.creatorName ||
                    itemSlot.activityCreatorName) && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-2 px-2.5 bg-muted/25 border border-border/60 text-[12px] text-muted-foreground select-none">
                      {(itemSlot.slotCreatorName || itemSlot.creatorName) && (
                        <div className="flex items-center gap-1.5">
                          <HugeiconsIcon
                            icon={UserIcon}
                            size={12}
                            className="text-muted-foreground/70"
                          />
                          <span className="text-muted-foreground/80">
                            {t('planning.scheduledBy', 'Xếp lịch bởi:')}
                          </span>
                          <span className="font-medium text-foreground">
                            {itemSlot.slotCreatorName || itemSlot.creatorName}
                          </span>
                        </div>
                      )}
                      {(itemSlot.slotUpdaterName || itemSlot.updaterName) &&
                        (itemSlot.slotUpdaterName || itemSlot.updaterName) !==
                          (itemSlot.slotCreatorName || itemSlot.creatorName) && (
                          <div className="flex items-center gap-1 text-[11.5px]">
                            <span className="text-muted-foreground/70">
                              {t('planning.rescheduledBy', 'Dời/sửa:')}
                            </span>
                            <span className="font-medium text-foreground">
                              {itemSlot.slotUpdaterName || itemSlot.updaterName}
                            </span>
                          </div>
                        )}
                      {itemSlot.activityCreatorName && (
                        <div className="flex items-center gap-1.5 border-l border-border/80 pl-3">
                          <span className="text-muted-foreground/70">
                            {t('planning.composedBy', 'Soạn bài:')}
                          </span>
                          <span className="font-medium text-foreground">
                            {itemSlot.activityCreatorName}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Thông tin Lĩnh vực, Mục tiêu GD, Chỉ số BGD, Nội dung GD: Thoáng đãng */}
                  <div className="space-y-1.5 text-[13px] border-t border-border/50 pt-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-muted-foreground min-w-[85px] shrink-0">
                        {t('planning.domainLabelColon', 'Lĩnh vực:')}
                      </span>
                      <span className="text-foreground font-medium">{domainText || '—'}</span>
                    </div>

                    {(itemSlot.goalCode || itemSlot.goalTitle) && (
                      <div className="flex items-baseline gap-2">
                        <span className="text-muted-foreground min-w-[85px] shrink-0">
                          {t('planning.goalLabelColon', 'Mục tiêu:')}
                        </span>
                        <div className="flex items-baseline gap-2 flex-wrap">
                          {itemSlot.goalCode && (
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-mono text-[11px] font-semibold shrink-0 select-none">
                              {formatGoalCode(itemSlot.goalCode)}
                            </span>
                          )}
                          <span className="text-foreground font-medium">
                            {itemSlot.goalTitle || ''}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex items-baseline gap-2">
                      <span className="text-muted-foreground min-w-[85px] shrink-0">
                        {t('planning.bgdIndicatorColon', 'Chỉ số BGD:')}
                      </span>
                      <span
                        className={cn(
                          indicatorText && !indicatorText.includes('Không áp dụng')
                            ? 'text-foreground font-medium'
                            : 'text-muted-foreground font-normal',
                        )}
                      >
                        {indicatorText}
                      </span>
                    </div>

                    {(itemSlot.contentTitle || itemSlot.content) && (
                      <div className="flex items-baseline gap-2">
                        <span className="text-muted-foreground min-w-[85px] shrink-0">
                          {t('planning.contentLabelColon', 'Nội dung:')}
                        </span>
                        <span className="text-foreground">
                          {itemSlot.contentTitle || itemSlot.content}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Chi tiết giáo án bài dạy: Rộng rãi, dễ đọc */}
                  <div className="space-y-4 text-[13px] border-t border-border/50 pt-3 leading-relaxed">
                    {/* 1. Mục tiêu hoạt động */}
                    {itemSlot.objective && (
                      <div className="space-y-1">
                        <div className="font-semibold text-foreground text-[13px]">
                          {t('planning.actGoalHeading1', '1. Mục tiêu hoạt động')}
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                          {itemSlot.objective}
                        </p>
                      </div>
                    )}

                    {/* 2. Chuẩn bị */}
                    {itemSlot.preparation && (
                      <div className="space-y-1">
                        <div className="font-semibold text-foreground text-[13px]">
                          {t('planning.actPrepHeading2', '2. Chuẩn bị')}
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                          {itemSlot.preparation}
                        </p>
                      </div>
                    )}

                    {/* 3. Tiến trình bài dạy */}
                    {itemSlot.procedure && (
                      <div className="space-y-1">
                        <div className="font-semibold text-foreground text-[13px]">
                          {t('planning.actProcedureHeading3', '3. Tiến trình bài dạy')}
                        </div>
                        <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                          {itemSlot.procedure}
                        </p>
                      </div>
                    )}

                    {/* 4. Đánh giá / Tiêu chí đạt */}
                    {(itemSlot.evaluation || itemSlot.evaluationCriteria) && (
                      <div className="space-y-1">
                        <div className="font-semibold text-foreground text-[13px]">
                          {t('planning.actEvalHeading4', '4. Đánh giá / Tiêu chí đạt')}
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                          {itemSlot.evaluation || itemSlot.evaluationCriteria}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Nút Thêm hoạt động vào slot này (chỉ khi slot chưa có hoạt động, ngày không bị khóa và không ở chế độ readOnly) */}
          {onAddActivity && !day?.isLocked && !readOnly && displaySlots.length === 0 && (
            <button
              type="button"
              onClick={() => onAddActivity(slot, day)}
              className="w-full h-10 border border-dashed border-border hover:border-primary/60 hover:bg-primary/5 text-primary text-[13px] font-medium rounded-none flex items-center justify-center gap-2 transition-colors cursor-pointer select-none"
            >
              <HugeiconsIcon icon={PlusSignIcon} size={15} />
              <span>{t('planning.addActivityToSlotBtn', 'Thêm hoạt động vào slot này')}</span>
            </button>
          )}
          {day?.isLocked && (
            <div className="w-full p-2.5 border border-dashed border-red-500/30 bg-red-500/5 text-red-600 dark:text-red-400 text-[12px] font-medium flex items-center justify-center gap-1.5 select-none">
              <span>🔒</span>
              <span>
                {t('planning.dayLockedNoAdd', {
                  reason: day.lockReason ? ` (${day.lockReason})` : '',
                  defaultValue: `Ngày này đã bị khóa lịch dạy${day.lockReason ? ` (${day.lockReason})` : ''}. Không thể xếp thêm hoạt động.`,
                })}
              </span>
            </div>
          )}
        </div>

        {/* 3. Drawer Footer */}
        <div className="p-4 border-t border-border bg-card flex items-center justify-between shrink-0">
          <span className="text-[12.5px] text-muted-foreground">
            {t('planning.totalActsInSlotFooter', {
              count: displaySlots.length,
              defaultValue: `Tổng cộng ${displaySlots.length} hoạt động trong slot`,
            })}
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-9 px-6 text-[13px] font-medium rounded-none border border-border bg-background hover:bg-muted text-foreground cursor-pointer shadow-none transition-colors"
          >
            {t('common.close', 'Đóng')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ActivitySlotPopover;
