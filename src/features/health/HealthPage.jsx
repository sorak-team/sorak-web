import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft02Icon, ArrowRight02Icon, SidebarRightIcon } from '@hugeicons/core-free-icons';
import { healthApi } from './health.api';
import { TeacherTimetableGrid } from '@/shared/components/calendar/TeacherTimetableGrid';
import {
  WeekPickerCalendar,
  generateAcademicYearWeeks,
} from '@/shared/components/calendar/WeekPickerCalendar';
import { useAcademicYearStore } from '@/features/academic-years';
import { HealthMeasurementPanel } from './components/HealthMeasurementPanel';
import { useClassesStore, ClassHeaderNav } from '@/features/classes';
import { NotFoundPage } from '@/features/error';
import { ExcelActionsDropdown } from '@/components/ExcelActionsDropdown';
import { downloadBlob } from '@/shared/utils/download';
import { toast } from 'sonner';

export function HealthPage() {
  const { t, i18n } = useTranslation();
  const isVi = (i18n?.language || 'vi').startsWith('vi');
  const { id } = useParams();
  const classes = useClassesStore((state) => state.classes) || [];
  const attachedClassId = useClassesStore((state) => state.attachedClassId);
  const currentClass = classes.find((c) => c.id === id || c.publicId === id);
  const targetClassId = id || attachedClassId || '1';

  const academicYears = useAcademicYearStore((state) => state.academicYears);
  const selectedYearId = useAcademicYearStore((state) => state.selectedYearId);
  const currentAcademicYear = useMemo(() => {
    const classYearId = currentClass?.schoolYearId || currentClass?.school_year_id;
    return (
      (classYearId && academicYears.find((y) => String(y.id) === String(classYearId))) ||
      academicYears.find((y) => String(y.id) === String(selectedYearId)) ||
      academicYears.find((y) => y.active) ||
      academicYears[0] ||
      null
    );
  }, [academicYears, selectedYearId, currentClass]);

  const calendarWeeks = useMemo(() => {
    return generateAcademicYearWeeks(currentAcademicYear);
  }, [currentAcademicYear]);

  const [data, setData] = useState(null);
  const [slots, setSlots] = useState([]);
  const [students, setStudents] = useState([]);
  const [activeSlot, setActiveSlot] = useState(null);
  const [isCalendarOpen, setIsCalendarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      const blob = await healthApi.exportHealthExcel(targetClassId);
      const className = currentClass?.name || `Lop_${targetClassId}`;
      const safeName = className.replace(/\s+/g, '_');
      downloadBlob(blob, `So_Theo_Doi_Suc_Khoe_${safeName}.xlsx`);
      toast.success(
        isVi ? 'Đã xuất sổ theo dõi sức khỏe thành công' : 'Health logbook exported successfully',
      );
    } catch (err) {
      toast.error(isVi ? 'Lỗi khi xuất sổ theo dõi sức khỏe' : 'Failed to export health logbook', {
        description: err.message || (isVi ? 'Vui lòng thử lại sau.' : 'Please try again later.'),
      });
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const res = await healthApi.getHealthOverview(targetClassId);
        setData(res);
        setSlots(res.slots || []);
        setStudents(res.students || []);
      } catch (err) {
        console.warn('Failed to load health overview:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [targetClassId]);

  const handleSelectSlot = (slot) => {
    setActiveSlot(slot);
  };

  const handleClosePanel = () => {
    setActiveSlot(null);
  };

  if (id && /^\d+$/.test(String(id))) {
    return <NotFoundPage />;
  }

  if (id && !currentClass) {
    return (
      <div className="p-12 text-center text-muted-foreground select-none">
        <p className="text-[14px]">{t('common.loading', 'Đang tải thông tin lớp học...')}</p>
      </div>
    );
  }

  return (
    <div
      className="w-full flex-1 flex flex-col bg-background text-foreground select-none pb-6 h-full overflow-y-auto"
      data-node-id="4919:12545"
      data-name="Student Health & Growth Monitoring Page"
    >
      {/* 1. Page Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-b border-border bg-card/60 shrink-0">
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] font-semibold text-foreground tracking-tight">
            {t('health.title', 'Sức khỏe')}
          </h1>
          <p className="text-[12px] text-muted-foreground font-normal">
            {t(
              'health.subtitle',
              'Theo dõi sự phát triển thể chất, chiều cao, cân nặng và chỉ số BMI của học sinh',
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          {/* Week navigator (< Hôm nay >) */}
          <div className="flex items-center border border-border bg-background text-[13px] rounded-none">
            <button
              type="button"
              className="size-8 flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground border-r border-border transition-colors cursor-pointer"
              title={t('attendance.prevWeek', 'Tuần trước')}
            >
              <HugeiconsIcon icon={ArrowLeft02Icon} size={14} />
            </button>
            <button
              type="button"
              className="px-3.5 h-8 font-medium hover:bg-muted text-foreground border-r border-border transition-colors cursor-pointer text-[12.5px]"
            >
              {t('attendance.today', 'Hôm nay')}
            </button>
            <button
              type="button"
              className="size-8 flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              title={t('attendance.nextWeek', 'Tuần sau')}
            >
              <HugeiconsIcon icon={ArrowRight02Icon} size={14} />
            </button>
          </div>

          {/* Toggle Calendar right sidebar */}
          <button
            type="button"
            onClick={() => {
              if (activeSlot) {
                setActiveSlot(null);
              } else {
                setIsCalendarOpen(!isCalendarOpen);
              }
            }}
            className="size-8 flex items-center justify-center border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground rounded-none transition-colors cursor-pointer"
            title={t('attendance.toggleCalendar', 'Ẩn / Hiện bảng chọn tuần')}
          >
            <HugeiconsIcon icon={SidebarRightIcon} size={15} />
          </button>

          {/* Export Health Excel */}
          <ExcelActionsDropdown
            onExport={handleExportExcel}
            isExporting={isExporting}
            showImport={false}
          />
        </div>
      </div>

      {/* 2. Main Workspace: Timetable + Active Panel (Calendar or Health Measurement) */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Timetable Area */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col">
          <TeacherTimetableGrid
            title={t('attendance.thisWeekSchedule', 'Lịch dạy tuần này')}
            dateRange={data?.classInfo?.dateRange || '28/09/2026 – 04/10/2026'}
            days={data?.days}
            slots={slots}
            activeSlotId={activeSlot?.id}
            mode="health"
            onSelectSlot={handleSelectSlot}
          />
        </div>

        {/* Right Area: Either HealthMeasurementPanel or WeekPickerCalendar */}
        {activeSlot ? (
          <HealthMeasurementPanel
            classId={targetClassId}
            date={activeSlot?.date}
            slot={activeSlot}
            initialStudents={students}
            onClose={handleClosePanel}
            onSaveSuccess={(updated) => {
              setStudents(updated);
            }}
            onCleanSuccess={(resetStudents) => {
              setStudents(resetStudents);
            }}
          />
        ) : isCalendarOpen ? (
          <WeekPickerCalendar
            selectedWeek={calendarWeeks[0]?.id || 'w-1'}
            academicYear={currentAcademicYear}
            weeks={calendarWeeks}
            onSelectWeek={() => {}}
          />
        ) : null}
      </div>
    </div>
  );
}

export default HealthPage;
