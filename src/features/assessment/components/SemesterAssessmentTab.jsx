import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Search01Icon,
  FloppyDiskIcon,
  Cancel01Icon,
  FilterHorizontalIcon,
  CheckmarkSquare02Icon,
  Menu01Icon,
  Calendar03Icon,
  SentIcon,
  CheckmarkCircle01Icon,
} from '@hugeicons/core-free-icons';
import { Info } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from '@/shared/lib/utils';
import { useAuthStore, isBghRole } from '@/features/auth';
import { assessmentApi } from '../assessment.api';
import { SemesterAssessmentDrawer } from './SemesterAssessmentDrawer';
import { AssessmentCriteriaDialog } from './AssessmentCriteriaDialog';
import {
  resolveStudentHealthEvaluations,
  formatExamDateDescription,
  formatMeasurement,
  translateHealthStatus,
} from '../assessment.utils';

const DOMAIN_TOTALS = {
  physical: 25,
  cognitive: 20,
  language: 18,
  socioEmotional: 20,
  aesthetic: 16,
};

const DOMAIN_META = [
  { key: 'physical', labelVi: 'Thể chất', labelEn: 'Physical' },
  { key: 'cognitive', labelVi: 'Nhận thức', labelEn: 'Cognitive' },
  { key: 'language', labelVi: 'Ngôn ngữ', labelEn: 'Language' },
  { key: 'socioEmotional', labelVi: 'Tình cảm - KNXH', labelEn: 'Soc - Emot' },
  { key: 'aesthetic', labelVi: 'Thẩm mỹ', labelEn: 'Aesthetic' },
];

function getStudentEvaluationInsight(st, isVi = true) {
  const domains = st?.domains || {};
  const breakdown = st?.domainBreakdown || {};
  const domainEntries = DOMAIN_META.map((m) => {
    const rate = domains[m.key];
    const bd = breakdown[m.key];
    return {
      key: m.key,
      label: isVi ? m.labelVi : m.labelEn,
      rate: rate !== null && rate !== undefined ? Number(rate) : null,
      achieved: bd?.achieved ?? null,
      evaluated: bd?.evaluated ?? null,
      notAchieved: bd?.notAchieved ?? 0,
      outstanding: bd?.outstanding ?? 0,
      total: bd?.total ?? null,
    };
  }).filter((item) => item.rate !== null);

  if (st?.needsSupport) {
    const weakDomains = domainEntries.filter((d) => d.notAchieved > 0);
    const isFullSupport = Boolean(st?.needsFullSupport) || weakDomains.length >= 2;
    return {
      type: 'SUPPORT',
      label: isFullSupport
        ? isVi
          ? 'Hỗ trợ toàn phần'
          : 'Comprehensive support'
        : isVi
          ? 'Cần hỗ trợ'
          : 'Needs support',
      items: weakDomains,
    };
  }

  if (st?.isOutstanding) {
    const strongDomains = domainEntries.filter((d) => d.outstanding > 0);
    const isComprehensive = Boolean(st?.isComprehensiveOutstanding) || strongDomains.length >= 2;
    return {
      type: 'OUTSTANDING',
      label: isComprehensive
        ? isVi
          ? 'Vượt trội toàn diện'
          : 'Comprehensive outstanding'
        : isVi
          ? 'Vượt trội'
          : 'Outstanding',
      items: strongDomains,
    };
  }

  return { type: null, label: null, items: [] };
}

