import React from 'react';
import { useTranslation } from 'react-i18next';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Search01Icon,
  FilterHorizontalIcon,
  CheckmarkSquare02Icon,
  Cancel01Icon,
} from '@hugeicons/core-free-icons';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/shared/lib/utils';

export const DEFAULT_ATTENDANCE_FILTERS = {
  search: '',
  status: 'ALL',
  dateFrom: '',
  dateTo: '',
};

export const DEFAULT_ASSESSMENT_FILTERS = {
  search: '',
  status: 'ALL',
  routineSlot: 'ALL',
  dateFrom: '',
  dateTo: '',
};

/**
 * Filter attendance history records by keyword, status, and date range.
 */
export function filterAttendanceHistory(history = [], filters = DEFAULT_ATTENDANCE_FILTERS) {
  const q = (filters.search || '').trim().toLowerCase();
  return history.filter((att) => {
    if (filters.status && filters.status !== 'ALL' && att.status !== filters.status) {
      return false;
    }
    if (filters.dateFrom && att.date && att.date < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && att.date && att.date > filters.dateTo) {
      return false;
    }
    if (q) {
      const haystack = [
        att.dateFormatted,
        att.dayName,
        att.className,
        att.pickupPerson,
        att.pickupRelationship,
        att.notes,
        att.pickupNote,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Filter daily assessment history records by keyword, result status, routine slot, and date range.
 */
export function filterAssessmentHistory(history = [], filters = DEFAULT_ASSESSMENT_FILTERS) {
  const q = (filters.search || '').trim().toLowerCase();
  return history.filter((ass) => {
    if (filters.status && filters.status !== 'ALL' && ass.status !== filters.status) {
      return false;
    }
    if (
      filters.routineSlot &&
      filters.routineSlot !== 'ALL' &&
      ass.routineSlotLabel !== filters.routineSlot
    ) {
      return false;
    }
    if (filters.dateFrom && ass.date && ass.date < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && ass.date && ass.date > filters.dateTo) {
      return false;
    }
    if (q) {
      const haystack = [
        ass.dateFormatted,
        ass.routineSlotLabel,
        ass.activityTitle,
        ass.notes,
        ass.evaluatorName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Slice an array for the requested page and pageSize.
 */
export function paginateItems(items = [], currentPage = 1, pageSize = 10) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    safePage,
    totalPages,
    items: items.slice(start, start + pageSize),
  };
}

export function AttendanceFilterBar({ totalCount = 0, filters, onChange, onReset }) {
  const { t } = useTranslation();
  const isDropdownFiltered =
    filters.status !== 'ALL' || Boolean(filters.dateFrom) || Boolean(filters.dateTo);
  const hasAnyFilter = Boolean(filters.search) || isDropdownFiltered;

  const statusOptions = [
    { key: 'ALL', label: t('studentReport.allStatuses', 'Tất cả trạng thái') },
    { key: 'PRESENT', label: t('studentReport.statusPresent', 'Có mặt') },
    { key: 'EXCUSED_ABSENCE', label: t('studentReport.statusExcused', 'Nghỉ có phép') },
    { key: 'UNEXCUSED_ABSENCE', label: t('studentReport.statusUnexcused', 'Nghỉ không phép') },
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <h3 className="text-[15px] font-semibold text-foreground">
          {t('studentReport.tabAttendance', 'Lịch sử Điểm danh')}
        </h3>
        <span className="text-[12px] text-muted-foreground font-normal">
          {totalCount} {t('studentReport.attendanceRecordsLabel', 'buổi')}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
        <div className="relative w-full sm:w-[260px] h-8">
          <HugeiconsIcon
            icon={Search01Icon}
            size={15}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <Input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder={t('studentReport.searchAttendance', 'Tìm ngày, lớp, người đón...')}
            className="h-8 pl-8 pr-2.5 text-[13px] bg-background border-border rounded-none shadow-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                'size-8 bg-background border border-border text-foreground hover:bg-muted/50 rounded-none flex items-center justify-center transition-colors cursor-pointer select-none shrink-0',
                isDropdownFiltered && 'border-primary text-primary bg-primary/5',
              )}
              title={t('student.filter', 'Lọc')}
            >
              <HugeiconsIcon icon={FilterHorizontalIcon} size={16} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-60 p-1.5 rounded-none border border-border bg-card shadow-xl z-50 text-foreground"
          >
            <DropdownMenuLabel className="px-2 py-1 text-[12px] font-medium text-muted-foreground">
              {t('studentReport.colAttendanceStatus', 'Trạng thái')}
            </DropdownMenuLabel>
            {statusOptions.map((item) => (
              <DropdownMenuItem
                key={item.key}
                onClick={() => onChange({ ...filters, status: item.key })}
                className="flex items-center justify-between h-8 px-2 text-[13px] cursor-pointer rounded-none hover:bg-muted/60"
              >
                <span>{item.label}</span>
                {filters.status === item.key && (
                  <HugeiconsIcon
                    icon={CheckmarkSquare02Icon}
                    size={14}
                    className="text-primary shrink-0"
                  />
                )}
              </DropdownMenuItem>
            ))}

            <DropdownMenuSeparator className="my-1.5 bg-border/60" />

            <DropdownMenuLabel className="px-2 py-1 text-[12px] font-medium text-muted-foreground">
              {t('common.dateRange', 'Khoảng thời gian')}
            </DropdownMenuLabel>
            <div
              className="px-2 py-1.5 space-y-2"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="text-muted-foreground shrink-0">{t('common.fromDate', 'Từ')}</span>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => onChange({ ...filters, dateFrom: e.target.value })}
                  className="h-7 px-2 text-[12px] bg-background border border-border rounded-none text-foreground focus:outline-none focus:border-primary w-[150px]"
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="text-muted-foreground shrink-0">{t('common.toDate', 'Đến')}</span>
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => onChange({ ...filters, dateTo: e.target.value })}
                  className="h-7 px-2 text-[12px] bg-background border border-border rounded-none text-foreground focus:outline-none focus:border-primary w-[150px]"
                />
              </div>
            </div>

            {isDropdownFiltered && (
              <>
                <DropdownMenuSeparator className="my-1.5 bg-border/60" />
                <DropdownMenuItem
                  onClick={onReset}
                  className="flex items-center justify-center h-8 px-2 text-[12.5px] font-medium text-rose-600 dark:text-rose-400 cursor-pointer rounded-none hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  {t('common.clearFilter', 'Đặt lại bộ lọc')}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {hasAnyFilter && (
          <button
            type="button"
            onClick={onReset}
            className="h-8 px-2.5 text-[12.5px] border border-border bg-background hover:bg-muted/50 text-muted-foreground hover:text-foreground rounded-none flex items-center gap-1 cursor-pointer transition-colors shrink-0"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={13} />
            <span>{t('common.clearFilter', 'Xóa lọc')}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function AssessmentFilterBar({
  totalCount = 0,
  filters,
  routineSlots = [],
  onChange,
  onReset,
}) {
  const { t } = useTranslation();
  const isDropdownFiltered =
    filters.status !== 'ALL' ||
    filters.routineSlot !== 'ALL' ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo);
  const hasAnyFilter = Boolean(filters.search) || isDropdownFiltered;

  const resultOptions = [
    { key: 'ALL', label: t('studentReport.allResults', 'Tất cả kết quả') },
    { key: 'ACHIEVED', label: t('studentReport.resultAchieved', 'Đạt yêu cầu') },
    { key: 'OUTSTANDING', label: t('studentReport.resultOutstanding', 'Vượt trội') },
    { key: 'NOT_ACHIEVED', label: t('studentReport.resultNeedsPractice', 'Cần rèn luyện') },
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <h3 className="text-[15px] font-semibold text-foreground">
          {t('studentReport.tabAssessments', 'Đánh giá Hoạt động')}
        </h3>
        <span className="text-[12px] text-muted-foreground font-normal">
          {totalCount} {t('studentReport.assessmentRecordsLabel', 'tiết')}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
        <div className="relative w-full sm:w-[260px] h-8">
          <HugeiconsIcon
            icon={Search01Icon}
            size={15}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <Input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder={t(
              'studentReport.searchAssessments',
              'Tìm hoạt động, nhận xét, giáo viên...',
            )}
            className="h-8 pl-8 pr-2.5 text-[13px] bg-background border-border rounded-none shadow-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                'size-8 bg-background border border-border text-foreground hover:bg-muted/50 rounded-none flex items-center justify-center transition-colors cursor-pointer select-none shrink-0',
                isDropdownFiltered && 'border-primary text-primary bg-primary/5',
              )}
              title={t('student.filter', 'Lọc')}
            >
              <HugeiconsIcon icon={FilterHorizontalIcon} size={16} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-64 p-1.5 rounded-none border border-border bg-card shadow-xl z-50 text-foreground max-h-[420px] overflow-y-auto"
          >
            <DropdownMenuLabel className="px-2 py-1 text-[12px] font-medium text-muted-foreground">
              {t('studentReport.colResult', 'Kết quả')}
            </DropdownMenuLabel>
            {resultOptions.map((item) => (
              <DropdownMenuItem
                key={item.key}
                onClick={() => onChange({ ...filters, status: item.key })}
                className="flex items-center justify-between h-8 px-2 text-[13px] cursor-pointer rounded-none hover:bg-muted/60"
              >
                <span>{item.label}</span>
                {filters.status === item.key && (
                  <HugeiconsIcon
                    icon={CheckmarkSquare02Icon}
                    size={14}
                    className="text-primary shrink-0"
                  />
                )}
              </DropdownMenuItem>
            ))}

            {routineSlots.length > 0 && (
              <>
                <DropdownMenuSeparator className="my-1.5 bg-border/60" />
                <DropdownMenuLabel className="px-2 py-1 text-[12px] font-medium text-muted-foreground">
                  {t('studentReport.colTimeSlot', 'Khung giờ')}
                </DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => onChange({ ...filters, routineSlot: 'ALL' })}
                  className="flex items-center justify-between h-8 px-2 text-[13px] cursor-pointer rounded-none hover:bg-muted/60"
                >
                  <span>{t('studentReport.allTimeSlots', 'Tất cả khung giờ')}</span>
                  {filters.routineSlot === 'ALL' && (
                    <HugeiconsIcon
                      icon={CheckmarkSquare02Icon}
                      size={14}
                      className="text-primary shrink-0"
                    />
                  )}
                </DropdownMenuItem>
                {routineSlots.map((slot) => (
                  <DropdownMenuItem
                    key={slot}
                    onClick={() => onChange({ ...filters, routineSlot: slot })}
                    className="flex items-center justify-between h-8 px-2 text-[13px] cursor-pointer rounded-none hover:bg-muted/60"
                  >
                    <span className="truncate">{slot}</span>
                    {filters.routineSlot === slot && (
                      <HugeiconsIcon
                        icon={CheckmarkSquare02Icon}
                        size={14}
                        className="text-primary shrink-0"
                      />
                    )}
                  </DropdownMenuItem>
                ))}
              </>
            )}

            <DropdownMenuSeparator className="my-1.5 bg-border/60" />

            <DropdownMenuLabel className="px-2 py-1 text-[12px] font-medium text-muted-foreground">
              {t('common.dateRange', 'Khoảng thời gian')}
            </DropdownMenuLabel>
            <div
              className="px-2 py-1.5 space-y-2"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="text-muted-foreground shrink-0">{t('common.fromDate', 'Từ')}</span>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => onChange({ ...filters, dateFrom: e.target.value })}
                  className="h-7 px-2 text-[12px] bg-background border border-border rounded-none text-foreground focus:outline-none focus:border-primary w-[155px]"
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="text-muted-foreground shrink-0">{t('common.toDate', 'Đến')}</span>
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => onChange({ ...filters, dateTo: e.target.value })}
                  className="h-7 px-2 text-[12px] bg-background border border-border rounded-none text-foreground focus:outline-none focus:border-primary w-[155px]"
                />
              </div>
            </div>

            {isDropdownFiltered && (
              <>
                <DropdownMenuSeparator className="my-1.5 bg-border/60" />
                <DropdownMenuItem
                  onClick={onReset}
                  className="flex items-center justify-center h-8 px-2 text-[12.5px] font-medium text-rose-600 dark:text-rose-400 cursor-pointer rounded-none hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  {t('common.clearFilter', 'Đặt lại bộ lọc')}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {hasAnyFilter && (
          <button
            type="button"
            onClick={onReset}
            className="h-8 px-2.5 text-[12.5px] border border-border bg-background hover:bg-muted/50 text-muted-foreground hover:text-foreground rounded-none flex items-center gap-1 cursor-pointer transition-colors shrink-0"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={13} />
            <span>{t('common.clearFilter', 'Xóa lọc')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
