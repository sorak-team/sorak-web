import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Cancel01Icon,
  CheckmarkCircle01Icon,
  ArrowRight01Icon,
  Calendar01Icon,
  Target01Icon,
  CheckmarkSquare02Icon,
  AlertCircleIcon,
  ReloadIcon,
  PrinterIcon,
  Clock01Icon,
  InformationCircleIcon,
  BookOpen01Icon,
  SendIcon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { ClassVisual } from '@/features/classes';
import { cn } from '@/shared/lib/utils';
import { toast } from 'sonner';
import { useAuthStore, isBghRole } from '@/features/auth';
import { planningApi } from '../planning.api';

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

// Preschool Domain Labels & Accent Colors
const getDomainStyles = (t) => ({
  PHYSICAL: {
    label: t('domains.physical', 'Thể chất'),
    shortLabel: t('domains.physical', 'Thể chất'),
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    text: 'text-blue-700 dark:text-blue-300',
    border: 'border-blue-200 dark:border-blue-800',
  },
  COGNITIVE: {
    label: t('domains.cognitive', 'Nhận thức'),
    shortLabel: t('domains.cognitive', 'Nhận thức'),
    bg: 'bg-indigo-50 dark:bg-indigo-950/40',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-200 dark:border-indigo-800',
  },
  LANGUAGE: {
    label: t('domains.language', 'Ngôn ngữ'),
    shortLabel: t('domains.language', 'Ngôn ngữ'),
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-800',
  },
  SOCIO_EMOTIONAL: {
    label: t('domains.socialEmotionalTitle', 'Tình cảm - Xã hội'),
    shortLabel: t('domains.socialEmotionalShort', 'Tình cảm - XH'),
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-800',
  },
  AESTHETIC: {
    label: t('domains.aesthetic', 'Thẩm mỹ'),
    shortLabel: t('domains.aesthetic', 'Thẩm mỹ'),
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    text: 'text-rose-700 dark:text-rose-300',
    border: 'border-rose-200 dark:border-rose-800',
  },
});

const getGradeLabels = (t) => ({
  NHA_TRE: t('classes.gradeNhaTre', 'Khối Nhà trẻ'),
  MAM: t('classes.gradeMam', 'Khối Mầm'),
  CHOI: t('classes.gradeChoi', 'Khối Chồi'),
  LA: t('classes.gradeLa', 'Khối Lá'),
});

const getRoutineSlots = (t) => [
  {
    key: 'ARRIVAL_PLAY',
    label: t('routineSlots.ARRIVAL_PLAY.name', 'Đón Trẻ, Chơi'),
    lines: t('routineSlots.ARRIVAL_PLAY.lines', {
      returnObjects: true,
      defaultValue: ['Đón Trẻ, Chơi'],
    }),
    time: '07:15 – 08:00',
    session: 'MORNING',
  },
  {
    key: 'MORNING_EXERCISE',
    label: t('routineSlots.MORNING_EXERCISE.name', 'Thể Dục Sáng'),
    lines: t('routineSlots.MORNING_EXERCISE.lines', {
      returnObjects: true,
      defaultValue: ['Thể Dục Sáng'],
    }),
    time: '08:00 – 08:30',
    session: 'MORNING',
  },
  {
    key: 'DIRECTED_STUDY',
    label: t('routineSlots.DIRECTED_STUDY.name', 'Học'),
    lines: t('routineSlots.DIRECTED_STUDY.lines', { returnObjects: true, defaultValue: ['Học'] }),
    time: '08:30 – 09:15',
    isCore: true,
    session: 'MORNING',
  },
  {
    key: 'CORNER_PLAY',
    label: t('routineSlots.CORNER_PLAY.name', 'Chơi, Hoạt Động Ở Các Góc'),
    lines: t('routineSlots.CORNER_PLAY.lines', {
      returnObjects: true,
      defaultValue: ['Chơi, Hoạt', 'Động Ở Các', 'Góc'],
    }),
    time: '09:15 – 10:15',
    session: 'MORNING',
  },
  {
    key: 'OUTDOOR_PLAY',
    label: t('routineSlots.OUTDOOR_PLAY.name', 'Chơi Ngoài Trời'),
    lines: t('routineSlots.OUTDOOR_PLAY.lines', {
      returnObjects: true,
      defaultValue: ['Chơi Ngoài', 'Trời'],
    }),
    time: '10:15 – 11:00',
    session: 'MORNING',
  },
  {
    key: 'AFTERNOON_ACTIVITY',
    label: t('routineSlots.AFTERNOON_ACTIVITY.name', 'Chơi, Hoạt Động Theo Ý Thích'),
    lines: t('routineSlots.AFTERNOON_ACTIVITY.lines', {
      returnObjects: true,
      defaultValue: ['Chơi, Hoạt', 'Động Theo Ý', 'Thích'],
    }),
    time: '14:00 – 14:45',
    session: 'AFTERNOON',
  },
  {
    key: 'RETURN_CHILD',
    label: t('routineSlots.RETURN_CHILD.name', 'Trả Trẻ'),
    lines: t('routineSlots.RETURN_CHILD.lines', { returnObjects: true, defaultValue: ['Trả Trẻ'] }),
    time: '15:30 – 16:30',
    session: 'AFTERNOON',
  },
];

const getWeekDays = (t) => [
  { key: 'MONDAY', short: t('common.mon', 'T2'), full: t('common.monday', 'Thứ Hai'), offset: 0 },
  { key: 'TUESDAY', short: t('common.tue', 'T3'), full: t('common.tuesday', 'Thứ Ba'), offset: 1 },
  {
    key: 'WEDNESDAY',
    short: t('common.wed', 'T4'),
    full: t('common.wednesday', 'Thứ Tư'),
    offset: 2,
  },
  {
    key: 'THURSDAY',
    short: t('common.thu', 'T5'),
    full: t('common.thursday', 'Thứ Năm'),
    offset: 3,
  },
  { key: 'FRIDAY', short: t('common.fri', 'T6'), full: t('common.friday', 'Thứ Sáu'), offset: 4 },
];

const getCleanWeekName = (name, weekNumber, t) => {
  if (!name)
    return t('planning.weekIndex', { number: weekNumber, defaultValue: `Tuần ${weekNumber}` });
  return name
    .replace(/^Tuần\s*\d+\s*:\s*/i, '')
    .replace(/^Week\s*\d+\s*:\s*/i, '')
    .trim();
};