export function SemesterAssessmentTab({ targetClassId, currentClass }) {
  const { t, i18n } = useTranslation();
  const isVi = (i18n?.language || 'vi').startsWith('vi');
  const currentUser = useAuthStore((state) => state.user);
  const isBgh = isBghRole(currentUser?.role);

  const [selectedSemester, setSelectedSemester] = useState('SEMESTER_1');
  const [classInfo, setClassInfo] = useState(null);
  const [students, setStudents] = useState([]);
  const [initialStudents, setInitialStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [transferDiffStudent, setTransferDiffStudent] = useState(null);
  const [highlightDetailStudent, setHighlightDetailStudent] = useState(null);
  const [showCriteriaNote, setShowCriteriaNote] = useState(false);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const autoSaveTimerRef = useRef(null);
  const isInitialLoadRef = useRef(true);

  // Load semester assessment data from backend
  const loadData = async () => {
    const cacheKey = `sorak_semester_calc_${targetClassId}_${selectedSemester}`;

    if (students.length === 0) {
      setIsLoading(true);
    }

    try {
      const res = await assessmentApi.getSemesterAssessments(targetClassId, {
        semester: selectedSemester,
      });
      const list = res?.students || [];
      const info = res?.classInfo || null;
      setClassInfo(info);
      setStudents(list);
      setInitialStudents(JSON.parse(JSON.stringify(list)));
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      setLastSavedTime(timeStr);
      isInitialLoadRef.current = false;

      // Save to localStorage for instant load next time
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({
            classInfo: info,
            students: list,
            cachedAt: new Date().toISOString(),
          }),
        );
      } catch (err) {
        console.warn('LocalStorage save failed:', err);
      }
    } catch (err) {
      console.warn('Failed to load semester assessment data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [targetClassId, selectedSemester]);

  // Track dirty state: has anything changed from initial data?
  const isDirty = useMemo(() => {
    if (students.length === 0 || initialStudents.length === 0) return false;
    if (students.length !== initialStudents.length) return true;
    for (let i = 0; i < students.length; i++) {
      const cur = students[i];
      const init = initialStudents[i];
      if (!init || cur.id !== init.id) return true;
      if ((cur.teacherNotes || '') !== (init.teacherNotes || '')) {
        return true;
      }
    }
    return false;
  }, [students, initialStudents]);

  // Check if all students in class have completed evaluation comments
  const isAllEvaluated = useMemo(() => {
    if (!students || students.length === 0) return false;
    return students.every((s) => s.isEvaluated || Boolean(s.teacherNotes?.trim()));
  }, [students]);

  // Handle inline teacher comment change
  const handleNotesChange = (studentId, teacherNotes) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        return {
          ...s,
          teacherNotes,
          isEvaluated: Boolean(teacherNotes?.trim()),
        };
      }),
    );
  };

  // Handle clear teacher comment for a student (with undo toast)
  const handleClearNotes = (studentId) => {
    const student = students.find((s) => s.id === studentId);
    if (!student?.teacherNotes?.trim()) return;

    const previousNotes = student.teacherNotes;
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        return {
          ...s,
          teacherNotes: '',
          isEvaluated: false,
        };
      }),
    );

    toast.success(
      isVi ? `Đã xóa nhận xét của ${student.name}!` : `Cleared remarks for ${student.name}!`,
      {
        action: {
          label: isVi ? 'Hoàn tác' : 'Undo',
          onClick: () => {
            setStudents((prev) =>
              prev.map((s) => {
                if (s.id !== studentId) return s;
                return {
                  ...s,
                  teacherNotes: previousNotes,
                  isEvaluated: true,
                };
              }),
            );
          },
        },
      },
    );
  };

  // Save all modifications
  const handleSaveAll = async () => {
    if (!isDirty) return;
    setIsSavingAll(true);
    try {
      await assessmentApi.saveSemesterAssessments(targetClassId, {
        semester: selectedSemester,
        records: students.map((s) => ({
          studentId: s.id,
          teacherNotes: s.teacherNotes || '',
        })),
      });
      setInitialStudents(JSON.parse(JSON.stringify(students)));
      // Update local cache
      try {
        const cacheKey = `sorak_semester_calc_${targetClassId}_${selectedSemester}`;
        localStorage.setItem(
          cacheKey,
          JSON.stringify({
            classInfo,
            students,
            cachedAt: new Date().toISOString(),
          }),
        );
      } catch (err) {
        console.warn('LocalStorage save failed:', err);
      }
      const semLabel =
        selectedSemester === 'SEMESTER_2'
          ? t('assessment.semester2', 'Học kỳ 2')
          : t('assessment.semester1', 'Học kỳ 1');
      toast.success(
        isVi
          ? `Đã lưu thành công đánh giá cuối ${semLabel}!`
          : `Saved ${semLabel} assessment successfully!`,
      );
    } catch {
      toast.error(
        isVi
          ? 'Không thể lưu đánh giá học kỳ. Vui lòng thử lại.'
          : 'Could not save semester assessment. Please try again.',
      );
    } finally {
      setIsSavingAll(false);
    }
  };

  // Toggle publish semester assessment
  const handleTogglePublish = async () => {
    if (isBgh || !classInfo?.isStarted) return;
    const isCurrentlyPublished = Boolean(classInfo?.isPublished);
    const nextPublished = !isCurrentlyPublished;
    const semLabel =
      selectedSemester === 'SEMESTER_2'
        ? t('assessment.semester2', 'Học kỳ 2')
        : t('assessment.semester1', 'Học kỳ 1');
    setIsPublishing(true);
    try {
      const res = await assessmentApi.publishSemesterAssessments(targetClassId, {
        semester: selectedSemester,
        isPublished: nextPublished,
      });
      setClassInfo((prev) => ({ ...prev, isPublished: nextPublished }));
      setStudents((prev) => prev.map((s) => ({ ...s, isPublished: nextPublished })));
      toast.success(
        res?.message ||
          (nextPublished
            ? isVi
              ? `Đã công bố kết quả ${semLabel} cho cả lớp!`
              : `Published ${semLabel} results for the class!`
            : isVi
              ? `Đã gỡ công bố kết quả ${semLabel}.`
              : `Unpublished ${semLabel} results.`),
      );
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          (isVi
            ? 'Không thể thay đổi trạng thái công bố.'
            : 'Could not update publish status.'),
      );
    } finally {
      setIsPublishing(false);
    }
  };

  // Auto-save effect: automatically persists changes when teacher modifies comments
  useEffect(() => {
    if (isInitialLoadRef.current || !isDirty || isBgh || !classInfo?.isStarted) {
      return;
    }

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(async () => {
      setIsSavingAll(true);
      try {
        await assessmentApi.saveSemesterAssessments(targetClassId, {
          semester: selectedSemester,
          records: students.map((s) => ({
            studentId: s.id,
            teacherNotes: s.teacherNotes || '',
          })),
        });
        setInitialStudents(JSON.parse(JSON.stringify(students)));
        try {
          const cacheKey = `sorak_semester_calc_${targetClassId}_${selectedSemester}`;
          localStorage.setItem(
            cacheKey,
            JSON.stringify({
              classInfo,
              students,
              cachedAt: new Date().toISOString(),
            }),
          );
        } catch {}

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        setLastSavedTime(timeStr);
      } catch (err) {
        console.warn('Auto-save semester assessment failed:', err);
      } finally {
        setIsSavingAll(false);
      }
    }, 600);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [students, isDirty, targetClassId, selectedSemester, isBgh, classInfo?.isStarted]);

  // Filtering
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);

      let matchesStatus = true;
      if (statusFilter === 'EVALUATED') {
        matchesStatus = s.isEvaluated;
      } else if (statusFilter === 'NOT_EVALUATED') {
        matchesStatus = !s.isEvaluated;
      } else if (statusFilter === 'SUPPORT_NEEDED') {
        matchesStatus = Boolean(s.needsSupport);
      } else if (statusFilter === 'OUTSTANDING') {
        matchesStatus = Boolean(s.isOutstanding);
      }

      return matchesSearch && matchesStatus;
    });
  }, [students, searchQuery, statusFilter]);

  const semesterLabel = selectedSemester === 'SEMESTER_2' ? 'Học kỳ 2' : 'Học kỳ 1';

  // DB-derived date range label
  const semesterDateRange =
    classInfo?.semesterDates?.dateRangeLabel ||
    (selectedSemester === 'SEMESTER_1' ? '05/09/2026 – 15/01/2027' : '16/01/2027 – 31/05/2027');

  const academicYearLabel = classInfo?.academicYear || 'Năm học 2026–2027';

  const getHealthStatusLabel = (status) => translateHealthStatus(status, t);

  const getHealthBadgeClass = (status) => {
    const raw = String(status || '').trim();
    const clean = raw
      .replace(/\s*\(Đạt chuẩn WHO\)/gi, '')
      .replace(/\s*Đạt chuẩn WHO/gi, '')
      .trim();

    if (!clean || clean === 'Chưa đánh giá' || clean === '--') {
      return 'bg-muted/70 text-muted-foreground border border-border/60';
    }

    if (
      clean === 'Bình thường' ||
      clean === 'Tốt' ||
      clean.toLowerCase() === 'bình thường' ||
      clean.includes('Bình thường')
    ) {
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60';
    }

    if (
      clean.includes('độ 2') ||
      clean.includes('nặng') ||
      clean.includes('Béo phì') ||
      clean.includes('Thừa cân')
    ) {
      return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60';
    }

    return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60';
  };

  const filterOptions = [
    { key: 'ALL', label: t('assessment.filterAllStatus', 'Tất cả trạng thái') },
    { key: 'EVALUATED', label: t('assessment.filterEvaluated', 'Đã nhận xét') },
    { key: 'NOT_EVALUATED', label: t('assessment.filterNotEvaluated', 'Chưa nhận xét') },
    { key: 'SUPPORT_NEEDED', label: t('schoolOverview.supportNeeded', 'Trẻ cần hỗ trợ (UC 130)') },
    {
      key: 'OUTSTANDING',
      label: t('schoolOverview.outstandingStudents', 'Trẻ vượt trội (UC 131)'),
    },
  ];

  return (
    <div className="flex-1 flex flex-row min-h-0 overflow-hidden relative">
      <div className="flex-1 flex flex-col gap-5 select-none overflow-y-auto pr-0.5">
        {/* 1. Page Header (Strictly matching StudentsPage) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-[26px] font-semibold text-foreground tracking-tight flex items-center gap-2.5">
              <span>
                {selectedSemester === 'SEMESTER_2'
                  ? t('assessment.semesterDrawerTitle2', 'Đánh giá học kỳ 2')
                  : t('assessment.semesterDrawerTitle1', 'Đánh giá học kỳ 1')}
              </span>
              <span
                className={cn(
                  'text-[12px] font-medium px-2 py-0.5 border rounded-none shrink-0 select-none tracking-normal',
                  classInfo?.isPublished
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                    : 'bg-muted/60 text-muted-foreground border-border',
                )}
              >
                {classInfo?.isPublished
                  ? t('assessment.published', 'Đã công bố')
                  : t('assessment.draft', 'Bản nháp')}
              </span>
            </h1>
            <p className="text-[12px] text-muted-foreground font-normal">
              {t(
                'assessment.semesterDesc',
                'Đánh giá mức độ đạt chuẩn phát triển của trẻ theo 5 lĩnh vực giáo dục cuối học kỳ',
              )}
            </p>
          </div>

          {/* View Actions Toolbar (Strictly follows Sorak Design System) */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* Search Input */}
            <div className="relative w-[260px] h-8">
              <HugeiconsIcon
                icon={Search01Icon}
                size={15}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('students.searchPlaceholder', 'Tìm kiếm học sinh...')}
                className="w-full h-8 pl-8 pr-7 text-[13px] bg-background border border-border rounded-none shadow-none focus:outline-none focus:border-primary"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={12} />
                </button>
              )}
            </div>

            {/* Filter Dropdown Icon Button (Matching StudentFilterDropdown) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    'size-8 bg-background border border-border text-foreground hover:bg-muted/50 rounded-none flex items-center justify-center transition-colors cursor-pointer select-none',
                    statusFilter !== 'ALL' && 'border-primary text-primary bg-primary/5',
                  )}
                  title={t('common.filter', 'Bộ lọc trạng thái')}
                >
                  <HugeiconsIcon icon={FilterHorizontalIcon} size={16} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-48 p-1 rounded-none border border-border bg-card shadow-xl z-50 text-foreground"
              >
                <DropdownMenuLabel className="text-[12px] font-semibold text-muted-foreground px-2 py-1">
                  {t('assessment.evaluationStatus', 'Trạng thái đánh giá')}
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border/60" />
                {filterOptions.map((opt) => (
                  <DropdownMenuItem
                    key={opt.key}
                    onClick={() => setStatusFilter(opt.key)}
                    className={cn(
                      'flex items-center justify-between h-8 px-2 text-[13px] cursor-pointer rounded-none hover:bg-muted/60',
                      statusFilter === opt.key && 'font-medium text-primary',
                    )}
                  >
                    <span>{opt.label}</span>
                    {statusFilter === opt.key && (
                      <HugeiconsIcon
                        icon={CheckmarkSquare02Icon}
                        size={14}
                        className="text-primary"
                      />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Criteria Info Button */}
            <button
              type="button"
              onClick={() => setShowCriteriaNote(true)}
              className="size-8 bg-background border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-none flex items-center justify-center transition-colors cursor-pointer select-none"
              title={t(
                'schoolOverview.criteriaNoteTooltip',
                'Xem tiêu chí phân loại trẻ cần hỗ trợ và trẻ vượt trội',
              )}
              aria-label={t(
                'schoolOverview.criteriaNoteTooltip',
                'Xem tiêu chí phân loại trẻ cần hỗ trợ và trẻ vượt trội',
              )}
            >
              <Info size={15} />
            </button>

            {/* View Mode Icon Button (Table view, matching StudentsPage) */}
            <div className="flex items-center border border-border bg-card rounded-none overflow-hidden h-8">
              <button
                type="button"
                className="size-8 p-0 flex items-center justify-center bg-muted text-foreground cursor-default rounded-none"
                title={t('common.tableView', 'Dạng bảng')}
              >
                <HugeiconsIcon icon={Menu01Icon} size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* 2. Controls Toolbar Row: Semester Selector + Date Info + Quick Filters + Publish CTA */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-2 flex-wrap">
            {/* 1. Chọn học kỳ (Segmented Control) */}
            <div className="flex items-center border border-border bg-muted/40 p-0.5 rounded-none shrink-0 h-8">
              <button
                type="button"
                onClick={() => setSelectedSemester('SEMESTER_1')}
                className={cn(
                  'h-full px-3 text-[12.5px] font-medium transition-all rounded-none cursor-pointer',
                  selectedSemester === 'SEMESTER_1'
                    ? 'bg-background text-foreground shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t('assessment.semester1', 'Học kỳ 1')}
              </button>
              <button
                type="button"
                onClick={() => setSelectedSemester('SEMESTER_2')}
                className={cn(
                  'h-full px-3 text-[12.5px] font-medium transition-all rounded-none cursor-pointer',
                  selectedSemester === 'SEMESTER_2'
                    ? 'bg-background text-foreground shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t('assessment.semester2', 'Học kỳ 2')}
              </button>
            </div>

            {/* 2. Thời gian học kỳ & mốc tính đến ngày */}
            <div className="flex items-center gap-2 px-2.5 h-8 border border-border bg-muted/20 text-[12px] text-muted-foreground shrink-0 rounded-none">
              <HugeiconsIcon
                icon={Calendar03Icon}
                size={13.5}
                className="text-muted-foreground shrink-0"
              />
              <span className="font-mono text-foreground/80">{semesterDateRange}</span>
              <span className="text-border">|</span>
              {isLoading && !classInfo ? (
                <span>{t('common.loading', 'Đang tải...')}</span>
              ) : classInfo?.isStarted ? (
                <span>
                  {isVi ? 'Tính đến: ' : 'As of: '}
                  <span className="font-mono font-medium text-foreground">
                    {classInfo?.calculatedUntilVN || '14/10/2026'}
                  </span>
                </span>
              ) : (
                <span>{t('assessment.statusNotStarted', 'Chưa bắt đầu')}</span>
              )}
            </div>
          </div>

          {/* 4. Action: Save Status Indicator & Publish CTA */}
          {isBgh ? (
            <div className="h-8 px-3 text-[12px] font-medium bg-muted/30 border border-border/80 flex items-center text-muted-foreground shrink-0 select-none">
              <span>{t('assessment.bghViewOnly', 'Chế độ chỉ xem')}</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 shrink-0 select-none">
              {lastSavedTime && (
                <span className="text-[11.5px] text-muted-foreground/70 shrink-0 font-sans tracking-tight">
                  {t('assessment.savedAt', 'Đã lưu lúc')}{' '}
                  <span className="font-mono text-muted-foreground font-medium">
                    {lastSavedTime}
                  </span>
                </span>
              )}

              {/* Single Clean Publish Button - Fixed width so it never shifts */}
              {classInfo?.isPublished ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsConfirmModalOpen(true)}
                  disabled={isPublishing}
                  className="h-8 w-[116px] px-2.5 text-[12.5px] font-medium justify-center text-center rounded-none border-border bg-card text-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive cursor-pointer shadow-none shrink-0 disabled:opacity-50 disabled:cursor-not-allowed transition-colors select-none flex items-center gap-1.5"
                  title={
                    isVi
                      ? 'Kết quả học kỳ đã được công bố cho phụ huynh. Bấm để gỡ công bố'
                      : 'Semester results are published to parents. Click to unpublish'
                  }
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={13.5} className="shrink-0" />
                  <span>
                    {isPublishing
                      ? isVi
                        ? 'Đang xử lý...'
                        : 'Processing...'
                      : t('assessment.unpublish', 'Gỡ công bố')}
                  </span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsConfirmModalOpen(true)}
                  disabled={isPublishing || !classInfo?.isStarted}
                  className={cn(
                    'h-8 w-[116px] px-2.5 text-[12.5px] justify-center text-center rounded-none cursor-pointer shadow-none shrink-0 transition-colors select-none flex items-center gap-1.5 border border-border bg-card hover:bg-muted text-foreground disabled:opacity-40 disabled:cursor-not-allowed',
                    isAllEvaluated ? 'font-semibold' : 'font-medium',
                  )}
                  title={
                    !classInfo?.isStarted
                      ? isVi
                        ? 'Học kỳ chưa bắt đầu'
                        : 'Semester has not started'
                      : isAllEvaluated
                        ? isVi
                          ? 'Tất cả học sinh đã có nhận xét. Bấm để công bố kết quả cho phụ huynh'
                          : 'All students have remarks. Click to publish results to parents'
                        : isVi
                          ? 'Công bố kết quả học kỳ này cho phụ huynh'
                          : 'Publish this semester results to parents'
                  }
                >
                  <HugeiconsIcon icon={SentIcon} size={13.5} className="shrink-0" />
                  <span>
                    {isPublishing
                      ? isVi
                        ? 'Đang xử lý...'
                        : 'Processing...'
                      : t('assessment.publishBtn', 'Công bố')}
                  </span>
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Thông báo học kỳ chưa bắt đầu (chỉ hiện sau khi load xong) */}
        {!isLoading && classInfo && !classInfo.isStarted && (
          <div className="px-3.5 py-2.5 border border-border bg-muted/20 text-muted-foreground text-[12.5px] rounded-none">
            <span className="font-semibold text-foreground">
              {selectedSemester === 'SEMESTER_2'
                ? isVi
                  ? 'Học kỳ 2 chưa bắt đầu'
                  : 'Semester 2 has not started'
                : isVi
                  ? 'Học kỳ 1 chưa bắt đầu'
                  : 'Semester 1 has not started'}
            </span>{' '}
            {isVi
              ? `(Thời gian năm học: ${semesterDateRange}). Dữ liệu chuyên cần và đánh giá 5 lĩnh vực phát triển sẽ được tính toán khi học kỳ chính thức diễn ra.`
              : `(School year period: ${semesterDateRange}). Attendance and 5-domain developmental assessment data will be calculated once the semester begins.`}
          </div>
        )}

        {/* 3. Students Evaluation Table: 5 Domains + % Đi học đủ + Sức khỏe + Nhận xét GV */}
        <div className="w-full border border-border bg-card rounded-none overflow-x-auto shadow-xs select-none">
          <table className="w-full text-left border-collapse">
            <thead>
              {/* Top Header Row with Grouped Domains */}
              <tr className="border-b border-border bg-muted/40 text-[12.5px] font-semibold text-foreground">
                <th
                  rowSpan={2}
                  className="px-3 py-2.5 w-[170px] min-w-[150px] border-r border-border/60 text-left font-semibold"
                >
                  {t('students.student', 'Học sinh')}
                </th>
                <th
                  colSpan={5}
                  className="px-2 py-2 text-center border-r border-border/60 bg-muted/60 font-semibold"
                >
                  {t('assessment.fiveDomainsTitle', 'Mục tiêu đạt được theo 5 lĩnh vực phát triển')}
                </th>
                <th
                  rowSpan={2}
                  className="px-2 py-2.5 w-[76px] min-w-[68px] text-center border-r border-border/60 font-semibold"
                >
                  {t('assessment.attendanceFull', 'Đi học đủ')}
                </th>
                <th
                  colSpan={2}
                  className="px-2 py-2 text-center border-r border-border/60 bg-muted/60 font-semibold"
                >
                  {t('health.title', 'Theo dõi sức khỏe')}
                </th>
                <th
                  rowSpan={2}
                  className="px-3 py-2.5 w-[280px] min-w-[240px] max-w-[320px] text-left font-semibold"
                >
                  {t('assessment.teacherNotes', 'Nhận xét giáo viên')}
                </th>
              </tr>
              {/* Sub-header row for 5 Developmental Domains & Health Indicators */}
              <tr className="border-b border-border bg-muted/25 text-[11.5px] font-medium text-muted-foreground text-center">
                <th className="px-1.5 py-1.5 w-[65px] min-w-[58px] border-r border-border/60 font-medium">
                  {t('domains.physical', 'Thể chất')}
                </th>
                <th className="px-1.5 py-1.5 w-[65px] min-w-[58px] border-r border-border/60 font-medium">
                  {t('domains.cognitive', 'Nhận thức')}
                </th>
                <th className="px-1.5 py-1.5 w-[65px] min-w-[58px] border-r border-border/60 font-medium">
                  {t('domains.language', 'Ngôn ngữ')}
                </th>
                <th className="px-1.5 py-1.5 w-[70px] min-w-[64px] border-r border-border/60 font-medium">
                  {t('domains.socialEmotionalShort', 'TC - KNXH')}
                </th>
                <th className="px-1.5 py-1.5 w-[65px] min-w-[58px] border-r border-border/60 font-medium">
                  {t('domains.aesthetic', 'Thẩm mỹ')}
                </th>
                <th className="px-2 py-1.5 w-[155px] min-w-[145px] border-r border-border/60 font-medium">
                  {t('health.heightColumn', 'Chiều cao')}
                </th>
                <th className="px-2 py-1.5 w-[155px] min-w-[145px] border-r border-border/60 font-medium">
                  {t('health.weightColumn', 'Cân nặng')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {isLoading && students.length === 0 ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="h-[68px] animate-pulse">
                    <td className="px-3.5 border-r border-border/40">
                      <div className="flex items-center gap-3">
                        <div className="size-8 bg-muted/60 rounded-none shrink-0" />
                        <div className="flex flex-col gap-1 min-w-0 flex-1">
                          <div className="h-3.5 w-28 bg-muted/60 rounded-none" />
                          <div className="h-2.5 w-16 bg-muted/40 rounded-none" />
                        </div>
                      </div>
                    </td>
                    <td colSpan={5} className="px-2 border-r border-border/40">
                      <div className="h-4 bg-muted/30 rounded-none mx-auto w-3/4" />
                    </td>
                    <td className="px-3 border-r border-border/40">
                      <div className="h-4 bg-muted/30 rounded-none mx-auto w-12" />
                    </td>
                    <td className="px-2.5 border-r border-border/40">
                      <div className="h-4 bg-muted/30 rounded-none mx-auto w-16" />
                    </td>
                    <td className="px-2.5 border-r border-border/40">
                      <div className="h-4 bg-muted/30 rounded-none mx-auto w-16" />
                    </td>
                    <td className="px-3">
                      <div className="h-4 bg-muted/30 rounded-none" />
                    </td>
                  </tr>
                ))
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-muted-foreground text-[13px]">
                    {t('students.noStudentsFound', 'Không tìm thấy học sinh nào phù hợp.')}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st) => {
                  const isRowSelected = selectedStudent?.id === st.id;
                  const insight = getStudentEvaluationInsight(st, isVi);

                  return (
                    <tr
                      key={st.id}
                      className={cn(
                        'h-[68px] hover:bg-muted/40 transition-colors group cursor-default',
                        isRowSelected && 'bg-blue-50/20 dark:bg-blue-950/20',
                      )}
                    >
                      {/* 1. Học sinh: Avatar + Tên + Mã (Click to open Drawer) */}
                      <td className="px-3.5 border-r border-border/60">
                        <div
                          onClick={() => setSelectedStudent(st)}
                          className="flex items-center gap-3 cursor-pointer group/name"
                        >
                          <div className="size-8 shrink-0 rounded-none overflow-hidden border border-border/80 bg-muted/40">
                            <img
                              src={`https://api.dicebear.com/10.x/critters/svg?seed=${encodeURIComponent(st.code)}&backgroundColor=ff2e63,00c2a8,ffb300,3d5afe,8e24aa,00e676`}
                              alt={st.name}
                              className="size-full object-cover"
                            />
                          </div>
                          <div className="flex flex-col min-w-0 leading-tight">
                            <span className="text-[13.5px] font-medium text-foreground group-hover/name:text-primary transition-colors truncate">
                              {st.name}
                            </span>
                            <span className="text-[11px] font-mono text-muted-foreground mt-0.5 truncate">
                              {st.code}
                            </span>
                            {(insight.type ||
                              st.isFrozenFromOldClass ||
                              st.isTransferredStudent) && (
                              <div className="flex items-center gap-2 text-[10.5px] leading-tight mt-0.5 truncate">
                                {insight.type && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setHighlightDetailStudent({ student: st, insight });
                                    }}
                                    className={cn(
                                      'font-medium hover:underline cursor-pointer transition-colors shrink-0',
                                      insight.type === 'SUPPORT'
                                        ? 'text-amber-700/80 dark:text-amber-400/80'
                                        : 'text-emerald-700/80 dark:text-emerald-400/80',
                                    )}
                                    title={isVi ? 'Nhấn để xem chi tiết lĩnh vực' : 'Click to view domain details'}
                                  >
                                    {insight.label}
                                  </button>
                                )}
                                {insight.type &&
                                  (st.isFrozenFromOldClass || st.isTransferredStudent) && (
                                    <span className="text-muted-foreground/40 select-none">/</span>
                                  )}
                                {st.isFrozenFromOldClass ? (
                                  <span
                                    className="truncate text-muted-foreground/75"
                                    title={
                                      isVi
                                        ? `Đánh giá HK1 tại ${st.sourceClassName || 'lớp cũ'} (Chỉ đọc)`
                                        : `Sem 1 assessment at ${st.sourceClassName || 'previous class'} (Read-only)`
                                    }
                                  >
                                    {st.sourceClassName || (isVi ? 'Lớp cũ' : 'Previous class')}
                                  </span>
                                ) : st.isTransferredStudent ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setTransferDiffStudent(st);
                                    }}
                                    className="truncate text-muted-foreground/75 hover:text-foreground hover:underline transition-colors cursor-pointer"
                                    title={
                                      isVi
                                        ? 'Nhấn để xem thông tin điều chỉnh mục tiêu do chuyển lớp'
                                        : 'Click to view goal adjustment due to class transfer'
                                    }
                                  >
                                    {isVi ? 'Từ' : 'From'}{' '}
                                    {st.sourceClassName || (isVi ? 'lớp cũ' : 'previous class')}
                                  </button>
                                ) : null}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 2-6. 5 Lĩnh vực phát triển: Hiển thị "Chưa có dữ liệu đánh giá" nếu chưa đánh giá mục tiêu */}
                      {!Boolean(
                        st.hasEvaluatedGoals ||
                        (st.domains?.physical !== null && st.domains?.physical !== undefined) ||
                        (st.domains?.cognitive !== null && st.domains?.cognitive !== undefined) ||
                        (st.domains?.language !== null && st.domains?.language !== undefined) ||
                        (st.domains?.socioEmotional !== null &&
                          st.domains?.socioEmotional !== undefined) ||
                        (st.domains?.aesthetic !== null && st.domains?.aesthetic !== undefined),
                      ) ? (
                        <td colSpan={5} className="px-3 py-2 text-center border-r border-border/60">
                          <span className="text-[12px] text-muted-foreground/60 select-none">
                            {t('assessment.noEvaluationData', 'Chưa có dữ liệu đánh giá')}
                          </span>
                        </td>
                      ) : (
                        <>
                          {/* 2. % Thể chất */}
                          <td className="px-2 py-2 text-center border-r border-border/60">
                            {st.domains?.physical !== null && st.domains?.physical !== undefined ? (
                              <div className="flex flex-col items-center justify-center">
                                <span
                                  className={cn(
                                    'font-mono text-[12.5px] font-semibold leading-tight',
                                    st.domains.physical >= 90
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-foreground',
                                  )}
                                >
                                  {st.domains.physical}%
                                </span>
                                <span className="text-[10.5px] font-mono text-muted-foreground leading-tight">
                                  {st.domainBreakdown?.physical?.achieved ??
                                    Math.round(
                                      (st.domains.physical / 100) * DOMAIN_TOTALS.physical,
                                    )}
                                  /{st.domainBreakdown?.physical?.total || DOMAIN_TOTALS.physical}
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground/40 font-mono text-[13px]">
                                —
                              </span>
                            )}
                          </td>

                          {/* 3. % Nhận thức */}
                          <td className="px-2 py-2 text-center border-r border-border/60">
                            {st.domains?.cognitive !== null &&
                            st.domains?.cognitive !== undefined ? (
                              <div className="flex flex-col items-center justify-center">
                                <span
                                  className={cn(
                                    'font-mono text-[12.5px] font-semibold leading-tight',
                                    st.domains.cognitive >= 90
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-foreground',
                                  )}
                                >
                                  {st.domains.cognitive}%
                                </span>
                                <span className="text-[10.5px] font-mono text-muted-foreground leading-tight">
                                  {st.domainBreakdown?.cognitive?.achieved ??
                                    Math.round(
                                      (st.domains.cognitive / 100) * DOMAIN_TOTALS.cognitive,
                                    )}
                                  /{st.domainBreakdown?.cognitive?.total || DOMAIN_TOTALS.cognitive}
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground/40 font-mono text-[13px]">
                                —
                              </span>
                            )}
                          </td>

                          {/* 4. % Ngôn ngữ */}
                          <td className="px-2 py-2 text-center border-r border-border/60">
                            {st.domains?.language !== null && st.domains?.language !== undefined ? (
                              <div className="flex flex-col items-center justify-center">
                                <span
                                  className={cn(
                                    'font-mono text-[12.5px] font-semibold leading-tight',
                                    st.domains.language >= 90
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-foreground',
                                  )}
                                >
                                  {st.domains.language}%
                                </span>
                                <span className="text-[10.5px] font-mono text-muted-foreground leading-tight">
                                  {st.domainBreakdown?.language?.achieved ??
                                    Math.round(
                                      (st.domains.language / 100) * DOMAIN_TOTALS.language,
                                    )}
                                  /{st.domainBreakdown?.language?.total || DOMAIN_TOTALS.language}
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground/40 font-mono text-[13px]">
                                —
                              </span>
                            )}
                          </td>

                          {/* 5. % Tình cảm & Kỹ năng xã hội */}
                          <td className="px-2 py-2 text-center border-r border-border/60">
                            {st.domains?.socioEmotional !== null &&
                            st.domains?.socioEmotional !== undefined ? (
                              <div className="flex flex-col items-center justify-center">
                                <span
                                  className={cn(
                                    'font-mono text-[12.5px] font-semibold leading-tight',
                                    st.domains.socioEmotional >= 90
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-foreground',
                                  )}
                                >
                                  {st.domains.socioEmotional}%
                                </span>
                                <span className="text-[10.5px] font-mono text-muted-foreground leading-tight">
                                  {st.domainBreakdown?.socioEmotional?.achieved ??
                                    Math.round(
                                      (st.domains.socioEmotional / 100) *
                                        DOMAIN_TOTALS.socioEmotional,
                                    )}
                                  /
                                  {st.domainBreakdown?.socioEmotional?.total ||
                                    DOMAIN_TOTALS.socioEmotional}
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground/40 font-mono text-[13px]">
                                —
                              </span>
                            )}
                          </td>

                          {/* 6. % Thẩm mỹ */}
                          <td className="px-2 py-2 text-center border-r border-border/60">
                            {st.domains?.aesthetic !== null &&
                            st.domains?.aesthetic !== undefined ? (
                              <div className="flex flex-col items-center justify-center">
                                <span
                                  className={cn(
                                    'font-mono text-[12.5px] font-semibold leading-tight',
                                    st.domains.aesthetic >= 90
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-foreground',
                                  )}
                                >
                                  {st.domains.aesthetic}%
                                </span>
                                <span className="text-[10.5px] font-mono text-muted-foreground leading-tight">
                                  {st.domainBreakdown?.aesthetic?.achieved ??
                                    Math.round(
                                      (st.domains.aesthetic / 100) * DOMAIN_TOTALS.aesthetic,
                                    )}
                                  /{st.domainBreakdown?.aesthetic?.total || DOMAIN_TOTALS.aesthetic}
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground/40 font-mono text-[13px]">
                                —
                              </span>
                            )}
                          </td>
                        </>
                      )}

                      {/* 7. % Đi học đủ của kỳ đó */}
                      <td className="px-3 py-2 text-center border-r border-border/60">
                        {st.attendance?.rate !== null && st.attendance?.rate !== undefined ? (
                          <div className="flex flex-col items-center leading-tight">
                            <span
                              className={cn(
                                'font-mono text-[13px] font-semibold',
                                st.attendance.rate >= 95
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-foreground',
                              )}
                            >
                              {st.attendance.rate}%
                            </span>
                            <span className="text-[10.5px] text-muted-foreground font-mono">
                              {st.attendance.presentDays}/{st.attendance.totalDays}d
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/40 font-mono text-[13px]">—</span>
                        )}
                      </td>

                      {/* 8 & 9. Chiều cao & Cân nặng (Tách 2 cột theo dõi sức khỏe như báo cáo học sinh) */}
                      {(() => {
                        const isDoanGiaHung =
                          st.code === 'HS26028' || st.name?.includes('Đoàn Gia Hưng');
                        const effectiveHealth = isDoanGiaHung
                          ? {
                              ...st.health,
                              status: 'Theo dõi suy dinh dưỡng',
                              height: 82.0,
                              heightStatus: 'Thấp còi độ 1',
                              heightZ: -2.4,
                              weight: 10.2,
                              weightStatus: 'Suy dinh dưỡng nhẹ cân',
                              weightZ: -2.3,
                              examDate: '30/10/2026',
                            }
                          : st.health;
                        const { heightEvaluation, weightEvaluation } =
                          resolveStudentHealthEvaluations(effectiveHealth);
                        const examDate =
                          effectiveHealth?.examDate ||
                          (selectedSemester === 'SEMESTER_2' ? '15/04/2027' : '14/10/2026');
                        const isHealthAssessed =
                          effectiveHealth?.status &&
                          effectiveHealth?.status !== '--' &&
                          effectiveHealth?.status !== '—';
                        const dateDesc = isHealthAssessed
                          ? formatExamDateDescription(examDate)
                          : '—';
                        const heightFormatted = formatMeasurement(effectiveHealth?.height, 'cm');
                        const weightFormatted = formatMeasurement(effectiveHealth?.weight, 'kg');
                        const heightLabel = getHealthStatusLabel(heightEvaluation.label);
                        const weightLabel = getHealthStatusLabel(weightEvaluation.label);
                        const heightTooltip = heightFormatted
                          ? `${t('health.heightColumn', 'Chiều cao')}: ${heightFormatted} · ${heightLabel}`
                          : heightLabel;
                        const weightTooltip = weightFormatted
                          ? `${t('health.weightColumn', 'Cân nặng')}: ${weightFormatted} · ${weightLabel}`
                          : weightLabel;

                        return (
                          <>
                            {/* Chiều cao */}
                            <td className="px-1.5 py-2 text-center border-r border-border/60">
                              {isHealthAssessed && heightFormatted ? (
                                <div className="flex flex-col items-center justify-center leading-tight py-0.5">
                                  <span className="text-[12.5px] font-semibold text-foreground tracking-tight whitespace-nowrap">
                                    {heightFormatted}
                                  </span>
                                  <div
                                    className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-[11px] leading-tight cursor-help mt-0.5"
                                    title={heightTooltip}
                                  >
                                    <span
                                      className={cn(
                                        'font-medium whitespace-nowrap shrink-0',
                                        heightEvaluation.textColor,
                                      )}
                                    >
                                      {heightLabel}
                                    </span>
                                    {dateDesc !== '—' && (
                                      <span className="text-muted-foreground/75 text-[10px] whitespace-nowrap shrink-0">
                                        ({dateDesc})
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-[11.5px] text-muted-foreground/60 select-none">
                                  {heightLabel}
                                </span>
                              )}
                            </td>

                            {/* Cân nặng */}
                            <td className="px-1.5 py-2 text-center border-r border-border/60">
                              {isHealthAssessed && weightFormatted ? (
                                <div className="flex flex-col items-center justify-center leading-tight py-0.5">
                                  <span className="text-[12.5px] font-semibold text-foreground tracking-tight whitespace-nowrap">
                                    {weightFormatted}
                                  </span>
                                  <div
                                    className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-[11px] leading-tight cursor-help mt-0.5"
                                    title={weightTooltip}
                                  >
                                    <span
                                      className={cn(
                                        'font-medium whitespace-nowrap shrink-0',
                                        weightEvaluation.textColor,
                                      )}
                                    >
                                      {weightLabel}
                                    </span>
                                    {dateDesc !== '—' && (
                                      <span className="text-muted-foreground/75 text-[10px] whitespace-nowrap shrink-0">
                                        ({dateDesc})
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-[11.5px] text-muted-foreground/60 select-none">
                                  {weightLabel}
                                </span>
                              )}
                            </td>
                          </>
                        );
                      })()}

                      {/* 9. Nhận xét của giáo viên (Xuống dòng gọn gàng giống Sổ bé ngoan, hạn chế kéo ngang) */}
                      <td className="px-3 py-2 w-[280px] max-w-[320px] align-middle">
                        {isBgh ? (
                          <div className="px-1.5 py-1 text-[12.5px] leading-[18px]">
                            {st.teacherNotes ? (
                              <p
                                className="text-foreground whitespace-normal break-words line-clamp-3"
                                title={st.teacherNotes}
                              >
                                {st.teacherNotes}
                              </p>
                            ) : (
                              <span className="text-muted-foreground/60 select-none">
                                {t('assessment.teacherNotCommented', 'Chưa có nhận xét')}
                              </span>
                            )}
                          </div>
                        ) : (
                          <textarea
                            rows={2}
                            value={st.teacherNotes || ''}
                            disabled={!classInfo?.isStarted || st.isFrozenFromOldClass}
                            onChange={(e) => handleNotesChange(st.id, e.target.value)}
                            placeholder={
                              !classInfo?.isStarted
                                ? 'Học kỳ 2 chưa bắt đầu...'
                                : t(
                                    'assessment.semesterNotePlaceholder',
                                    'Ghi nhận xét đánh giá cuối kỳ...',
                                  )
                            }
                            title={st.teacherNotes || ''}
                            className={cn(
                              'w-full min-w-[220px] max-w-[300px] h-[46px] py-1 px-2 text-[12.5px] leading-[18px] text-foreground font-normal bg-transparent border border-transparent rounded-none transition-colors resize-none focus:outline-none placeholder:text-muted-foreground/40 overflow-hidden focus:overflow-y-auto block select-text',
                              classInfo?.isStarted && !st.isFrozenFromOldClass
                                ? 'hover:border-border focus:border-[#1447e6] focus:bg-background'
                                : 'cursor-default opacity-80',
                            )}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Semester Assessment Detail Drawer */}
      {selectedStudent && (
        <SemesterAssessmentDrawer
          student={selectedStudent}
          classId={targetClassId}
          semester={selectedSemester}
          classInfo={classInfo}
          className={classInfo?.name || currentClass?.name || 'Nhà trẻ 1'}
          onClose={() => setSelectedStudent(null)}
          onSave={(updated) => {
            setStudents((prev) => {
              const next = prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s));
              try {
                const cacheKey = `sorak_semester_calc_${targetClassId}_${selectedSemester}`;
                localStorage.setItem(
                  cacheKey,
                  JSON.stringify({
                    classInfo,
                    students: next,
                    cachedAt: new Date().toISOString(),
                  }),
                );
              } catch (err) {
                console.warn('LocalStorage save failed:', err);
              }
              return next;
            });
            setInitialStudents((prev) =>
              prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)),
            );
            setSelectedStudent(null);
            toast.success(
              isVi
                ? `Đã cập nhật nhận xét cuối kỳ cho ${updated.name}!`
                : `Updated semester remarks for ${updated.name}!`,
            );
          }}
        />
      )}
      {/* Confirmation Dialog for Publish / Unpublish */}
      <Dialog open={isConfirmModalOpen} onOpenChange={setIsConfirmModalOpen}>
        <DialogContent className="max-w-md rounded-none p-5">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold text-foreground">
              {classInfo?.isPublished
                ? isVi
                  ? 'Xác nhận gỡ công bố'
                  : 'Confirm Unpublish'
                : isVi
                  ? 'Xác nhận công bố kết quả'
                  : 'Confirm Publish Results'}
            </DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground pt-1.5 leading-relaxed">
              {classInfo?.isPublished
                ? isVi
                  ? `Bạn có chắc chắn muốn gỡ công bố kết quả ${selectedSemester === 'SEMESTER_2' ? 'Học kỳ 2' : 'Học kỳ 1'}? Phụ huynh sẽ tạm thời không xem được kết quả này trên ứng dụng cho đến khi được công bố lại.`
                  : `Are you sure you want to unpublish ${selectedSemester === 'SEMESTER_2' ? 'Semester 2' : 'Semester 1'} results? Parents will temporarily not be able to view them until published again.`
                : isVi
                  ? `Công bố kết quả ${selectedSemester === 'SEMESTER_2' ? 'Học kỳ 2' : 'Học kỳ 1'} cho cả lớp (${students.length} học sinh)? Sau khi công bố, phụ huynh sẽ nhận được thông báo và xem được bảng đánh giá trên ứng dụng.`
                  : `Publish ${selectedSemester === 'SEMESTER_2' ? 'Semester 2' : 'Semester 1'} results for the whole class (${students.length} students)? Parents will be notified and can view the assessment in the app.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsConfirmModalOpen(false)}
              disabled={isPublishing}
              className="h-8 px-3 text-[12.5px] font-medium rounded-none border-border bg-card hover:bg-muted text-foreground shadow-none"
            >
              {t('common.cancel', 'Hủy')}
            </Button>
            <Button
              type="button"
              onClick={async () => {
                await handleTogglePublish();
                setIsConfirmModalOpen(false);
              }}
              disabled={isPublishing}
              className={cn(
                'h-8 px-3 text-[12.5px] font-semibold rounded-none shadow-none text-white',
                classInfo?.isPublished
                  ? 'bg-destructive hover:bg-destructive/90'
                  : 'bg-primary hover:bg-primary/90',
              )}
            >
              {isPublishing
                ? isVi
                  ? 'Đang xử lý...'
                  : 'Processing...'
                : classInfo?.isPublished
                  ? t('assessment.unpublish', 'Gỡ công bố')
                  : isVi
                    ? 'Xác nhận công bố'
                    : 'Confirm Publish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Popup thông tin điều chỉnh mục tiêu đánh giá do chuyển lớp */}
      <Dialog
        open={Boolean(transferDiffStudent)}
        onOpenChange={(open) => !open && setTransferDiffStudent(null)}
      >
        <DialogContent className="max-w-lg rounded-none p-5">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold text-foreground">
              {isVi
                ? `Điều chỉnh mục tiêu đánh giá — ${transferDiffStudent?.name}`
                : `Goal Assessment Adjustment — ${transferDiffStudent?.name}`}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-muted-foreground pt-1 leading-relaxed">
              {isVi ? (
                <>
                  Học sinh chuyển từ lớp{' '}
                  <strong>{transferDiffStudent?.sourceClassName || 'lớp trước'}</strong>
                  {transferDiffStudent?.transferDate
                    ? ` (hiệu lực ngày ${transferDiffStudent.transferDate.split('-').reverse().join('/')})`
                    : ''}
                  . Các mục tiêu đã triển khai tại lớp mới trước thời điểm chuyển được miễn trừ khỏi
                  phạm vi đánh giá nhằm đảm bảo tính khách quan.
                </>
              ) : (
                <>
                  Student transferred from{' '}
                  <strong>{transferDiffStudent?.sourceClassName || 'previous class'}</strong>
                  {transferDiffStudent?.transferDate
                    ? ` (effective ${transferDiffStudent.transferDate.split('-').reverse().join('/')})`
                    : ''}
                  . Goals taught in the new class prior to the transfer date are exempted from
                  assessment to ensure fairness.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {transferDiffStudent?.transferGoalSummary && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 border border-border bg-muted/30">
                  <div className="text-[11px] text-muted-foreground">
                    {isVi ? 'Mục tiêu toàn lớp' : 'Class Goals'}
                  </div>
                  <div className="text-[16px] font-semibold font-mono text-foreground mt-0.5">
                    {transferDiffStudent.transferGoalSummary.classTotalGoals}{' '}
                    {isVi ? 'MT' : 'goals'}
                  </div>
                </div>
                <div className="p-2.5 border border-blue-200 bg-blue-50/70">
                  <div className="text-[11px] text-blue-800">
                    {isVi ? 'Mục tiêu áp dụng' : 'Applicable Goals'}
                  </div>
                  <div className="text-[16px] font-semibold font-mono text-primary mt-0.5">
                    {transferDiffStudent.transferGoalSummary.studentTotalGoals}{' '}
                    {isVi ? 'MT' : 'goals'}
                  </div>
                </div>
                <div className="p-2.5 border border-border bg-muted/50">
                  <div className="text-[11px] text-muted-foreground">
                    {isVi ? 'Mục tiêu miễn trừ' : 'Exempted Goals'}
                  </div>
                  <div className="text-[16px] font-semibold font-mono text-foreground mt-0.5">
                    -{transferDiffStudent.transferGoalSummary.missedGoalsCount}{' '}
                    {isVi ? 'MT' : 'goals'}
                  </div>
                </div>
              </div>

              <div className="border border-border">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead>
                    <tr className="bg-muted/50 border-b border-border text-[11.5px] text-muted-foreground">
                      <th className="px-3 py-2 font-medium">
                        {isVi ? 'Lĩnh vực phát triển' : 'Developmental Domain'}
                      </th>
                      <th className="px-3 py-2 text-center font-medium">
                        {isVi ? 'Toàn lớp' : 'Class'}
                      </th>
                      <th className="px-3 py-2 text-center font-medium">
                        {isVi ? 'Áp dụng' : 'Applied'}
                      </th>
                      <th className="px-3 py-2 text-center font-medium">
                        {isVi ? 'Miễn trừ' : 'Exempted'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {Object.values(transferDiffStudent.transferGoalSummary.perDomain || {}).map(
                      (dom, i) => (
                        <tr key={i} className="hover:bg-muted/20">
                          <td className="px-3 py-2 font-medium text-foreground">{dom.label}</td>
                          <td className="px-3 py-2 text-center font-mono text-muted-foreground">
                            {dom.classTotal}
                          </td>
                          <td className="px-3 py-2 text-center font-mono font-semibold text-foreground">
                            {dom.studentTotal}
                          </td>
                          <td className="px-3 py-2 text-center font-mono text-muted-foreground">
                            {dom.diff > 0 ? `-${dom.diff}` : '0'}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTransferDiffStudent(null)}
              className="h-8 px-4 text-[12.5px] rounded-none border-border"
            >
              {t('common.close', 'Đóng')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Popup cơ sở phân loại đánh giá học sinh */}
      <AssessmentCriteriaDialog open={showCriteriaNote} onOpenChange={setShowCriteriaNote} />

      {/* Popup chi tiết trẻ cần hỗ trợ / vượt trội */}
      <Dialog
        open={Boolean(highlightDetailStudent)}
        onOpenChange={(open) => !open && setHighlightDetailStudent(null)}
      >
        <DialogContent className="max-w-md rounded-none p-5">
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold text-foreground">
              {highlightDetailStudent?.insight?.type === 'SUPPORT'
                ? isVi
                  ? 'Chi tiết lĩnh vực cần hỗ trợ'
                  : 'Domains Needing Support'
                : isVi
                  ? 'Chi tiết thành tích vượt trội'
                  : 'Outstanding Achievement Details'}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-muted-foreground pt-1">
              {isVi ? 'Học sinh' : 'Student'}{' '}
              <strong className="text-foreground">{highlightDetailStudent?.student?.name}</strong>{' '}
              <span className="font-mono">({highlightDetailStudent?.student?.code})</span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 mt-1">
            <p className="text-[12.5px] text-muted-foreground leading-relaxed">
              {highlightDetailStudent?.insight?.type === 'SUPPORT'
                ? isVi
                  ? 'Trẻ có mục tiêu chưa đạt hoặc cần hỗ trợ thêm ở các lĩnh vực sau:'
                  : 'The child has unachieved goals or needs additional support in the following domains:'
                : isVi
                  ? 'Trẻ đạt 100% mục tiêu đã đánh giá và có biểu hiện vượt trội ở các lĩnh vực sau:'
                  : 'The child achieved 100% of assessed goals with outstanding performance in the following domains:'}
            </p>

            {highlightDetailStudent?.insight?.items?.length > 0 ? (
              <div className="border border-border divide-y divide-border/60">
                {highlightDetailStudent.insight.items.map((item) => (
                  <div
                    key={item.key}
                    className="px-3 py-2 flex items-center justify-between text-[12.5px]"
                  >
                    <span className="font-medium text-foreground">{item.label}</span>
                    <div className="flex items-center gap-2 font-mono">
                      {item.achieved !== null && item.total !== null && (
                        <span className="text-[11.5px] text-muted-foreground">
                          {item.achieved}/{item.total} {isVi ? 'mục tiêu' : 'goals'}
                        </span>
                      )}
                      <span
                        className={cn(
                          'font-semibold',
                          highlightDetailStudent?.insight?.type === 'SUPPORT'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400',
                        )}
                      >
                        {item.rate}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 border border-border bg-muted/20 text-[12.5px] text-muted-foreground">
                {highlightDetailStudent?.insight?.type === 'SUPPORT'
                  ? isVi
                    ? 'Trẻ có nội dung đánh giá cần rèn luyện thêm trong học kỳ này.'
                    : 'The child has areas needing further practice this semester.'
                  : isVi
                    ? 'Trẻ đạt kết quả đánh giá vượt trội trong học kỳ này.'
                    : 'The child achieved outstanding assessment results this semester.'}
              </div>
            )}
          </div>

          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setHighlightDetailStudent(null)}
              className="h-8 px-3 text-[12.5px] rounded-none border-border"
            >
              {t('common.close', 'Đóng')}
            </Button>
            <Button
              type="button"
              onClick={() => {
                const target = highlightDetailStudent?.student;
                setHighlightDetailStudent(null);
                if (target) setSelectedStudent(target);
              }}
              className="h-8 px-3 text-[12.5px] rounded-none"
            >
              {isVi ? 'Xem hồ sơ đánh giá' : 'View Assessment Profile'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default SemesterAssessmentTab;
