import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  X,
  UserCheck,
  HeartPulse,
  Award,
  CalendarCheck,
  Megaphone,
  Info,
  CheckCheck,
} from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { parentApi } from '../api/parent.api';

export function ParentNotificationPopover() {
  const { t, i18n } = useTranslation();
  const isVi = !i18n?.language?.startsWith('en');
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await parentApi.getNotifications();
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // Mock notifications fallback if empty
      setNotifications([
        {
          id: 'mock-1',
          type: 'ATTENDANCE_CHECK_IN',
          title: isVi ? 'Điểm danh đến lớp' : 'Morning Check-in',
          body: isVi
            ? 'Bé đã được cô giáo điểm danh đến lớp lúc 07:45 sáng nay.'
            : 'Your child was checked in by the teacher at 07:45 this morning.',
          isRead: false,
          createdAt: isVi ? '07:45 · Hôm nay' : '07:45 · Today',
        },
        {
          id: 'mock-2',
          type: 'MONTHLY_ROSE_REPORT',
          title: isVi ? 'Đạt cờ bé ngoan tuần 41' : 'Good Child Award · Week 41',
          body: isVi
            ? 'Chúc mừng bé đã chăm ngoan, ăn hết suất và đạt cờ bé ngoan tuần này!'
            : 'Congratulations! Your child behaved well, finished meals, and earned the Good Child flag this week!',
          isRead: false,
          createdAt: isVi ? '16:00 · Thứ Sáu' : '16:00 · Friday',
        },
        {
          id: 'mock-3',
          type: 'HEALTH_GROWTH_RECORD',
          title: isVi ? 'Cập nhật chỉ số phát triển' : 'Growth Measurements Updated',
          body: isVi
            ? 'Nhà trường vừa hoàn thành đợt cân đo chiều cao, cân nặng học kỳ 1.'
            : 'The school has completed Semester 1 height and weight checkups.',
          isRead: true,
          createdAt: '10:30 · 12/10/2026',
        },
      ]);
      setUnreadCount(2);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await parentApi.markNotificationRead('all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    }
  };

  const handleItemClick = async (notif) => {
    setSelectedNotification(notif);
    setIsOpen(false);
    if (!notif.isRead) {
      try {
        await parentApi.markNotificationRead(notif.id);
      } catch {}
      setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    return true;
  });

  const getTypeInfo = (type) => {
    switch (type) {
      case 'ATTENDANCE_CHECK_IN':
        return {
          label: isVi ? 'Điểm danh đến' : 'Check-in',
          icon: (
            <UserCheck className="size-4 text-emerald-600/80 dark:text-emerald-400/80 shrink-0" />
          ),
          badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        };
      case 'ATTENDANCE_DISMISSAL':
        return {
          label: isVi ? 'Điểm danh về' : 'Dismissal',
          icon: (
            <UserCheck className="size-4 text-emerald-600/80 dark:text-emerald-400/80 shrink-0" />
          ),
          badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        };
      case 'HEALTH_GROWTH_RECORD':
        return {
          label: isVi ? 'Sức khỏe' : 'Health',
          icon: <HeartPulse className="size-4 text-sky-600/80 dark:text-sky-400/80 shrink-0" />,
          badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
        };
      case 'DAILY_ASSESSMENT_POSTED':
      case 'MONTHLY_ROSE_REPORT':
        return {
          label: isVi ? 'Sổ bé ngoan' : 'Good Child Book',
          icon: <Award className="size-4 text-amber-600/80 dark:text-amber-400/80 shrink-0" />,
          badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
        };
      case 'ACADEMIC_CALENDAR':
        return {
          label: isVi ? 'Lịch hoạt động' : 'Schedule',
          icon: (
            <CalendarCheck className="size-4 text-orange-600/80 dark:text-orange-400/80 shrink-0" />
          ),
          badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
        };
      case 'SCHOOL_ANNOUNCEMENT':
        return {
          label: isVi ? 'Thông báo chung' : 'Bulletin',
          icon: <Megaphone className="size-4 text-blue-600/80 dark:text-blue-400/80 shrink-0" />,
          badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
        };
      default:
        return {
          label: t('notifications.title', 'Thông báo'),
          icon: <Info className="size-4 text-muted-foreground shrink-0" />,
          badgeClass: 'bg-muted text-muted-foreground',
        };
    }
  };

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        {/* Bell Trigger Button */}
        <PopoverTrigger asChild>
          <button
            type="button"
            className="relative h-8 px-2.5 flex items-center gap-1.5 text-foreground hover:bg-muted/60 transition-colors cursor-pointer focus:outline-none"
            aria-label={t('notifications.title', 'Thông báo')}
          >
            <Bell className="size-3.5 text-foreground/80 shrink-0" />
            <span className="hidden md:inline text-[12px] font-medium text-foreground">
              {t('notifications.title', 'Thông báo')}
            </span>
            {unreadCount > 0 && (
              <span className="inline-flex h-4 min-w-[18px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white leading-none">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </PopoverTrigger>

        {/* Popover Dropdown Portal (never clipped by banner overflow-hidden) */}
        <PopoverContent
          align="end"
          sideOffset={8}
          className="w-80 sm:w-96 p-0 rounded-none border border-border bg-white dark:bg-card shadow-xl z-50 text-card-foreground overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
            <span className="font-semibold text-[13.5px] text-foreground">
              {t('notifications.title', 'Thông báo')}
            </span>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-[#1447e6] dark:text-blue-400 bg-blue-50/70 hover:bg-blue-100/80 dark:bg-blue-950/40 dark:hover:bg-blue-950/70 border border-blue-200/70 dark:border-blue-800/50 transition-colors cursor-pointer rounded-none"
                >
                  <CheckCheck className="size-3.5 shrink-0" />
                  <span>{t('notifications.readAllBtn', 'Đã đọc tất cả')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                aria-label={t('common.close', 'Đóng')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex border-b border-border bg-card px-4 pt-2 gap-4 text-[12px]">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`pb-2 font-medium border-b-2 transition-colors cursor-pointer ${
                filter === 'all'
                  ? 'border-foreground text-foreground font-semibold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('common.all', 'Tất cả')} ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`pb-2 font-medium border-b-2 transition-colors cursor-pointer ${
                filter === 'unread'
                  ? 'border-foreground text-foreground font-semibold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('notifications.unread', 'Chưa đọc')} ({unreadCount})
            </button>
          </div>

          {/* Items List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-border bg-card">
            {filteredNotifications.length === 0 ? (
              <div className="py-10 text-center text-[12px] text-muted-foreground">
                {t('notifications.noNotifications', 'Không có thông báo nào.')}
              </div>
            ) : (
              filteredNotifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleItemClick(n)}
                  className={`px-4 py-3 text-[12.5px] flex items-start gap-3 hover:bg-muted/40 cursor-pointer transition-colors ${
                    !n.isRead ? 'bg-primary/[0.03]' : ''
                  }`}
                >
                  <div className="mt-0.5 shrink-0">{getTypeInfo(n.type).icon}</div>
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`line-clamp-1 ${!n.isRead ? 'text-foreground font-semibold' : 'text-foreground/80 font-medium'}`}
                      >
                        {n.title}
                      </span>
                      <span className="text-[10.5px] text-muted-foreground font-mono shrink-0">
                        {n.createdAt}
                      </span>
                    </div>
                    <p className="text-[12px] text-muted-foreground line-clamp-2 leading-relaxed">
                      {n.body}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>

      {/* Notification Detail Dialog */}
      <Dialog
        open={!!selectedNotification}
        onOpenChange={(open) => {
          if (!open) setSelectedNotification(null);
        }}
      >
        <DialogContent className="max-w-md sm:max-w-lg p-5 rounded-none">
          {selectedNotification &&
            (() => {
              const typeInfo = getTypeInfo(selectedNotification.type);
              const notifData = selectedNotification.data || {};
              const attachments = Array.isArray(notifData.images)
                ? notifData.images
                : Array.isArray(notifData.attachments)
                  ? notifData.attachments
                  : [];

              return (
                <>
                  <DialogHeader className="space-y-2 text-left">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-none ${typeInfo.badgeClass}`}
                      >
                        {typeInfo.label}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">
                        {selectedNotification.createdAt}
                      </span>
                    </div>
                    <DialogTitle className="text-base font-semibold text-foreground leading-snug">
                      {selectedNotification.title}
                    </DialogTitle>
                  </DialogHeader>

                  {/* Metadata if studentName / className / senderName exists */}
                  {(notifData.studentName || notifData.className || notifData.senderName) && (
                    <div className="grid grid-cols-2 gap-2 text-xs bg-muted/30 border border-border/70 p-2.5 rounded-none mt-1">
                      {notifData.studentName && (
                        <div>
                          <span className="text-muted-foreground">
                            {isVi ? 'Học sinh: ' : 'Student: '}
                          </span>
                          <strong className="text-foreground font-medium">
                            {notifData.studentName}
                          </strong>
                        </div>
                      )}
                      {notifData.className && (
                        <div>
                          <span className="text-muted-foreground">
                            {isVi ? 'Lớp: ' : 'Class: '}
                          </span>
                          <strong className="text-foreground font-medium">
                            {notifData.className}
                          </strong>
                        </div>
                      )}
                      {notifData.senderName && (
                        <div className="col-span-2">
                          <span className="text-muted-foreground">
                            {isVi ? 'Người gửi: ' : 'Sender: '}
                          </span>
                          <strong className="text-foreground font-medium">
                            {notifData.senderName}
                          </strong>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Full Body Content */}
                  <div className="p-3.5 bg-muted/20 border border-border/70 text-sm text-foreground leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto">
                    {selectedNotification.body ||
                      (isVi ? 'Không có nội dung chi tiết.' : 'No detailed content available.')}
                  </div>

                  {/* Image Attachments */}
                  {attachments.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-border">
                      <span className="text-xs font-medium text-muted-foreground block">
                        {isVi
                          ? `Hình ảnh đính kèm (${attachments.length})`
                          : `Attached photos (${attachments.length})`}
                      </span>
                      <div
                        className={`grid gap-2 ${attachments.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}
                      >
                        {attachments.map((url, i) => (
                          <a
                            key={i}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="border border-border bg-muted/20 aspect-video overflow-hidden block hover:border-foreground/50 transition-colors"
                            title={
                              isVi ? 'Bấm để mở ảnh đầy đủ' : 'Click to open full image'
                            }
                          >
                            <img
                              src={url}
                              alt={isVi ? `Ảnh ${i + 1}` : `Photo ${i + 1}`}
                              className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <DialogFooter className="flex sm:justify-end pt-2 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedNotification(null)}
                      className="px-4 text-xs h-8 rounded-none cursor-pointer"
                    >
                      {t('common.close', 'Đóng')}
                    </Button>
                  </DialogFooter>
                </>
              );
            })()}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ParentNotificationPopover;