export function ThemePlanReviewDrawer({
  isOpen,
  onClose,
  classId,
  themeId,
  onPlanStatusUpdated,
  isTeacherView = false,
}) {
  const { t } = useTranslation();
  const DOMAIN_STYLES = useMemo(() => getDomainStyles(t), [t]);
  const GRADE_LABELS = useMemo(() => getGradeLabels(t), [t]);
  const ROUTINE_SLOTS = useMemo(() => getRoutineSlots(t), [t]);
  const WEEK_DAYS = useMemo(() => getWeekDays(t), [t]);

  const user = useAuthStore((state) => state.user);
  const isBGH = isBghRole(user?.role) && !isTeacherView;

  const [activeTab, setActiveTab] = useState('timetable'); // 'timetable' | 'goals'
  const [selectedWeekIndex, setSelectedWeekIndex] = useState(0); // 0 -> Week 1, -1 -> All weeks
  const [visitedWeeks, setVisitedWeeks] = useState(() => new Set());
  const [hasVisitedGoals, setHasVisitedGoals] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [previewData, setPreviewData] = useState(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [selectedActivityForModal, setSelectedActivityForModal] = useState(null);

  // All routine slots
  const visibleSlots = ROUTINE_SLOTS;

  // Reset selected week and visited steps when drawer opens or class/theme changes
  useEffect(() => {
    setSelectedWeekIndex(0);
    setActiveTab('timetable');
    setVisitedWeeks(new Set());
    setHasVisitedGoals(false);
  }, [classId, themeId, isOpen]);

  // Track which weeks BGH has viewed
  useEffect(() => {
    if (!isOpen || isLoading || activeTab !== 'timetable') return;
    const weeks = previewData?.timetableByWeek;
    if (!weeks?.length) return;
    if (selectedWeekIndex >= 0 && selectedWeekIndex < weeks.length) {
      setVisitedWeeks((prev) => {
        if (prev.has(selectedWeekIndex)) return prev;
        const next = new Set(prev);
        next.add(selectedWeekIndex);
        return next;
      });
    }
  }, [isOpen, isLoading, activeTab, selectedWeekIndex, previewData?.timetableByWeek]);

  // Track whether BGH has viewed the Goals tab
  useEffect(() => {
    if (!isOpen || isLoading || activeTab !== 'goals') return;
    setHasVisitedGoals(true);
  }, [isOpen, isLoading, activeTab]);

  const totalWeeks = previewData?.timetableByWeek?.length || 0;
  const visitedWeeksCount = visitedWeeks.size;
  const hasViewedAllWeeks = totalWeeks > 0 && visitedWeeksCount >= totalWeeks;
  const hasCompletedReviewSteps = hasViewedAllWeeks && hasVisitedGoals;

  const handleNextReviewStep = () => {
    if (activeTab === 'timetable') {
      if (selectedWeekIndex < totalWeeks - 1) {
        setSelectedWeekIndex(selectedWeekIndex + 1);
        return;
      }
      const firstUnvisitedIdx = Array.from({ length: totalWeeks }, (_, i) => i).find(
        (i) => !visitedWeeks.has(i),
      );
      if (firstUnvisitedIdx !== undefined) {
        setSelectedWeekIndex(firstUnvisitedIdx);
        return;
      }
      setActiveTab('goals');
      return;
    }

    const firstUnvisitedIdx = Array.from({ length: totalWeeks }, (_, i) => i).find(
      (i) => !visitedWeeks.has(i),
    );
    if (firstUnvisitedIdx !== undefined) {
      setSelectedWeekIndex(firstUnvisitedIdx);
      setActiveTab('timetable');
    }
  };

  // Fetch full appraisal preview data
  const fetchPreview = useCallback(async () => {
    if (!classId || !themeId) return;
    setIsLoading(true);
    try {
      const data = await planningApi.getThemePlanAppraisalPreview(classId, { themeId });
      setPreviewData(data);
      setRejectReasonInput('');
    } catch (err) {
      console.error('Failed to load appraisal preview:', err);
      toast.error(t('planning.loadClassPlanError', 'Không thể tải chi tiết kế hoạch của lớp.'));
    } finally {
      setIsLoading(false);
    }
  }, [classId, themeId, t]);

  useEffect(() => {
    if (isOpen) {
      fetchPreview();
    }
  }, [isOpen, fetchPreview]);

  // Goal lookup map: goalCode -> { id, goalCode, description, domainKey, domainLabel }
  const goalsMap = useMemo(() => {
    const map = new Map();
    if (!previewData?.domainsSummary) return map;
    for (const d of previewData.domainsSummary) {
      for (const g of d.goals || []) {
        map.set(g.goalCode, {
          id: g.id,
          goalCode: g.goalCode,
          description: g.description,
          domainKey: d.domainKey,
          domainLabel: d.domainLabel,
        });
      }
    }
    return map;
  }, [previewData?.domainsSummary]);

  // Active week data
  const activeWeek = useMemo(() => {
    if (!previewData?.timetableByWeek || selectedWeekIndex < 0) return null;
    return previewData.timetableByWeek[selectedWeekIndex] || previewData.timetableByWeek[0] || null;
  }, [previewData?.timetableByWeek, selectedWeekIndex]);

  // Activities in active week
  const activeWeekActivities = useMemo(() => {
    if (!activeWeek?.scheduleGrid) return [];
    return Object.values(activeWeek.scheduleGrid).flat();
  }, [activeWeek]);

  // Keyboard shortcut: Escape to close modals/drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') {
        if (selectedActivityForModal) {
          setSelectedActivityForModal(null);
        } else if (isRejectModalOpen) {
          setIsRejectModalOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isOpen,
    onClose,
    selectedActivityForModal,
    isRejectModalOpen,
  ]);

  // Execute Approval
  const handleApprove = async () => {
    if (!previewData) return;
    if (isBGH && !hasCompletedReviewSteps) {
      toast.warning(
        t(
          'planning.viewAllStepsRequired',
          `Vui lòng xem qua tất cả ${totalWeeks} tuần và mục tiêu trước khi phê duyệt.`,
        ),
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const targetClassId = previewData.class.publicId || previewData.class.id;
      const targetThemeId = previewData.theme.publicId || previewData.theme.id;

      await planningApi.approveThemePlan(targetClassId, {
        themeId: targetThemeId,
        themeName: previewData.theme.name,
      });

      toast.success(
        t('planning.approveSuccess', {
          name: previewData.class.name,
          defaultValue: `Đã phê duyệt kế hoạch lớp ${previewData.class.name} thành công!`,
        }),
      );
      if (onPlanStatusUpdated) onPlanStatusUpdated();
      fetchPreview();
    } catch (err) {
      console.error('Approve failed:', err);
      toast.error(
        err?.response?.data?.message || t('planning.approveFailed', 'Phê duyệt thất bại.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Execute Revision Request
  const handleReject = async () => {
    if (!previewData) return;
    if (isBGH && !hasCompletedReviewSteps) {
      toast.warning(
        t(
          'planning.viewAllStepsRequired',
          `Vui lòng xem qua tất cả ${totalWeeks} tuần và mục tiêu trước khi yêu cầu sửa.`,
        ),
      );
      return;
    }
    const trimmedReason = rejectReasonInput.trim();
    if (!trimmedReason) {
      toast.warning(
        t(
          'planning.rejectReasonRequired',
          'Vui lòng nhập lý do cụ thể cần điều chỉnh để giáo viên nắm rõ.',
        ),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const targetClassId = previewData.class.publicId || previewData.class.id;
      const targetThemeId = previewData.theme.publicId || previewData.theme.id;

      await planningApi.requestThemePlanRevision(targetClassId, {
        themeId: targetThemeId,
        themeName: previewData.theme.name,
        reason: trimmedReason,
      });

      toast.success(
        t('planning.rejectSuccess', {
          name: previewData.class.name,
          defaultValue: `Đã gửi yêu cầu chỉnh sửa cho giáo viên lớp ${previewData.class.name}!`,
        }),
      );
      setRejectReasonInput('');
      setIsRejectModalOpen(false);
      if (onPlanStatusUpdated) onPlanStatusUpdated();
      fetchPreview();
    } catch (err) {
      console.error('Revision request failed:', err);
      toast.error(
        err?.response?.data?.message || t('planning.rejectFailed', 'Gửi yêu cầu sửa thất bại.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Execute Teacher Submit
  const handleTeacherSubmit = async () => {
    if (!previewData) return;
    setIsSubmitting(true);
    try {
      const targetClassId = previewData.class.publicId || previewData.class.id || classId;
      const targetThemeId = previewData.theme.publicId || previewData.theme.id || themeId;

      await planningApi.submitThemePlan(targetClassId, {
        themeId: targetThemeId,
        themeName: previewData.theme.name,
      });

      toast.success(
        t('planning.submitPlanSuccess', {
          name: previewData.theme.name,
          defaultValue: `Đã nộp kế hoạch chủ đề "${previewData.theme.name}" cho Ban Giám Hiệu phê duyệt thành công!`,
        }),
      );
      if (onPlanStatusUpdated) onPlanStatusUpdated();
      fetchPreview();
    } catch (err) {
      console.error('Teacher submit failed:', err);
      toast.error(
        err?.response?.data?.message ||
          t('planning.submitPlanError', 'Có lỗi xảy ra khi nộp kế hoạch.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format date helper
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const clean = String(dateStr).split('T')[0];
      const parts = clean.split('-');
      if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
      return new Date(dateStr).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  // Helper: compute display date (dd/mm) for a timetable day column
  const getDayDateLabel = (dayKey, offset) => {
    // 1. Check if any activity in this day has scheduledDate
    const acts = activeWeek?.scheduleGrid?.[dayKey] || [];
    const actWithDate = acts.find((a) => a.scheduledDate);
    if (actWithDate?.scheduledDate) {
      return formatDate(actWithDate.scheduledDate);
    }
    // 2. Derive from activeWeek.startDate + day offset
    if (activeWeek?.startDate) {
      try {
        const clean = String(activeWeek.startDate).split('T')[0];
        const [y, m, d] = clean.split('-').map(Number);
        const dateObj = new Date(y, m - 1, d);
        if (!isNaN(dateObj.getTime())) {
          dateObj.setDate(dateObj.getDate() + offset);
          const dd = String(dateObj.getDate()).padStart(2, '0');
          const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
          return `${dd}/${mm}`;
        }
      } catch {
        // ignore fallback
      }
    }
    return '';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end select-none">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in-0 duration-200"
      />

      {/* Drawer Panel - Full Height, generous width for timetable */}
      <div
        className={cn(
          'relative w-full max-w-[1120px] xl:max-w-[1260px] 2xl:max-w-[1360px] h-full bg-card border-l border-border shadow-2xl flex flex-col',
          'animate-in slide-in-from-right duration-250 ease-out z-10 text-foreground',
        )}
        data-name="Executive Review Drawer"
      >
        {/* 1. TOP HEADER: Refined, coherent typography matching Sorak system */}
        <div className="px-6 py-2.5 border-b border-border bg-muted/15 shrink-0 flex items-center justify-between gap-4">
          {/* Left: Class Identity & Teacher */}
          <div className="flex items-center gap-3 min-w-0">
            <ClassVisual
              grade={previewData?.class?.ageGroup || 'MAM'}
              size={34}
              alt={previewData?.class?.name}
              className="border border-border/80 shrink-0 shadow-2xs"
            />

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[14.5px] font-semibold text-foreground tracking-tight">
                  {t('planning.classTitle', {
                    name: previewData?.class?.name || '...',
                    defaultValue: `Lớp ${previewData?.class?.name || '...'}`,
                  })}
                </span>
                <span className="text-[12px] text-muted-foreground">
                  (
                  {GRADE_LABELS[previewData?.class?.ageGroup] || previewData?.class?.ageGroup || ''}
                  )
                </span>
              </div>
              <div className="text-[11.5px] text-muted-foreground flex items-center gap-1.5 truncate">
                <span>
                  {previewData?.class?.teachers?.length > 0
                    ? t('planning.teachersInCharge', {
                        names: previewData.class.teachers.join(', '),
                        defaultValue: `GV phụ trách: ${previewData.class.teachers.join(', ')}`,
                      })
                    : t('planning.unassignedTeacher', 'Chưa phân công giáo viên')}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Theme Info & Close Button */}
          <div className="flex items-center gap-3.5 shrink-0">
            <div className="text-right hidden sm:block">
              <div className="text-[13.5px] font-semibold text-foreground truncate max-w-[340px]">
                {previewData?.theme?.name || '...'}
              </div>
              <div className="text-[11.5px] text-muted-foreground flex items-center justify-end gap-1.5">
                <span>
                  {formatDate(previewData?.theme?.startDate)} –{' '}
                  {formatDate(previewData?.theme?.endDate)}
                </span>
                {previewData?.plan?.submittedAt && (
                  <>
                    <span className="text-muted-foreground/40">•</span>
                    <span>
                      {t('planning.submittedDateColon', 'Ngày nộp:')}{' '}
                      <strong className="font-medium text-foreground">
                        {formatDate(previewData.plan.submittedAt)}
                      </strong>
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Standard Drawer Close Button (Matching all other drawers) */}
            <button
              type="button"
              onClick={onClose}
              className="size-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted rounded-none transition-colors cursor-pointer"
              title={t('planning.closeEsc', 'Đóng (Esc)')}
            >
              <HugeiconsIcon icon={Cancel01Icon} size={16} />
            </button>
          </div>
        </div>

        {/* 2. STREAMLINED TOOLBAR: Week Selector + Domain Stats + Mode Switcher */}
        <div className="px-6 py-2 border-b border-border bg-card shrink-0 flex items-center justify-between gap-3">
          {/* Left: Week Selector Pills & Goals Tab (Cố định 1 hàng, không bị rớt dòng) */}
          <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto">
            {previewData?.timetableByWeek?.map((w, idx) => {
              const isSelected = selectedWeekIndex === idx && activeTab === 'timetable';
              const isVisited = visitedWeeks.has(idx);
              const showReviewCheck =
                isBGH && previewData?.plan?.status === 'PENDING_APPROVAL' && isVisited;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    setSelectedWeekIndex(idx);
                    setActiveTab('timetable');
                  }}
                  className={cn(
                    'h-7 px-2.5 text-[11.5px] font-medium border flex items-center gap-1.5 cursor-pointer transition-all select-none',
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground font-semibold shadow-xs'
                      : 'border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground',
                  )}
                  title={`${t('planning.weekIndex', { number: w.weekNumber, defaultValue: `Tuần ${w.weekNumber}` })}: ${getCleanWeekName(w.name, w.weekNumber, t)}`}
                >
                  <span>
                    {t('planning.weekIndex', {
                      number: w.weekNumber,
                      defaultValue: `Tuần ${w.weekNumber}`,
                    })}
                  </span>
                  {showReviewCheck && (
                    <HugeiconsIcon
                      icon={CheckmarkCircle01Icon}
                      size={12}
                      className={isSelected ? 'text-primary-foreground' : 'text-emerald-600'}
                    />
                  )}
                </button>
              );
            })}

            {/* 5 Domains Goals Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('goals')}
              className={cn(
                'h-7 px-2.5 text-[11.5px] font-medium border flex items-center gap-1.5 cursor-pointer transition-all select-none ml-1',
                activeTab === 'goals'
                  ? 'border-primary bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground',
              )}
              title={t(
                'planning.viewGoalsMatrixTooltip',
                'Xem chi tiết ma trận mục tiêu 5 lĩnh vực',
              )}
            >
              <HugeiconsIcon icon={Target01Icon} size={12} />
              <span>{t('planning.goalsTab', 'Mục tiêu')}</span>
              <span
                className={cn(
                  'px-1.5 py-0.2 text-[10px] font-mono font-semibold border select-none',
                  activeTab === 'goals'
                    ? 'bg-white/20 text-white border-white/30'
                    : 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-800',
                )}
              >
                {previewData?.totalGoals || 0}
              </span>
              {isBGH && previewData?.plan?.status === 'PENDING_APPROVAL' && hasVisitedGoals && (
                <HugeiconsIcon
                  icon={CheckmarkCircle01Icon}
                  size={12}
                  className={activeTab === 'goals' ? 'text-primary-foreground' : 'text-emerald-600'}
                />
              )}
            </button>
          </div>

          {/* Right: Week Subtheme Name & Dates (Gọn gàng trên 1 dòng, không bị xuống dòng hay lặp thông tin) */}
          {activeTab === 'timetable' && activeWeek && (
            <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground min-w-0 truncate justify-end">
              <span className="text-[11.5px] font-medium text-muted-foreground shrink-0">
                {t('planning.subthemeColon', 'Chủ đề nhánh:')}
              </span>
              <span
                className="font-semibold text-foreground text-[12.5px] truncate"
                title={getCleanWeekName(activeWeek.name, activeWeek.weekNumber, t)}
              >
                {getCleanWeekName(activeWeek.name, activeWeek.weekNumber, t)}
              </span>
              <span className="text-[11.5px] font-mono text-muted-foreground shrink-0">
                ({formatDate(activeWeek.startDate)} – {formatDate(activeWeek.endDate)})
              </span>
            </div>
          )}
        </div>

        {/* 3. MAIN CONTENT CONTAINER */}
        <div
          className={cn(
            'flex-1 overflow-y-auto px-6 py-3.5 flex flex-col min-h-0',
            activeTab === 'goals' && 'space-y-4 pb-8',
          )}
        >
          {isBGH && previewData?.plan?.teacherNote && (
            <div className="p-2.5 px-3 bg-slate-50 border border-slate-200 text-slate-800 text-xs flex items-start gap-2.5 shadow-2xs mb-3 shrink-0">
              <HugeiconsIcon
                icon={InformationCircleIcon}
                size={15}
                className="text-slate-600 shrink-0 mt-0.5"
              />
              <div className="leading-relaxed">
                <strong className="text-slate-800 font-semibold">
                  {t('planning.teacherSubmitNote', 'Ghi chú nộp kế hoạch của giáo viên:')}{' '}
                </strong>
                <span className="text-slate-700">{previewData.plan.teacherNote}</span>
              </div>
            </div>
          )}

          {previewData?.plan?.rejectionReason && (
            <div className="p-2.5 px-3 bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5 shadow-2xs mb-3 shrink-0">
              <HugeiconsIcon
                icon={AlertCircleIcon}
                size={15}
                className="text-rose-600 shrink-0 mt-0.5"
              />
              <div className="leading-relaxed">
                <strong className="text-rose-800 font-semibold">
                  {t('planning.previousRejectReason', 'Lý do yêu cầu sửa trước đây:')}{' '}
                </strong>
                <span className="text-rose-700">{previewData.plan.rejectionReason}</span>
              </div>
            </div>
          )}
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground flex-1">
              <HugeiconsIcon icon={ReloadIcon} size={28} className="animate-spin text-primary" />
              <p className="text-[13px]">
                {t('planning.loadingFullPlan', 'Đang tải toàn cảnh kế hoạch giáo dục...')}
              </p>
            </div>
          ) : activeTab === 'timetable' ? (
            /* TAB 1: WEEK-BY-WEEK TIMETABLE VIEW */
            <div className="flex-1 min-h-0 flex flex-col">
              {!previewData?.timetableByWeek || previewData.timetableByWeek.length === 0 ? (
                <div className="flex-1 flex items-center justify-center py-12 border border-dashed border-border p-8 text-center text-muted-foreground text-[13px]">
                  {t(
                    'planning.noSubthemesYet',
                    'Chủ đề này chưa được giáo viên phân chia nhánh và lên lịch hoạt động.',
                  )}
                </div>
              ) : activeWeek ? (
                /* TIMETABLE VIEW: BỐ CỤC, TEXT SIZE, FONT WEIGHT CHUẨN TRANG NHẬT KÝ NGÀY (TEACHER TIMETABLE GRID) */
                <div className="flex-1 min-h-0 flex flex-col border border-border bg-card rounded-none select-none">
                  {/* Header Row: Ngày trong tuần */}
                  <div className="shrink-0 flex items-stretch border-b border-border bg-card text-foreground">
                    {/* Col 0: Header ô khung giờ để trống */}
                    <div className="w-[120px] sm:w-[136px] shrink-0 border-r border-border font-semibold text-center select-none bg-muted/15 py-2 px-2" />
                    {/* 5 Day Columns Header: T2, T3... ngày ở dưới không ngoặc đơn */}
                    {WEEK_DAYS.map(({ key, short, offset }) => {
                      const dateStr = getDayDateLabel(key, offset);
                      return (
                        <div
                          key={key}
                          className="flex-1 min-w-0 border-r last:border-r-0 border-border text-center py-2 px-2 flex flex-col items-center justify-center gap-0.5"
                        >
                          <span className="text-[13px] font-semibold tracking-tight text-foreground">
                            {short}
                          </span>
                          {dateStr && (
                            <span className="text-[11.5px] font-mono leading-tight text-muted-foreground font-normal">
                              {dateStr}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Body: 7 Hàng Khung giờ thoáng, dễ đọc */}
                  <div className="flex-1 min-h-0 flex flex-col divide-y divide-border">
                    {visibleSlots.map((slot) => (
                      <div
                        key={slot.key}
                        className="flex-1 min-h-[74px] flex items-stretch transition-colors"
                      >
                        {/* Slot Name & Time: Cột khung giờ căn giữa, đa dòng theo lines */}
                        <div className="w-[120px] sm:w-[136px] shrink-0 px-2 py-2 border-r border-border font-semibold text-center align-middle bg-muted/10 text-[13px] leading-snug flex flex-col items-center justify-center gap-1">
                          <div className="flex flex-col items-center justify-center">
                            {slot.lines.map((line, idx) => (
                              <span
                                key={idx}
                                className="font-semibold text-foreground text-[13px] leading-snug whitespace-nowrap text-center"
                              >
                                {line}
                              </span>
                            ))}
                          </div>
                          {slot.time && (
                            <span className="text-[11.5px] text-muted-foreground font-mono font-normal tracking-tight text-center">
                              {slot.time}
                            </span>
                          )}
                        </div>

                        {/* 5 Day Cells: Thoáng, chữ 13px rõ nét */}
                        {WEEK_DAYS.map(({ key: dayKey, full, offset }) => {
                          const dateStr = getDayDateLabel(dayKey, offset);
                          const allDayActs = activeWeek.scheduleGrid?.[dayKey] || [];
                          const slotActs = allDayActs.filter((a) => a.routineSlot === slot.key);
                          const showBadges = isBGH || !isTeacherView;

                          return (
                            <div
                              key={dayKey}
                              className="flex-1 min-w-0 p-1.5 border-r last:border-r-0 border-border flex flex-col justify-stretch"
                            >
                              {slotActs.length === 0 ? (
                                <div className="h-full min-h-[44px] flex items-center justify-center text-muted-foreground/30 text-[13px] select-none">
                                  —
                                </div>
                              ) : slotActs.length === 1 ? (
                                (() => {
                                  const act = slotActs[0];
                                  const domainKey = act.domain
                                    ? String(act.domain).toUpperCase()
                                    : null;
                                  const domainStyle = domainKey ? DOMAIN_STYLES[domainKey] : null;
                                  const goalBadge = act.goalCode
                                    ? formatGoalCode(act.goalCode)
                                    : null;
                                  const hasBadges = showBadges && (domainStyle || goalBadge);

                                  return (
                                    <div
                                      key={act.id}
                                      onClick={() =>
                                        setSelectedActivityForModal({
                                          ...act,
                                          slotLabel: slot.label,
                                          slotTime: slot.time,
                                          dayLabel: full,
                                          formattedDate: dateStr,
                                        })
                                      }
                                      className={cn(
                                        'h-full w-full min-w-0 overflow-hidden flex flex-col items-center text-center cursor-pointer rounded-none transition-all group border border-border/70 bg-card hover:border-foreground/40 hover:shadow-2xs relative select-text px-2.5 py-2 gap-1.5',
                                        hasBadges ? 'justify-between' : 'justify-center',
                                      )}
                                      title={act.title}
                                    >
                                      {/* Micro-Badges ở 2 góc đỉnh ô cho hoạt động có Lĩnh vực / Mục tiêu */}
                                      {hasBadges && (
                                        <div className="flex items-center justify-between gap-1.5 w-full shrink-0 select-none">
                                          {domainStyle ? (
                                            <span
                                              className={cn(
                                                'px-1.5 py-0.5 text-[10.5px] font-semibold border truncate max-w-[60%] leading-none',
                                                domainStyle.bg,
                                                domainStyle.text,
                                                domainStyle.border,
                                              )}
                                              title={t('planning.domainTooltip', {
                                                name: domainStyle.label,
                                                defaultValue: `Lĩnh vực: ${domainStyle.label}`,
                                              })}
                                            >
                                              {domainStyle.shortLabel || domainStyle.label}
                                            </span>
                                          ) : (
                                            <span />
                                          )}
                                          {goalBadge ? (
                                            <span
                                              className="px-1.5 py-0.5 text-[10.5px] font-mono font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shrink-0 leading-none"
                                              title={t('planning.goalTooltip', {
                                                code: goalBadge,
                                                defaultValue: `Mục tiêu: ${goalBadge}`,
                                              })}
                                            >
                                              {goalBadge}
                                            </span>
                                          ) : null}
                                        </div>
                                      )}

                                      <div className="flex-1 flex flex-col items-center justify-center text-center w-full min-w-0">
                                        <span className="font-normal text-foreground text-[13px] leading-snug text-center line-clamp-2 break-words w-full">
                                          {act.title}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })()
                              ) : (
                                <div className="flex flex-col gap-1 h-full w-full justify-between">
                                  {slotActs.map((act) => {
                                    const domainKey = act.domain
                                      ? String(act.domain).toUpperCase()
                                      : null;
                                    const domainStyle = domainKey ? DOMAIN_STYLES[domainKey] : null;
                                    const goalBadge = act.goalCode
                                      ? formatGoalCode(act.goalCode)
                                      : null;
                                    const hasBadges = showBadges && (domainStyle || goalBadge);

                                    return (
                                      <div
                                        key={act.id}
                                        onClick={() =>
                                          setSelectedActivityForModal({
                                            ...act,
                                            slotLabel: slot.label,
                                            slotTime: slot.time,
                                            dayLabel: full,
                                            formattedDate: dateStr,
                                          })
                                        }
                                        className={cn(
                                          'w-full min-w-0 overflow-hidden flex flex-col items-center text-center cursor-pointer rounded-none transition-all group border border-border/80 bg-card hover:border-foreground/40 hover:shadow-2xs min-h-[40px] relative select-text p-1',
                                          hasBadges ? 'justify-between' : 'justify-center',
                                        )}
                                        title={act.title}
                                      >
                                        {hasBadges && (
                                          <div className="flex items-center justify-between gap-1 w-full shrink-0 mb-1 select-none">
                                            {domainStyle ? (
                                              <span
                                                className={cn(
                                                  'px-1 py-0.2 text-[9px] font-semibold border truncate max-w-[58%]',
                                                  domainStyle.bg,
                                                  domainStyle.text,
                                                  domainStyle.border,
                                                )}
                                                title={t('planning.domainTooltip', {
                                                  name: domainStyle.label,
                                                  defaultValue: `Lĩnh vực: ${domainStyle.label}`,
                                                })}
                                              >
                                                {domainStyle.shortLabel || domainStyle.label}
                                              </span>
                                            ) : (
                                              <span />
                                            )}
                                            {goalBadge ? (
                                              <span
                                                className="px-1 py-0.2 text-[9px] font-mono font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shrink-0"
                                                title={t('planning.goalTooltip', {
                                                  code: goalBadge,
                                                  defaultValue: `Mục tiêu: ${goalBadge}`,
                                                })}
                                              >
                                                {goalBadge}
                                              </span>
                                            ) : null}
                                          </div>
                                        )}

                                        <div className="flex-1 flex flex-col items-center justify-center text-center w-full min-w-0 px-0.5">
                                          <span className="font-normal text-foreground text-[12.5px] leading-snug text-center line-clamp-2 break-words w-full">
                                            {act.title}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            /* TAB 2: 5 EDUCATIONAL DOMAINS BREAKDOWN */
            <div className="space-y-4">
              <div className="p-3 bg-muted/20 border border-border text-[12px] text-muted-foreground flex items-center justify-between">
                <span>
                  {t(
                    'planning.totalGoalsAllocated',
                    'Tổng số mục tiêu giáo dục được phân bổ cho chủ đề này:',
                  )}{' '}
                  <strong>
                    {t('planning.goalsCount', {
                      count: previewData?.totalGoals || 0,
                      defaultValue: `${previewData?.totalGoals || 0} mục tiêu`,
                    })}
                  </strong>
                </span>
                <span className="text-[11.5px]">
                  {t(
                    'planning.standardCoverage5Domains',
                    'Tiêu chuẩn: Phủ đều 5/5 lĩnh vực phát triển GD Mầm non',
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {previewData?.domainsSummary?.map((d) => {
                  const style = DOMAIN_STYLES[d.domainKey] || {
                    bg: 'bg-muted',
                    text: 'text-foreground',
                    border: 'border-border',
                  };

                  return (
                    <div
                      key={d.domainKey}
                      className="border border-border bg-card p-3.5 space-y-2.5 shadow-2xs"
                    >
                      <div className="flex items-center justify-between border-b border-border/60 pb-2">
                        <span
                          className={cn(
                            'px-2 py-0.5 text-xs font-semibold border',
                            style.bg,
                            style.text,
                            style.border,
                          )}
                        >
                          {d.domainLabel}
                        </span>
                        <span className="text-[11.5px] font-medium text-muted-foreground">
                          {t('planning.goalsCount', {
                            count: d.count,
                            defaultValue: `${d.count} mục tiêu`,
                          })}
                        </span>
                      </div>

                      {d.goals.length === 0 ? (
                        <div className="py-4 text-center text-muted-foreground/50 text-xs italic">
                          {t(
                            'planning.noGoalsAllocatedDomain',
                            'Chưa phân bổ mục tiêu cho lĩnh vực này',
                          )}
                        </div>
                      ) : (
                        <ul className="space-y-1.5 text-xs">
                          {d.goals.map((g) => (
                            <li
                              key={g.id}
                              className="p-2 bg-muted/20 border border-border/60 flex items-start gap-2"
                            >
                              <span className="px-1.5 py-0.2 bg-primary/10 text-primary font-mono text-[10.5px] font-semibold shrink-0">
                                {formatGoalCode(g.goalCode)}
                              </span>
                              <span className="text-foreground leading-relaxed text-[11.5px]">
                                {g.description}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 4. SLIM ACTION BAR FOOTER: Operational Controls & Review Actions */}
        <div className="px-6 py-2.5 border-t border-border bg-card shrink-0 flex items-center justify-between gap-4 shadow-2xs">
          {/* Left: Print & Plan Status */}
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
              className="h-8 px-3 text-[12px] rounded-none border-border hover:bg-muted text-muted-foreground hover:text-foreground flex items-center gap-1.5 cursor-pointer"
              title={t('planning.printSheetTooltip', 'In hoặc xuất PDF phiếu thẩm định kế hoạch')}
            >
              <HugeiconsIcon icon={PrinterIcon} size={13.5} />
              <span>{t('planning.printSheet', 'In phiếu')}</span>
            </Button>

            {previewData?.plan?.status !== 'APPROVED' && (
              <>
                <div className="h-4 w-px bg-border hidden md:block" />

                {/* Plan Status (Hidden when approved since the right side already displays it) */}
                <div className="hidden md:flex items-center gap-1.5 text-[11.5px]">
                  <span className="text-muted-foreground">
                    {t('planning.statusColon', 'Trạng thái:')}
                  </span>
                  {previewData?.plan?.status === 'PENDING_APPROVAL' ? (
                    <span className="inline-flex items-center gap-1.5 text-blue-700 font-medium">
                      <span className="size-2 rounded-full bg-blue-500" />
                      {t('common.pending', 'Chờ duyệt')}
                    </span>
                  ) : previewData?.plan?.status === 'REJECTED' ? (
                    <span className="inline-flex items-center gap-1.5 text-rose-700 font-medium">
                      <span className="size-2 rounded-full bg-rose-500" />
                      {t('planning.requestRevisionBtn', 'Yêu cầu sửa')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground font-medium">
                      <span className="size-2 rounded-full bg-slate-400" />
                      {t('planning.statusDraft', 'Bản nháp')}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Right: Actions based on role */}
          <div className="flex items-center gap-2">
            {isBGH ? (
              (() => {
                const isPendingApproval = previewData?.plan?.status === 'PENDING_APPROVAL';
                const isApproved = previewData?.plan?.status === 'APPROVED';
                const canReview = isPendingApproval && hasCompletedReviewSteps;
                const totalSteps = totalWeeks + 1;
                const completedSteps = visitedWeeksCount + (hasVisitedGoals ? 1 : 0);

                if (isPendingApproval && !hasCompletedReviewSteps && totalWeeks > 0) {
                  return (
                    <>
                      <span className="hidden sm:inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground px-2 h-8 select-none">
                        {t('planning.reviewStepProgress', {
                          completed: completedSteps,
                          total: totalSteps,
                          defaultValue: `Đã xem ${completedSteps}/${totalSteps} phần`,
                        })}
                      </span>
                      <Button
                        type="button"
                        onClick={handleNextReviewStep}
                        disabled={isLoading}
                        className="h-8 px-4 text-[12px] rounded-none font-medium bg-[#1447e6] hover:bg-[#1447e6]/90 text-white flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                      >
                        <span>{t('common.next', 'Tiếp theo')}</span>
                        <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
                      </Button>
                    </>
                  );
                }

                return (
                  <>
                    {!isApproved && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setRejectReasonInput('');
                          setIsRejectModalOpen(true);
                        }}
                        disabled={!canReview || isSubmitting || isLoading}
                        className={cn(
                          'h-8 px-3 text-[12px] rounded-none font-medium flex items-center gap-1.5 transition-colors',
                          canReview && !isSubmitting && !isLoading
                            ? 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100 cursor-pointer'
                            : 'bg-muted/40 text-muted-foreground border-border opacity-50 cursor-not-allowed',
                        )}
                        title={
                          canReview
                            ? t(
                                'planning.requestRevisionTooltip',
                                'Yêu cầu giáo viên sửa đổi hoặc bổ sung kế hoạch',
                              )
                            : t(
                                'planning.onlyPendingCanReview',
                                'Chỉ khả dụng khi kế hoạch ở trạng thái Chờ duyệt',
                              )
                        }
                      >
                        <span>{t('planning.requestRevisionBtn', 'Yêu cầu sửa')}</span>
                      </Button>
                    )}

                    {isApproved ? (
                      <span className="h-8 px-3 text-[12px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center select-none">
                        <span>{t('common.approved', 'Đã phê duyệt')}</span>
                      </span>
                    ) : (
                      <Button
                        type="button"
                        onClick={handleApprove}
                        disabled={!canReview || isSubmitting || isLoading}
                        className={cn(
                          'h-8 px-3.5 text-[12px] rounded-none font-medium flex items-center shadow-xs transition-colors',
                          canReview && !isSubmitting && !isLoading
                            ? 'bg-[#1447e6] hover:bg-[#1447e6]/90 text-white cursor-pointer'
                            : 'bg-muted text-muted-foreground border border-border opacity-50 cursor-not-allowed shadow-none',
                        )}
                        title={
                          canReview
                            ? t('planning.approvePlanTooltip', 'Phê duyệt kế hoạch giáo dục')
                            : t(
                                'planning.onlyPendingCanReview',
                                'Chỉ khả dụng khi kế hoạch ở trạng thái Chờ duyệt',
                              )
                        }
                      >
                        <span>
                          {isSubmitting
                            ? t('planning.approvingBtn', 'Đang duyệt...')
                            : t('planning.approvePlanBtn', 'Phê duyệt kế hoạch')}
                        </span>
                      </Button>
                    )}
                  </>
                );
              })()
            ) : (
              /* Teacher View Actions */
              <>
                {previewData?.plan?.status === 'APPROVED' ? (
                  <span className="h-8 px-3 text-[12px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center select-none">
                    <span>{t('planning.planApprovedBadge', 'Kế hoạch đã phê duyệt')}</span>
                  </span>
                ) : previewData?.plan?.status === 'PENDING_APPROVAL' ? (
                  <span className="h-8 px-3 text-[12px] font-medium bg-blue-50 text-blue-800 border border-blue-200 flex items-center gap-1.5 select-none">
                    <HugeiconsIcon icon={Clock01Icon} size={13.5} className="text-blue-700" />
                    <span>{t('planning.pendingApprovalBadge', 'Đang chờ duyệt')}</span>
                  </span>
                ) : (
                  <Button
                    type="button"
                    onClick={handleTeacherSubmit}
                    disabled={isSubmitting || isLoading}
                    className="h-8 px-4 text-[12px] rounded-none bg-primary hover:bg-primary/90 text-primary-foreground font-medium flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                  >
                    <HugeiconsIcon icon={SendIcon} size={13.5} />
                    <span>
                      {isSubmitting
                        ? t('planning.submittingBtn', 'Đang nộp...')
                        : previewData?.plan?.status === 'REJECTED'
                          ? t('planning.resubmitToBghBtn', 'Nộp lại cho BGH duyệt')
                          : t('planning.submitToBghBtn', 'Nộp cho BGH duyệt')}
                    </span>
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* REJECT / REVISION REQUEST MODAL (Opens only when BGH clicks 'Yêu cầu sửa') */}
        {isRejectModalOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in-0 duration-150">
            <div className="w-full max-w-md bg-card border border-border shadow-2xl p-5 space-y-4 animate-in zoom-in-95 duration-150 text-foreground">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-semibold text-[15px] text-foreground">
                  {t('planning.requestRevisionModalTitle', 'Yêu cầu giáo viên sửa đổi kế hoạch')}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(false)}
                  className="size-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted rounded-none transition-colors cursor-pointer"
                  title={t('planning.closeEsc', 'Đóng (Esc)')}
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={15} />
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="modal-review-note" className="text-xs font-medium text-foreground">
                  {t('planning.revisionReasonLabel', 'Lý do yêu cầu sửa đổi')}{' '}
                  <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="modal-review-note"
                  rows={3}
                  value={rejectReasonInput}
                  onChange={(e) => setRejectReasonInput(e.target.value)}
                  placeholder={t(
                    'planning.revisionReasonPlaceholder',
                    'Nhập nhận xét cụ thể về mục tiêu, hoạt động hoặc khung giờ cần giáo viên sửa đổi...',
                  )}
                  className="w-full text-xs sm:text-[13px] p-2.5 px-3 border border-border bg-background placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary rounded-none leading-relaxed resize-none"
                  autoFocus
                />
                <p className="text-[11px] text-muted-foreground">
                  {t('planning.revisionReasonHint', {
                    name: previewData?.class?.name,
                    defaultValue: `Nhận xét này sẽ được gửi trực tiếp đến giáo viên phụ trách lớp ${previewData?.class?.name}.`,
                  })}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsRejectModalOpen(false)}
                  className="h-8 px-4 text-[13px] rounded-none border-border hover:bg-muted cursor-pointer"
                >
                  {t('common.cancel', 'Hủy')}
                </Button>
                <Button
                  type="button"
                  onClick={handleReject}
                  disabled={isSubmitting || !rejectReasonInput.trim()}
                  className="h-8 px-4 text-[13px] rounded-none bg-rose-600 hover:bg-rose-700 text-white font-medium cursor-pointer"
                >
                  {isSubmitting
                    ? t('planning.submittingBtn', 'Đang gửi...')
                    : t('planning.sendRevisionRequestBtn', 'Gửi yêu cầu sửa')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ACTIVITY DETAIL POPUP (Clean, professional, matching Sorak standard) */}
        {selectedActivityForModal && (
          <div
            className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in-0 duration-150"
            onClick={() => setSelectedActivityForModal(null)}
          >
            <div
              className="w-full max-w-lg bg-card border border-border shadow-2xl rounded-none flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150 text-foreground overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-3.5 border-b border-border flex items-center justify-between gap-4">
                <h3 className="text-[15px] font-semibold text-foreground leading-snug break-words">
                  {selectedActivityForModal.title}
                </h3>

                <button
                  type="button"
                  onClick={() => setSelectedActivityForModal(null)}
                  className="size-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted rounded-none transition-colors cursor-pointer shrink-0"
                  title={t('planning.closeEsc', 'Đóng (Esc)')}
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={16} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-[12.5px]">
                {/* 1. Thông tin thời gian, khung giờ & phân bổ mục tiêu */}
                <div className="space-y-2 pb-3.5 border-b border-border/60">
                  <div className="flex items-baseline gap-2">
                    <span className="text-muted-foreground min-w-[70px] shrink-0">
                      {t('planning.timeColon', 'Thời gian:')}
                    </span>
                    <span className="font-medium text-foreground">
                      {selectedActivityForModal.dayLabel}
                      {selectedActivityForModal.formattedDate
                        ? ` (${selectedActivityForModal.formattedDate})`
                        : selectedActivityForModal.scheduledDate
                          ? ` (${formatDate(selectedActivityForModal.scheduledDate)})`
                          : ''}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="text-muted-foreground min-w-[70px] shrink-0">
                      {t('planning.slotColon', 'Khung giờ:')}
                    </span>
                    <span className="text-foreground">
                      {selectedActivityForModal.slotLabel}{' '}
                      <span className="text-muted-foreground font-mono">
                        ({selectedActivityForModal.slotTime})
                      </span>
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="text-muted-foreground min-w-[70px] shrink-0">
                      {t('planning.domainColon', 'Lĩnh vực:')}
                    </span>
                    <span className="font-medium text-foreground">
                      {DOMAIN_STYLES[selectedActivityForModal.domain]?.label
                        ? t('planning.domainDev', {
                            name: DOMAIN_STYLES[
                              selectedActivityForModal.domain
                            ].label.toLowerCase(),
                            defaultValue: `Phát triển ${DOMAIN_STYLES[selectedActivityForModal.domain].label.toLowerCase()}`,
                          })
                        : selectedActivityForModal.domain ||
                          t('planning.generalDev', 'Phát triển chung')}
                    </span>
                  </div>

                  {(selectedActivityForModal.goalCode || selectedActivityForModal.goalTitle) && (
                    <div className="flex items-baseline gap-2">
                      <span className="text-muted-foreground min-w-[70px] shrink-0">
                        {t('planning.goalColon', 'Mục tiêu:')}
                      </span>
                      <div className="leading-relaxed flex items-baseline gap-2 flex-wrap">
                        {selectedActivityForModal.goalCode && (
                          <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-mono text-[11.5px] font-semibold shrink-0 select-none">
                            {formatGoalCode(selectedActivityForModal.goalCode)}
                          </span>
                        )}
                        <span className="text-muted-foreground">
                          {selectedActivityForModal.goalTitle ||
                            goalsMap.get(selectedActivityForModal.goalCode)?.description}
                        </span>
                      </div>
                    </div>
                  )}

                  {selectedActivityForModal.contentTitle && (
                    <div className="flex items-baseline gap-2">
                      <span className="text-muted-foreground min-w-[70px] shrink-0">
                        {t('planning.contentColon', 'Nội dung:')}
                      </span>
                      <span className="text-foreground">
                        {selectedActivityForModal.contentTitle}
                      </span>
                    </div>
                  )}
                </div>

                {/* 2. Chi tiết kế hoạch tổ chức giáo dục */}
                <div className="space-y-4 leading-relaxed">
                  {/* Mục tiêu hoạt động */}
                  <div className="space-y-1">
                    <h4 className="font-semibold text-foreground text-[13px]">
                      {t('planning.actGoalHeading', '1. Mục tiêu hoạt động')}
                    </h4>
                    <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                      {selectedActivityForModal.objective ||
                        t(
                          'planning.defaultActObjective',
                          'Trẻ hào hứng tham gia hoạt động, thực hiện đúng các thao tác, rèn luyện kỹ năng và hình thành thói quen tốt phù hợp lứa tuổi.',
                        )}
                    </p>
                  </div>

                  {/* Chuẩn bị */}
                  <div className="space-y-1">
                    <h4 className="font-semibold text-foreground text-[13px]">
                      {t('planning.actPrepHeading', '2. Chuẩn bị của giáo viên & trẻ')}
                    </h4>
                    <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                      {selectedActivityForModal.preparation ||
                        t(
                          'planning.defaultActPreparation',
                          'Không gian phòng học an toàn, thoáng mát; đồ dùng dạy học, học liệu và trang thiết bị phù hợp với chủ đề tuần.',
                        )}
                    </p>
                  </div>

                  {/* Tiến trình tổ chức hoạt động */}
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-foreground text-[13px]">
                      {t('planning.actProcedureHeading', '3. Tiến trình tổ chức hoạt động')}
                    </h4>
                    {selectedActivityForModal.procedure ? (
                      <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                        {selectedActivityForModal.procedure}
                      </p>
                    ) : (
                      <div className="text-muted-foreground leading-relaxed space-y-1">
                        <p>
                          • <strong>{t('planning.stepIntro', 'Ổn định - Tạo hứng thú:')}</strong>{' '}
                          {t(
                            'planning.stepIntroDesc',
                            'Cô đón trẻ, trò chuyện hoặc gợi mở về chủ đề bài học.',
                          )}
                        </p>
                        <p>
                          • <strong>{t('planning.stepConduct', 'Tiến hành hoạt động:')}</strong>{' '}
                          {t(
                            'planning.stepConductDesc',
                            'Hướng dẫn mẫu, tổ chức cho trẻ trải nghiệm, quan sát và hỗ trợ từng trẻ.',
                          )}
                        </p>
                        <p>
                          • <strong>{t('planning.stepConclusion', 'Kết thúc:')}</strong>{' '}
                          {t(
                            'planning.stepConclusionDesc',
                            'Nhận xét, động viên, tuyên dương trẻ tích cực và chuyển hoạt động nhẹ nhàng.',
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Tiêu chí đánh giá / Ghi chú */}
                  {(selectedActivityForModal.evaluationCriteria ||
                    selectedActivityForModal.notes) && (
                    <div className="space-y-1 pt-1">
                      <h4 className="font-semibold text-foreground text-[13px]">
                        {t('planning.actEvalHeading', '4. Tiêu chí đánh giá & Ghi chú')}
                      </h4>
                      <div className="text-muted-foreground leading-relaxed">
                        {selectedActivityForModal.evaluationCriteria && (
                          <p className="whitespace-pre-line">
                            {selectedActivityForModal.evaluationCriteria}
                          </p>
                        )}
                        {selectedActivityForModal.notes && (
                          <p className="mt-1">
                            <strong className="text-foreground">
                              {t('planning.notePrefix', 'Lưu ý: ')}
                            </strong>
                            {selectedActivityForModal.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-2.5 border-t border-border bg-muted/10 flex items-center justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedActivityForModal(null)}
                  className="h-8 px-4 text-[12px] rounded-none border-border hover:bg-muted text-foreground cursor-pointer"
                >
                  {t('common.close', 'Đóng')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ThemePlanReviewDrawer;
