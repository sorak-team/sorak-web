import React from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

export function ParentActivitySheet({
  isOpen,
  onClose,
  studentName = '',
  timeline = [],
  todayAttendance = null,
  healthSnapshot = null,
}) {
  const { t, i18n } = useTranslation();
  const isVi = !i18n?.language?.startsWith('en');
  if (!isOpen) return null;
  const displayStudentName = studentName || (isVi ? 'Bé' : 'Student');

  const formatAttendanceSummary = () => {
    if (!todayAttendance || todayAttendance.status === 'NOT_YET') {
      return { text: isVi ? 'Chưa điểm danh' : 'Not checked in', tone: 'text-muted-foreground' };
    }
    if (todayAttendance.status === 'PRESENT') {
      return {
        text: todayAttendance.checkInTime
          ? isVi
            ? `Đã đến · ${todayAttendance.checkInTime}`
            : `Arrived · ${todayAttendance.checkInTime}`
          : isVi
            ? 'Đã đến lớp'
            : 'Checked in',
        tone: 'text-[#1447e6] dark:text-blue-400',
      };
    }
    if (todayAttendance.status === 'EXCUSED_ABSENCE') {
      return {
        text: isVi ? 'Nghỉ có phép' : 'Excused absence',
        tone: 'text-amber-700 dark:text-amber-400',
      };
    }
    if (todayAttendance.status === 'UNEXCUSED_ABSENCE') {
      return {
        text: isVi ? 'Nghỉ không phép' : 'Unexcused absence',
        tone: 'text-rose-700 dark:text-rose-400',
      };
    }
    return {
      text: todayAttendance.statusLabel || (isVi ? 'Chưa điểm danh' : 'Not checked in'),
      tone: 'text-muted-foreground',
    };
  };

  const formatPickupSummary = () => {
    if (
      todayAttendance?.status === 'EXCUSED_ABSENCE' ||
      todayAttendance?.status === 'UNEXCUSED_ABSENCE'
    ) {
      return { text: '—', tone: 'text-muted-foreground' };
    }
    if (todayAttendance?.checkOutTime || todayAttendance?.pickupPersonName) {
      const who = todayAttendance.pickupPersonName || (isVi ? 'Đã đón' : 'Picked up');
      const rel = todayAttendance.pickupRelationship
        ? ` (${todayAttendance.pickupRelationship})`
        : '';
      const time = todayAttendance.checkOutTime ? ` · ${todayAttendance.checkOutTime}` : '';
      return {
        text: `${who}${rel}${time}`,
        tone: 'text-emerald-700 dark:text-emerald-400',
      };
    }
    return { text: isVi ? 'Chưa đón' : 'Not picked up', tone: 'text-muted-foreground' };
  };

  const formatHealthSummary = () => {
    if (!healthSnapshot?.isRecorded || !healthSnapshot?.assessmentDate) {
      return {
        text: isVi ? 'Chưa đo hôm nay' : 'Not measured today',
        tone: 'text-muted-foreground',
      };
    }
    const now = new Date();
    const todayVN = now.toLocaleDateString('vi-VN');
    const pad = (n) => String(n).padStart(2, '0');
    const todayPadded = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
    const isMeasuredToday =
      healthSnapshot.assessmentDate === todayVN || healthSnapshot.assessmentDate === todayPadded;

    if (isMeasuredToday) {
      const metrics = [
        healthSnapshot.height ? `${healthSnapshot.height} cm` : null,
        healthSnapshot.weight ? `${healthSnapshot.weight} kg` : null,
      ]
        .filter(Boolean)
        .join(' · ');
      return {
        text: metrics
          ? isVi
            ? `Đã đo (${metrics})`
            : `Measured (${metrics})`
          : isVi
            ? 'Đã đo hôm nay'
            : 'Measured today',
        tone: 'text-emerald-700 dark:text-emerald-400',
      };
    }
    return {
      text: isVi ? 'Chưa đo hôm nay' : 'Not measured today',
      tone: 'text-muted-foreground',
    };
  };

  const attendanceInfo = formatAttendanceSummary();
  const pickupInfo = formatPickupSummary();
  const healthInfo = formatHealthSummary();

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const todayFormatted = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;

  const defaultTimeline = [
    {
      time: '07:00 – 08:00',
      title: isVi ? 'Đón trẻ & Thể dục sáng' : 'Arrival & Morning Exercise',
      description: isVi
        ? 'Đón bé tại lớp, kiểm tra thân nhiệt và tập thể dục buổi sáng cùng bạn.'
        : 'Welcome child at classroom, check temperature, and do morning exercises with peers.',
      isDone: true,
      badge: isVi ? 'Hoàn thành' : 'Completed',
    },
    {
      time: '08:30 – 09:30',
      title: isVi
        ? 'Hoạt động học có chủ đích: Làm quen toán học'
        : 'Directed Learning: Early Mathematics',
      description: isVi
        ? 'Nhận biết hình vuông, hình tròn, hình tam giác qua trò chơi ghép hình và xếp khối.'
        : 'Identify squares, circles, and triangles through puzzle matching and block-building games.',
      objective: isVi
        ? 'Nhận biết đúng 3 hình cơ bản và gọi tên đồ vật tương ứng.'
        : 'Correctly recognize 3 basic shapes and name corresponding objects.',
      isDone: true,
      badge: isVi ? 'Đạt mục tiêu' : 'Goal Met',
    },
    {
      time: '09:30 – 10:30',
      title: isVi ? 'Hoạt động chơi ở các góc' : 'Corner Play Activities',
      description: isVi
        ? 'Chơi góc phân vai và lắp ráp cùng nhóm bạn.'
        : 'Role-play and construction corner activities with classmates.',
      isDone: true,
      badge: isVi ? 'Hoàn thành' : 'Completed',
    },
    {
      time: '10:30 – 11:15',
      title: isVi
        ? 'Chơi ngoài trời & Khám phá thiên nhiên'
        : 'Outdoor Play & Nature Discovery',
      description: isVi
        ? 'Quan sát vườn cây và tham gia trò chơi vận động ngoài trời.'
        : 'Observe the school garden and participate in outdoor motor games.',
      isDone: true,
      badge: isVi ? 'Hoàn thành' : 'Completed',
    },
    {
      time: '11:30 – 14:00',
      title: isVi ? 'Vệ sinh, Ăn trưa & Ngủ trưa' : 'Hygiene, Lunch & Afternoon Nap',
      description: isVi
        ? 'Rửa tay trước khi ăn, tự xúc ăn hết suất và ngủ trưa đúng giờ.'
        : 'Wash hands before meals, finish lunch independently, and nap on schedule.',
      isDone: true,
      badge: isVi ? 'Ăn hết suất' : 'Finished Meal',
    },
    {
      time: '14:30 – 15:30',
      title: isVi
        ? 'Bữa phụ chiều & Sinh hoạt văn nghệ'
        : 'Afternoon Snack & Music Activities',
      description: isVi
        ? 'Ăn bữa phụ chiều, ôn tập bài hát và rèn kỹ năng tự phục vụ.'
        : 'Have afternoon snack, practice songs, and reinforce self-care skills.',
      isDone: false,
      badge: isVi ? 'Đang diễn ra' : 'In Progress',
    },
    {
      time: '16:30 – 17:30',
      title: isVi ? 'Trả trẻ & Trao đổi phụ huynh' : 'Dismissal & Parent Handover',
      description: isVi
        ? 'Thu dọn đồ dùng cá nhân, bàn giao bé cho gia đình hoặc người được ủy quyền.'
        : 'Pack personal belongings and hand over child to family or authorized guardian.',
      isDone: false,
      badge: isVi ? 'Sắp diễn ra' : 'Upcoming',
    },
  ];

  const items = timeline && timeline.length > 0 ? timeline : defaultTimeline;

  return (
    <div className="fixed inset-0 z-50 flex justify-end select-none">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-md bg-card text-card-foreground shadow-2xl flex flex-col h-full border-l border-border z-10 animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-border bg-card">
          <div>
            <h2 className="text-[15px] font-semibold text-foreground">
              {t('parent.schedule.activitySheetTitle', 'Nhật ký hoạt động hôm nay')}
            </h2>
            <p className="text-[12px] text-muted-foreground mt-0.5 font-mono">
              {todayFormatted} · <span className="font-sans">{displayStudentName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title={t('common.close', 'Đóng')}
            className="size-7 flex items-center justify-center rounded-none hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Today's Status Summary Strip */}
        <div className="grid grid-cols-3 divide-x divide-border border-b border-border bg-muted/10 text-[12px]">
          <div className="px-5 py-3">
            <span className="text-[11px] text-muted-foreground block">
              {isVi ? 'Điểm danh' : 'Attendance'}
            </span>
            <span
              className={`font-medium mt-0.5 block truncate ${attendanceInfo.tone}`}
              title={attendanceInfo.text}
            >
              {attendanceInfo.text}
            </span>
          </div>
          <div className="px-4 py-3">
            <span className="text-[11px] text-muted-foreground block">
              {isVi ? 'Đón trẻ' : 'Pickup'}
            </span>
            <span
              className={`font-medium mt-0.5 block truncate ${pickupInfo.tone}`}
              title={pickupInfo.text}
            >
              {pickupInfo.text}
            </span>
          </div>
          <div className="px-4 py-3">
            <span className="text-[11px] text-muted-foreground block">
              {isVi ? 'Sức khỏe' : 'Health'}
            </span>
            <span
              className={`font-medium mt-0.5 block truncate ${healthInfo.tone}`}
              title={healthInfo.text}
            >
              {healthInfo.text}
            </span>
          </div>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto divide-y divide-border">
          {items.map((slot, idx) => {
            const isPositive =
              slot.badge === 'Hoàn thành' ||
              slot.badge === 'Đạt mục tiêu' ||
              slot.badge === 'Ăn hết suất' ||
              slot.badge === 'Xuất sắc' ||
              slot.badge === 'Completed' ||
              slot.badge === 'Goal Met' ||
              slot.badge === 'Finished Meal' ||
              slot.badge === 'Excellent';
            const isActive = slot.badge === 'Đang diễn ra' || slot.badge === 'In Progress';

            return (
              <div key={slot.id || idx} className="px-5 py-3.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-mono text-muted-foreground">{slot.time}</span>
                  {slot.badge && (
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-none ${
                        isPositive
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : isActive
                            ? 'bg-primary/10 text-primary'
                            : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {slot.badge}
                    </span>
                  )}
                </div>

                <h3 className="text-[13.5px] font-semibold text-foreground leading-snug">
                  {slot.title}
                </h3>

                <p className="text-[12.5px] text-muted-foreground leading-relaxed">
                  {slot.description}
                </p>

                {slot.objective && (
                  <p className="text-[12px] text-foreground/80 mt-0.5">
                    <span className="text-muted-foreground">
                      {isVi ? 'Mục tiêu: ' : 'Goal: '}
                    </span>
                    {slot.objective}
                  </p>
                )}

                {slot.notes && (
                  <p className="text-[12px] text-foreground border-l-2 border-primary pl-2.5 mt-1">
                    <span className="text-muted-foreground">
                      {isVi ? 'Nhận xét: ' : 'Note: '}
                    </span>
                    {slot.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-border bg-card flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 text-[12.5px] rounded-none border border-border bg-background font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            {t('common.close', 'Đóng')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ParentActivitySheet;
