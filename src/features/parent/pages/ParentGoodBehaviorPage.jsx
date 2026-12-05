import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Check, Activity } from 'lucide-react';
import { toast } from 'sonner';
import { parentApi } from '../api/parent.api';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/shared/lib/utils';
import { getAcademicMonths, getMonthWeekRanges, translateHealthStatus } from '@/features/assessment/assessment.utils';

export function ParentGoodBehaviorPage() {
  const { t, i18n } = useTranslation();
  const isVi = (i18n?.language || 'vi').startsWith('vi');
  const [searchParams, setSearchParams] = useSearchParams();
  const outletCtx = useOutletContext() || {};
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeMode, setActiveMode] = useState('monthly'); // 'monthly' | 'semester'

  const now = new Date();
  const currentMonthNum = now.getMonth() + 1;
  const currentYearNum = now.getFullYear();

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const m = searchParams.get('month');
    return m && !isNaN(Number(m)) ? Number(m) : null;
  });
  const [selectedYear, setSelectedYear] = useState(() => {
    const y = searchParams.get('year');
    return y && !isNaN(Number(y)) ? Number(y) : null;
  });
  const [feedbackText, setFeedbackText] = useState('');
  const [isEditingFeedback, setIsEditingFeedback] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const tabParam = searchParams.get('tab');
  const classId = searchParams.get('classId') || outletCtx.selectedClassId || null;

  useEffect(() => {
    if (tabParam === 'semester') {
      setActiveMode('semester');
    }
  }, [tabParam]);

  const fetchAssessment = async (month = null, year = null) => {
    try {
      setLoading(true);
      const params = {
        ...(month ? { month } : {}),
        ...(year ? { year } : {}),
        ...(classId ? { classId } : {}),
      };
      const res = await parentApi.getGoodBehavior(params);
      setData(res);
      setFeedbackText(res?.record?.parentFeedback || '');
      setIsEditingFeedback(false);
      if (res?.period) {
        setSelectedMonth(res.period.month);
        setSelectedYear(res.period.year);
        setSearchParams(
          (p) => {
            const next = new URLSearchParams(p);
            if (!next.get('month')) next.set('month', res.period.month);
            if (!next.get('year')) next.set('year', res.period.year);
            return next;
          },
          { replace: true },
        );
      } else {
        setSelectedMonth((prev) => prev || currentMonthNum);
        setSelectedYear((prev) => prev || currentYearNum);
      }
    } catch (err) {
      console.error('Failed to load good behavior data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Preserve URL month/year on F5 if present
    const urlMonth = searchParams.get('month') ? Number(searchParams.get('month')) : null;
    const urlYear = searchParams.get('year') ? Number(searchParams.get('year')) : null;
    fetchAssessment(urlMonth, urlYear);
  }, [classId]);

  // Safe fallback to prevent "null/null" or "Tháng /"
  const displayMonth = selectedMonth || data?.period?.month || currentMonthNum;
  const displayYear = selectedYear || data?.period?.year || currentYearNum;

  const handleSendFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackText.trim()) {
      toast.error(
        isVi ? 'Vui lòng nhập nội dung ý kiến phản hồi.' : 'Please enter your feedback message.',
      );
      return;
    }

    try {
      setIsSubmitting(true);
      await parentApi.submitGoodBehaviorFeedback({
        month: displayMonth,
        year: displayYear,
        feedback: feedbackText.trim(),
      });
      toast.success(
        isVi ? 'Gửi ý kiến phản hồi thành công!' : 'Feedback submitted successfully!',
        {
          description: isVi
            ? 'Giáo viên phụ trách đã nhận được tin nhắn phản hồi của gia đình.'
            : 'The homeroom teacher has received your family feedback.',
        },
      );
      setIsEditingFeedback(false);
      fetchAssessment(displayMonth, displayYear);
    } catch (err) {
      toast.error(isVi ? 'Gửi ý kiến thất bại' : 'Failed to submit feedback', {
        description: err.response?.data?.message || err.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const record = data?.record || {
    rosesCount: 0,
    maxRoses: 4,
    isLotus: false,
    weeks: { week1: false, week2: false, week3: false, week4: false },
    teacherNotes: '',
    evaluatorName: isVi ? 'Giáo viên chủ nhiệm' : 'Homeroom Teacher',
    parentFeedback: '',
    feedbackAt: null,
  };

  const monthWeekRanges = useMemo(() => {
    if (data?.weekRanges && Array.isArray(data.weekRanges) && data.weekRanges.length > 0) {
      return data.weekRanges;
    }
    return getMonthWeekRanges(
      displayMonth,
      displayYear,
      data?.schoolYear || data?.period?.year || null,
    );
  }, [data, displayMonth, displayYear]);

  const monthWeeks = useMemo(() => {
    if (monthWeekRanges.length > 0) {
      return monthWeekRanges.map((r) => r.week);
    }
    if (data?.monthWeeks && Array.isArray(data.monthWeeks)) {
      return data.monthWeeks;
    }
    return [1, 2, 3, 4];
  }, [monthWeekRanges, data]);

  const weeklyStats = data?.weeklyStats || {};

  // Tính toán số liệu tổng hợp trong tháng (Chuyên cần, Mục tiêu giáo dục, Thể trạng)
  const monthlySummary = useMemo(() => {
    let totalAttPresent = 0;
    let totalAttTotal = 0;
    let totalGoalsAchieved = 0;
    let totalGoalsTotal = 0;
    let latestHealthStatus = 'Bình thường';

    monthWeeks.forEach((wk) => {
      const stat = weeklyStats[`week${wk}`];
      if (stat) {
        if (stat.attendanceTotal > 0) {
          totalAttPresent += Number(stat.attendancePresent || 0);
          totalAttTotal += Number(stat.attendanceTotal || 0);
        }
        if (stat.goalsTotal > 0) {
          totalGoalsAchieved += Number(stat.goalsAchieved || 0);
          totalGoalsTotal += Number(stat.goalsTotal || 0);
        }
        if (
          stat.healthStatus &&
          stat.healthStatus !== 'Chưa có dữ liệu' &&
          stat.healthStatus !== 'Chưa đánh giá'
        ) {
          latestHealthStatus = stat.healthStatus;
        }
      }
    });

    const attRate = totalAttTotal > 0 ? Math.round((totalAttPresent / totalAttTotal) * 100) : 0;
    const goalsRate =
      totalGoalsTotal > 0 ? Math.round((totalGoalsAchieved / totalGoalsTotal) * 100) : 0;

    return {
      totalAttPresent,
      totalAttTotal,
      attRate,
      totalGoalsAchieved,
      totalGoalsTotal,
      goalsRate,
      latestHealthStatus,
    };
  }, [weeklyStats, monthWeeks]);

  const availableMonths = useMemo(() => {
    if (data?.historyMonths && data.historyMonths.length > 0) {
      return data.historyMonths;
    }
    const academic = getAcademicMonths(data?.schoolYear || data?.period?.year || null, isVi);
    return academic.map((m) => ({
      month: Number(m.month),
      year: Number(m.year),
      label: m.isCurrent ? `${m.label} (${isVi ? 'Mới nhất' : 'Latest'})` : m.label,
    }));
  }, [data, isVi]);

  const handleSelectMonth = useCallback(
    (month, year) => {
      setSelectedMonth(month);
      setSelectedYear(year);
      setSearchParams(
        (p) => {
          const next = new URLSearchParams(p);
          next.set('month', month);
          next.set('year', year);
          return next;
        },
        { replace: true },
      );
      fetchAssessment(month, year);
    },
    [setSearchParams],
  );

  const semesterAssessments = data?.semesterAssessments || [];

  if (loading && !data) {
    return (
      <div className="w-full flex-1 flex items-center justify-center p-16 select-none font-sans">
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <Activity className="size-6 animate-pulse text-primary" />
          <span className="text-[13px] font-medium">
            {t('parent.behavior.loading', 'Đang tải sổ bé ngoan của bé...')}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full flex-1 flex flex-col bg-background text-foreground select-none gap-5 pb-8 font-sans"
      data-node-id="5294:26028"
      data-name="FE-06D · Phụ huynh · Sổ bé ngoan & Đánh giá"
    >
      {/* 1. THANH TIÊU ĐỀ & ĐIỀU KHIỂN THÁNG */}
      <div className="flex items-center justify-between gap-3 shrink-0 flex-wrap sm:flex-nowrap">
        <div>
          <h1 className="text-[15px] font-semibold text-foreground tracking-tight">
            {isVi ? 'Sổ bé ngoan' : 'Good Behavior Book'}
          </h1>
          <p className="text-[12px] text-muted-foreground mt-0.5">
            {isVi
              ? 'Theo dõi chuyên cần, nề nếp và hoa bé ngoan của con'
              : "Track your child's attendance, behavior, and weekly rose awards"}
          </p>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2.5 ml-auto shrink-0 flex-wrap sm:flex-nowrap">
          {/* Vertical Month Select (placed first so mode switcher stays pinned on the right) */}
          {activeMode === 'monthly' && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="h-8 px-3 border border-border bg-card hover:bg-muted/50 text-[12px] font-medium text-foreground inline-flex items-center gap-2 rounded-none cursor-pointer transition-colors tabular-nums"
                >
                  <span>
                    {isVi
                      ? `Tháng ${displayMonth}/${displayYear}`
                      : `Month ${displayMonth}/${displayYear}`}
                  </span>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-[240px] p-1 rounded-none bg-popover border border-border shadow-lg max-h-[300px] overflow-y-auto"
              >
                {availableMonths.map((m) => {
                  const isSelected = m.month === displayMonth && m.year === displayYear;
                  return (
                    <DropdownMenuItem
                      key={`${m.year}-${m.month}`}
                      onClick={() => handleSelectMonth(m.month, m.year)}
                      className={cn(
                        'flex items-center justify-between gap-3 px-2.5 py-2 text-[12px] rounded-none cursor-pointer',
                        isSelected ? 'bg-muted font-medium text-foreground' : 'text-foreground',
                      )}
                    >
                      <span className="tabular-nums">
                        {isVi ? `Tháng ${m.month}/${m.year}` : `Month ${m.month}/${m.year}`}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={cn(
                            'text-[11px]',
                            m.isPublished
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : 'text-muted-foreground',
                          )}
                        >
                          {m.isPublished
                            ? isVi
                              ? 'Đã công bố'
                              : 'Published'
                            : isVi
                              ? 'Chưa công bố'
                              : 'Not published'}
                        </span>
                        <span className="w-3.5 flex items-center justify-center">
                          {isSelected && <Check className="size-3.5 text-primary" />}
                        </span>
                      </div>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Mode Switcher: Hàng tháng / HK */}
          <div className="flex items-center border border-border bg-card rounded-none h-8 text-[12px] overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveMode('monthly')}
              className={cn(
                'h-full px-3.5 font-medium transition-colors cursor-pointer border-r border-border rounded-none',
                activeMode === 'monthly'
                  ? 'bg-muted text-foreground font-semibold'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
              )}
            >
              {t('parent.behavior.monthlyMode', 'Sổ bé ngoan theo tháng')}
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('semester')}
              className={cn(
                'h-full px-3.5 font-medium transition-colors cursor-pointer rounded-none',
                activeMode === 'semester'
                  ? 'bg-muted text-foreground font-semibold'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
              )}
            >
              {t('parent.behavior.semesterMode', 'Đánh giá theo học kỳ')}
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: SỔ BÉ NGOAN HÀNG THÁNG */}
      {activeMode === 'monthly' && (
        <div className="flex flex-col gap-5">
          {/* KHỐI 1: BẢNG HOA BÉ NGOAN THÁNG (GỘP TỔNG KẾT VÀ 4 TUẦN THOÁNG ĐÃNG) */}
          <div className="border border-border bg-card p-5 sm:p-6 shadow-2xs rounded-none flex flex-col gap-6">
            {/* Header Tổng kết tháng: Thoáng mát, không đóng hộp rườm rà */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border/70">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 shrink-0 flex items-center justify-center bg-muted/20 border border-border p-1.5 rounded-none">
                  <img
                    src={record.isLotus ? '/lotus.webp' : '/rose.webp'}
                    alt={isVi ? 'Hoa bé ngoan' : 'Good behavior flower'}
                    className="w-8 h-8 object-contain drop-shadow-2xs"
                  />
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[15.5px] font-semibold text-foreground">
                      {record.isLotus
                        ? isVi
                          ? `Danh hiệu Hoa Sen · Tháng ${displayMonth}/${displayYear}`
                          : `Monthly Lotus Award · Month ${displayMonth}/${displayYear}`
                        : isVi
                          ? `Bé đạt ${record.rosesCount}/${record.maxRoses} tuần hoa bé ngoan`
                          : `Earned ${record.rosesCount}/${record.maxRoses} weekly rose awards`}
                    </span>
                    {record.isPublished || data?.period?.isPublished ? (
                      <span className="px-2 py-0.5 text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 rounded-none">
                        {isVi ? 'Đã công bố' : 'Published'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[11px] font-medium bg-muted text-muted-foreground rounded-none">
                        {isVi ? 'Chưa công bố' : 'Not published'}
                      </span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-muted-foreground mt-1">
                    {record.isLotus
                      ? isVi
                        ? `Đạt trọn vẹn ${record.rosesCount}/${record.maxRoses} tuần hoa hồng trong tháng.`
                        : `Completed all ${record.rosesCount}/${record.maxRoses} weekly rose awards this month.`
                      : isVi
                        ? `Đạt đủ 4 hoa hồng trong tháng để nhận 1 Hoa Sen.`
                        : `Earn 4 weekly roses in a month to receive 1 Lotus Award.`}
                  </p>
                </div>
              </div>

              {/* 3 Chỉ số tóm tắt: Căn đều 2 dòng gọn gàng */}
              <div className="flex items-start gap-6 sm:gap-8 pt-3 md:pt-0 border-t md:border-t-0 border-border/70 shrink-0 text-[12px]">
                <div>
                  <span className="text-muted-foreground text-[11px] block">
                    {isVi ? 'Chuyên cần' : 'Attendance'}
                  </span>
                  <div className="font-semibold text-foreground mt-0.5 tabular-nums">
                    {monthlySummary.totalAttTotal > 0
                      ? `${monthlySummary.totalAttPresent}/${monthlySummary.totalAttTotal} ${isVi ? 'ngày' : 'days'} (${monthlySummary.attRate}%)`
                      : isVi
                        ? 'Chưa có'
                        : 'N/A'}
                  </div>
                </div>

                <div>
                  <span className="text-muted-foreground text-[11px] block">
                    {isVi ? 'Bài học' : 'Lessons'}
                  </span>
                  <div className="font-semibold text-foreground mt-0.5 tabular-nums">
                    {monthlySummary.totalGoalsTotal > 0
                      ? `${monthlySummary.totalGoalsAchieved}/${monthlySummary.totalGoalsTotal} (${monthlySummary.goalsRate}%)`
                      : isVi
                        ? 'Chưa có'
                        : 'N/A'}
                  </div>
                </div>

                <div>
                  <span className="text-muted-foreground text-[11px] block">
                    {isVi ? 'Sức khỏe' : 'Health'}
                  </span>
                  <div
                    className="font-semibold text-foreground mt-0.5 truncate max-w-[140px]"
                    title={translateHealthStatus(monthlySummary.latestHealthStatus, t)}
                  >
                    {translateHealthStatus(monthlySummary.latestHealthStatus, t)}
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Cột Tuần hoa rèn luyện: Gọn, liền mạch, bỏ đường chia thừa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-border/80 divide-y sm:divide-y-0 sm:divide-x divide-border/80">
              {monthWeeks.map((wk) => {
                const key = `week${wk}`;
                const isRose = Boolean(record.weeks?.[key]);
                const weekStat = weeklyStats[key];
                const status =
                  weekStat?.status ||
                  (isRose
                    ? 'ACHIEVED'
                    : data?.period?.isEnded || record?.id
                      ? 'NOT_ACHIEVED'
                      : 'NOT_EVALUATED');
                const wkRange = monthWeekRanges.find((r) => r.week === wk);

                return (
                  <div
                    key={key}
                    className={cn(
                      'p-4 flex flex-col justify-between gap-4 rounded-none transition-colors',
                      isRose
                        ? 'bg-rose-50/20 dark:bg-rose-950/20'
                        : wkRange?.isCurrentWeek
                          ? 'bg-primary/[0.02]'
                          : 'bg-card',
                    )}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[13px] font-semibold text-foreground">
                            {isVi ? `Tuần ${wk}` : `Week ${wk}`}
                          </span>
                          {wkRange && (
                            <span className="text-[11px] text-muted-foreground font-mono">
                              {wkRange.shortLabel ||
                                (wkRange.startDateStr
                                  ? `${wkRange.startDateStr.slice(0, 5)} – ${wkRange.endDateStr.slice(0, 5)}`
                                  : '')}
                            </span>
                          )}
                        </div>
                        {wkRange?.isCurrentWeek && (
                          <span className="px-1.5 py-0.5 bg-primary/10 text-primary text-[10px] font-medium rounded-none shrink-0">
                            {isVi ? 'Tuần này' : 'This week'}
                          </span>
                        )}
                      </div>

                      {(wkRange?.subThemeName || weekStat?.subThemeName) && (
                        <div
                          className="text-[12px] text-foreground/85 line-clamp-2"
                          title={`${wkRange?.themeName ? `${wkRange.themeName} - ` : ''}${wkRange?.subThemeName || weekStat?.subThemeName}`}
                        >
                          {wkRange?.subThemeName || weekStat?.subThemeName}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      {isRose ? (
                        <div className="flex items-center gap-1.5">
                          <img
                            src="/rose.webp"
                            alt={isVi ? 'Hoa bé ngoan' : 'Good behavior rose'}
                            className="w-5 h-5 object-contain"
                          />
                          <span className="font-medium text-rose-700 dark:text-rose-300">
                            {isVi ? 'Đạt hoa' : 'Rose earned'}
                          </span>
                        </div>
                      ) : wkRange?.isCurrentWeek ? (
                        <span className="font-medium text-primary">
                          {isVi ? 'Đang rèn luyện' : 'In progress'}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          {status === 'NOT_ACHIEVED'
                            ? t('assessment.notAchieved', 'Chưa đạt')
                            : t('health.notEvaluated', 'Chưa đánh giá')}
                        </span>
                      )}

                      <span className="font-mono text-muted-foreground">
                        {weekStat && weekStat.attendanceTotal > 0
                          ? `${weekStat.attendancePresent}/${weekStat.attendanceTotal} ${isVi ? 'ngày' : 'days'}`
                          : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* KHỐI 2: SỔ LIÊN LẠC GIA ĐÌNH */}
          <div className="border border-border bg-card rounded-none grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border">
            {/* Lời nhắn nhủ của cô giáo */}
            <div className="p-5 sm:p-6 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-foreground">
                  {isVi ? 'Nhận xét của giáo viên' : "Teacher's Remarks"}
                </span>
                <span className="text-[11.5px] text-muted-foreground">
                  {record.evaluatorName || (isVi ? 'Cô giáo chủ nhiệm' : 'Homeroom Teacher')}
                </span>
              </div>

              <div className="text-[13px] text-foreground leading-relaxed flex-1 flex flex-col justify-between">
                <p
                  className={cn(
                    'italic',
                    !record.teacherNotes && 'text-muted-foreground not-italic',
                  )}
                >
                  {record.teacherNotes
                    ? `“${record.teacherNotes}”`
                    : data?.period?.isEnded
                      ? isVi
                        ? 'Chưa có nhận xét cho tháng này.'
                        : 'No remarks for this month yet.'
                      : isVi
                        ? 'Giáo viên sẽ cập nhật nhận xét vào cuối tháng.'
                        : 'The teacher will update remarks at the end of the month.'}
                </p>
                {record.teacherNotes && (
                  <span className="text-[11px] text-muted-foreground mt-2 self-end">
                    {isVi
                      ? `Tháng ${displayMonth}/${displayYear}`
                      : `Month ${displayMonth}/${displayYear}`}
                  </span>
                )}
              </div>
            </div>

            {/* Ba mẹ nhắn gửi cô giáo */}
            <div className="p-5 sm:p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-foreground">
                  {isVi ? 'Gia đình nhắn gửi' : 'Feedback from Parents'}
                </span>
                {record.feedbackAt && (
                  <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                    {isVi ? 'Đã gửi:' : 'Sent:'} {record.feedbackAt}
                  </span>
                )}
              </div>

              {record.parentFeedback && !isEditingFeedback ? (
                <div className="flex-1 flex flex-col justify-between gap-3">
                  <div className="p-4 bg-blue-50/20 dark:bg-blue-950/20 border border-blue-200/50 dark:border-blue-900/40 text-[13px] text-foreground leading-relaxed flex-1 rounded-none">
                    <p className="whitespace-pre-line">{record.parentFeedback}</p>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11.5px] text-muted-foreground">
                      {isVi ? 'Đã gửi đến giáo viên' : 'Sent to teacher'}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFeedbackText(record.parentFeedback);
                        setIsEditingFeedback(true);
                      }}
                      className="rounded-none text-[12px] h-8 px-3 border-border hover:bg-muted cursor-pointer"
                    >
                      {t('common.edit', 'Chỉnh sửa')}
                    </Button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSendFeedback}
                  className="flex flex-col gap-3 flex-1 justify-between"
                >
                  <textarea
                    rows={3}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder={
                      isVi ? 'Nhập lời nhắn gửi cô giáo...' : 'Enter a message for the teacher...'
                    }
                    className="w-full p-3 border border-border bg-background text-[13px] text-foreground rounded-none focus:outline-none focus:border-primary resize-none flex-1 min-h-[85px]"
                  />
                  <div className="flex items-center justify-between pt-1">
                    {record.parentFeedback && isEditingFeedback && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFeedbackText(record.parentFeedback);
                          setIsEditingFeedback(false);
                        }}
                        className="rounded-none text-[12px] h-8 px-3 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {t('common.cancel', 'Hủy')}
                      </Button>
                    )}
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-none text-[12.5px] h-8.5 px-4 font-medium shadow-none cursor-pointer ml-auto"
                    >
                      {isSubmitting
                        ? isVi
                          ? 'Đang gửi...'
                          : 'Sending...'
                        : isVi
                          ? 'Gửi lời nhắn'
                          : 'Send feedback'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: ĐÁNH GIÁ HỌC KỲ (5 LĨNH VỰC BỘ GD&ĐT) */}
      {activeMode === 'semester' && (
        <div className="flex flex-col gap-4 animate-in fade-in duration-150">
          {semesterAssessments.length === 0 ? (
            <div className="border border-border bg-card p-8 text-center text-muted-foreground text-[13px] flex flex-col items-center justify-center gap-2 rounded-none">
              <span className="font-semibold text-foreground text-[14px]">
                {isVi
                  ? 'Kết quả học kỳ chưa được công bố'
                  : 'Semester assessment results not yet published'}
              </span>
              <p className="max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
                {isVi
                  ? 'Báo cáo tổng kết sẽ hiển thị khi giáo viên chủ nhiệm công bố chính thức.'
                  : 'The summary report will appear once officially published by the homeroom teacher.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {semesterAssessments.map((sa) => (
                <div
                  key={sa.id}
                  className="border border-border bg-card flex flex-col overflow-hidden rounded-none"
                >
                  <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-border bg-card flex-wrap gap-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-[13.5px] font-semibold text-foreground">
                        {sa.semesterLabel}
                      </span>
                      {sa.dateRangeLabel && (
                        <span className="text-[12px] font-mono text-muted-foreground">
                          {sa.dateRangeLabel}
                        </span>
                      )}
                      {sa.isPublished ? (
                        <span className="px-2 py-0.5 text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 rounded-none">
                          {isVi ? 'Đã công bố' : 'Published'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[11px] font-medium bg-muted text-muted-foreground rounded-none">
                          {sa.isStarted === false
                            ? isVi
                              ? 'Chưa bắt đầu'
                              : 'Not started'
                            : isVi
                              ? 'Chưa công bố'
                              : 'Not published'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-[12px] text-muted-foreground">
                      {sa.healthStatus && (
                        <span>
                          {isVi ? 'Sức khỏe: ' : 'Health: '}
                          <strong className="font-medium text-foreground">
                            {translateHealthStatus(sa.healthStatus, t)}
                          </strong>
                        </span>
                      )}
                      {sa.isPublished && (
                        <span>
                          {isVi ? 'Giáo viên: ' : 'Teacher: '}
                          <strong className="font-medium text-foreground">
                            {sa.evaluatorName}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 5 Domains Grid */}
                  {(sa.domains || []).length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-border border-b border-border">
                      {sa.domains.map((dom, dIdx) => (
                        <div
                          key={dIdx}
                          className="p-4 flex flex-col justify-between gap-2 bg-card rounded-none"
                        >
                          <span className="text-[12.5px] font-medium text-foreground leading-snug">
                            {dom.name}
                          </span>
                          <div className="flex items-center justify-between text-[11.5px]">
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                              {dom.rating}
                            </span>
                            <span className="font-mono font-semibold text-foreground">
                              {dom.score}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Semester Teacher Notes */}
                  <div className="px-4 sm:px-5 py-3.5 text-[13px] text-foreground leading-relaxed rounded-none">
                    {sa.teacherNotes ? (
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {isVi ? 'Nhận xét của giáo viên' : "Teacher's Remarks"}
                        </span>
                        <p className="italic text-foreground">“{sa.teacherNotes}”</p>
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-[12.5px]">
                        {sa.isStarted === false
                          ? isVi
                            ? 'Học kỳ chưa bắt đầu.'
                            : 'Semester has not started yet.'
                          : isVi
                            ? 'Chưa có nhận xét tổng kết.'
                            : 'No summary remarks yet.'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ParentGoodBehaviorPage;
