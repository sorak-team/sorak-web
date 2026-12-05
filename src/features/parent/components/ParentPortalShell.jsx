import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Home,
  FileCheck2,
  UserSquare2,
  Award,
  Search,
  Menu,
  X,
  ChevronDown,
  UserPlus,
  LogOut,
  Check,
  Clock,
  ShieldCheck,
  Heart,
  Calendar,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/auth.store';
import { toast } from 'sonner';
import { RequirePasswordChangeModal, LogoutDialog } from '@/features/auth';
import { getStudentAvatarUrl } from '@/features/students/students.store';
import { parentApi } from '../api/parent.api';
import { ParentChildHero } from './ParentChildHero';
import { ParentActivitySheet } from './ParentActivitySheet';
import { LinkChildModal } from './LinkChildModal';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { cn } from '@/shared/lib/utils';

export function ParentPortalShell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);

  // Authentication & Role Guard: Reject unauthenticated or non-parent access
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== 'PARENT_PH') {
    return <Navigate to="/classes" replace />;
  }

  const linkedAccounts = useAuthStore((state) => state.linkedAccounts) || [];
  const loggedOutChildKeys = useAuthStore((state) => state.loggedOutChildKeys) || [];
  const switchAccount = useAuthStore((state) => state.switchAccount);
  const addLinkedAccount = useAuthStore((state) => state.addLinkedAccount);
  const removeLinkedAccount = useAuthStore((state) => state.removeLinkedAccount);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isActivitySheetOpen, setIsActivitySheetOpen] = useState(false);
  const [isLinkChildModalOpen, setIsLinkChildModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [homeData, setHomeData] = useState(null);
  const [selectedClassId, setSelectedClassId] = useState(() => {
    return new URLSearchParams(window.location.search).get('classId') || null;
  });

  const fetchHomeData = async (classId) => {
    try {
      const res = await parentApi.getHome(classId ? { classId } : {});
      setHomeData(res);
      if (res?.selectedClassId && !classId) {
        setSelectedClassId(res.selectedClassId);
      }
    } catch (err) {
      console.error('Failed to load parent home data in shell:', err);
    }
  };

  useEffect(() => {
    fetchHomeData(selectedClassId);
  }, [selectedClassId]);

  const handleSwitchClass = (newClassId) => {
    setSelectedClassId(newClassId);
    const params = new URLSearchParams(window.location.search);
    if (newClassId) {
      params.set('classId', newClassId);
    } else {
      params.delete('classId');
    }
    const newPath = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
    navigate(newPath, { replace: true });
  };

  // Active child info from user object & API
  const activeStudent = user?.student || {
    fullName: user?.fullName || user?.name || 'Nguyễn Minh An',
    studentCode: user?.identifier || 'HS26001',
    className: 'Mầm 1',
    avatarUrl: user?.avatarUrl || null,
  };

  const heroStudent = homeData?.student || {
    fullName: activeStudent.fullName || 'Nguyễn Minh An',
    code: activeStudent.studentCode || 'HS26001',
    studentCode: activeStudent.studentCode || 'HS26001',
    age: '3 tuổi',
    avatarUrl: activeStudent.avatarUrl,
  };

  const homeroomClass = homeData?.homeroomClass || {
    name: activeStudent.className || 'Mầm 1',
    roomNumber: 'Phòng 101',
    schoolYear: '2026–2027',
  };

  const primaryTeacher = homeData?.primaryTeacher || null;

  // 4 Tabs:
  // 1. Thời khoá biểu (Bảng thời khóa biểu tuần ưu tiên + Tích hợp điểm danh sáng, đánh giá tiết học & đón trẻ chiều)
  // 2. Sổ bé ngoan (Phiếu bé ngoan tuần, tổng kết tháng & sổ liên lạc, đánh giá học kỳ 5 lĩnh vực)
  // 3. Sức khoẻ (Chỉ số thể chất, dinh dưỡng, BMI chuẩn WHO & lịch sử khám sức khỏe)
  // 4. Hồ sơ học sinh (Hồ sơ học vụ + Quản lý ủy thác đón học sinh)
  const portalTabs = [
    {
      id: 'schedule',
      label: t('parent.tabs.schedule', 'Thời khoá biểu'),
      to: '/parent',
      exact: true,
    },
    {
      id: 'behavior',
      label: t('parent.tabs.behavior', 'Sổ bé ngoan'),
      to: '/parent/good-behavior',
    },
    { id: 'health', label: t('parent.tabs.health', 'Sức khoẻ'), to: '/parent/health' },
    { id: 'profile', label: t('parent.tabs.profile', 'Hồ sơ học sinh'), to: '/parent/profile' },
  ];

  const navLinks = [
    {
      to: '/parent',
      label: t('parent.tabs.schedule', 'Thời khoá biểu'),
      icon: Calendar,
      exact: true,
    },
    {
      to: '/parent/good-behavior',
      label: t('parent.tabs.behavior', 'Sổ bé ngoan'),
      icon: Award,
    },
    {
      to: '/parent/health',
      label: t('parent.tabs.health', 'Sức khoẻ'),
      icon: Heart,
    },
    {
      to: '/parent/profile',
      label: t('parent.tabs.profile', 'Hồ sơ học sinh'),
      icon: UserSquare2,
    },
  ];

  const handleSwitchChild = async (targetUser) => {
    if (!targetUser) return;
    const studentCode =
      targetUser.student?.studentCode || targetUser.student?.code || targetUser.identifier;
    const studentId = targetUser.student?.id || targetUser.id;
    const accountId = targetUser.id;

    // 1. If clicking on current child, do nothing
    const currentCode =
      heroStudent?.studentCode ||
      heroStudent?.code ||
      user?.student?.studentCode ||
      user?.identifier;
    const currentId = heroStudent?.id || user?.student?.id;
    if ((studentCode && studentCode === currentCode) || (studentId && studentId === currentId)) {
      return;
    }

    // 2. If account is already cached with token in linkedAccounts, switch directly
    const switched =
      switchAccount(studentCode) || switchAccount(studentId) || switchAccount(accountId);

    if (switched) {
      window.location.reload();
      return;
    }

    // 3. Otherwise seamlessly switch child using backend API (verified sibling in DB)
    try {
      const res = await parentApi.switchChild({
        studentId: studentId || studentCode || accountId,
      });
      const payload = res?.data || res;
      if (payload?.user && payload?.accessToken) {
        addLinkedAccount(payload.user, payload.accessToken);
        window.location.reload();
      }
    } catch (err) {
      console.error('Failed to switch child:', err);
      toast.error(
        t('parent.hero.logoutChildError', 'Không thể chuyển đổi tài khoản của bé. Vui lòng thử lại.'),
      );
    }
  };

  const [pendingRemoveChild, setPendingRemoveChild] = useState(null);
  const [isRemovingChild, setIsRemovingChild] = useState(false);

  const handleOpenLogout = () => {
    setIsLogoutModalOpen(true);
  };

  const getChildAccountKey = (targetUser) =>
    targetUser?.student?.studentCode ||
    targetUser?.student?.code ||
    targetUser?.identifier ||
    targetUser?.id;

  const isChildActiveAccount = (targetUser) => {
    if (!targetUser) return false;
    const key = getChildAccountKey(targetUser);
    const currentCode =
      heroStudent?.studentCode ||
      heroStudent?.code ||
      user?.student?.studentCode ||
      user?.identifier;
    return Boolean(
      (currentCode && key && String(key) === String(currentCode)) ||
        (targetUser?.id && user?.id && String(targetUser.id) === String(user.id)),
    );
  };

  const getRemainingChildrenFor = (targetUser) => {
    if (!targetUser) return [];
    const targetIds = new Set(
      [
        targetUser?.id,
        targetUser?.student?.id,
        targetUser?.student?.studentCode,
        targetUser?.student?.code,
        targetUser?.identifier,
      ]
        .filter(Boolean)
        .map(String),
    );
    return (allChildrenList || []).filter((acc) => {
      const u = acc?.user;
      if (!u) return false;
      const uIds = [
        u.id,
        u.student?.id,
        u.student?.studentCode,
        u.student?.code,
        u.identifier,
      ]
        .filter(Boolean)
        .map(String);
      return !uIds.some((id) => targetIds.has(id));
    });
  };

  const handleRemoveChild = (targetUser) => {
    const key = getChildAccountKey(targetUser);
    if (!key) return;
    setPendingRemoveChild(targetUser);
  };

  const handleConfirmRemoveChild = async () => {
    if (!pendingRemoveChild || isRemovingChild) return;
    const targetUser = pendingRemoveChild;
    const key = getChildAccountKey(targetUser);
    if (!key) return;

    const isCurrentActive = isChildActiveAccount(targetUser);
    const remainingChildren = getRemainingChildrenFor(targetUser);
    const childName = targetUser?.fullName || targetUser?.name || key;

    setIsRemovingChild(true);
    try {
      if (isCurrentActive && remainingChildren.length > 0) {
        const nextChild = remainingChildren[0].user;
        const nextName = nextChild?.fullName || nextChild?.name || '';
        const nextStudentId = nextChild?.student?.id || nextChild?.id;
        const nextCode =
          nextChild?.student?.studentCode || nextChild?.student?.code || nextChild?.identifier;

        // Ensure nextChild has a cached token in linkedAccounts before removing active child
        const hasCachedNext = (linkedAccounts || []).some((acc) => {
          const u = acc?.user;
          if (!u || !acc?.accessToken) return false;
          return (
            (nextStudentId &&
              (String(u.id) === String(nextStudentId) ||
                String(u.student?.id) === String(nextStudentId))) ||
            (nextCode &&
              (String(u.student?.studentCode) === String(nextCode) ||
                String(u.identifier) === String(nextCode)))
          );
        });

        if (!hasCachedNext) {
          const res = await parentApi.switchChild({
            studentId: nextStudentId || nextCode,
          });
          const payload = res?.data || res;
          if (payload?.user && payload?.accessToken) {
            addLinkedAccount(payload.user, payload.accessToken);
          } else {
            throw new Error(
              t('parent.hero.logoutChildError', 'Không thể chuyển sang tài khoản còn lại.'),
            );
          }
        }

        removeLinkedAccount(key, [
          targetUser?.id,
          targetUser?.student?.id,
          targetUser?.student?.studentCode,
          targetUser?.student?.code,
          targetUser?.identifier,
        ]);
        toast.success(
          t('parent.hero.logoutChildSwitched', 'Đã đăng xuất {{name}} và chuyển sang {{nextName}}', {
            name: childName,
            nextName,
          }),
        );
        setPendingRemoveChild(null);
        window.location.reload();
        return;
      }

      removeLinkedAccount(key, [
        targetUser?.id,
        targetUser?.student?.id,
        targetUser?.student?.studentCode,
        targetUser?.student?.code,
        targetUser?.identifier,
      ]);
      toast.success(
        t('parent.hero.logoutChildSuccess', 'Đã đăng xuất tài khoản {{name}}', {
          name: childName,
        }),
      );
      setPendingRemoveChild(null);
      if (isCurrentActive) {
        window.location.reload();
      }
    } catch (err) {
      console.error('Failed to logout child account:', err);
      toast.error(
        t(
          'parent.hero.logoutChildError',
          'Không thể chuyển sang tài khoản còn lại. Vui lòng thử lại.',
        ),
      );
    } finally {
      setIsRemovingChild(false);
    }
  };

  const allChildrenList = useMemo(() => {
    const list = [];
    const seenIds = new Set();

    const markSeen = (u) => {
      if (!u) return;
      if (u.id) seenIds.add(String(u.id));
      if (u.student?.id) seenIds.add(String(u.student.id));
      if (u.student?.studentCode) seenIds.add(String(u.student.studentCode));
      if (u.student?.code) seenIds.add(String(u.student.code));
      if (u.username) seenIds.add(String(u.username));
      if (u.identifier) seenIds.add(String(u.identifier));
    };

    const isAlreadySeen = (id, code, username) => {
      return (
        (id && seenIds.has(String(id))) ||
        (code && seenIds.has(String(code))) ||
        (username && seenIds.has(String(username)))
      );
    };

    // 1. Accounts in local linkedAccounts
    (linkedAccounts || []).forEach((acc) => {
      const u = acc.user;
      if (!u) return;
      const sId = u.student?.id || u.id;
      const sCode = u.student?.studentCode || u.student?.code || u.identifier;
      if (!isAlreadySeen(sId, sCode, u.username)) {
        markSeen(u);
        list.push({
          user: {
            id: u.id,
            identifier: sCode || u.identifier || u.username,
            name: u.student?.fullName || u.fullName || u.name,
            fullName: u.student?.fullName || u.fullName || u.name,
            student: u.student || {
              id: sId,
              fullName: u.fullName || u.name,
              studentCode: sCode,
              className: u.className,
              avatarUrl: u.avatarUrl,
            },
            avatarUrl: u.avatarUrl || u.student?.avatarUrl,
          },
        });
      }
    });

    // 2. Current active student
    const curStudentId = heroStudent?.id || user?.student?.id || user?.id;
    const curStudentCode =
      heroStudent?.studentCode ||
      heroStudent?.code ||
      user?.student?.studentCode ||
      user?.identifier;
    if (!isAlreadySeen(curStudentId, curStudentCode, user?.username)) {
      const activeObj = {
        id: user?.id || curStudentId,
        identifier: curStudentCode,
        name: heroStudent?.fullName || user?.fullName || user?.name,
        fullName: heroStudent?.fullName || user?.fullName || user?.name,
        student: {
          id: curStudentId,
          fullName: heroStudent?.fullName || user?.fullName || user?.name,
          studentCode: curStudentCode,
          className: homeroomClass?.name || '',
          avatarUrl: heroStudent?.avatarUrl || user?.avatarUrl,
        },
        avatarUrl: heroStudent?.avatarUrl || user?.avatarUrl,
      };
      markSeen(activeObj);
      list.push({ user: activeObj });
    }

    // 3. Verified siblings from backend database (exclude explicitly logged-out children)
    const loggedOutSet = new Set((loggedOutChildKeys || []).map(String));
    const backendSiblings = homeData?.siblings || user?.siblings || [];
    backendSiblings.forEach((sib) => {
      const sibId = sib.id;
      const sibCode = sib.studentCode || sib.code;
      const isLoggedOut =
        (sibId && loggedOutSet.has(String(sibId))) ||
        (sibCode && loggedOutSet.has(String(sibCode))) ||
        (sib.username && loggedOutSet.has(String(sib.username)));
      if (!isLoggedOut && !isAlreadySeen(sibId, sibCode, sib.username)) {
        const sibObj = {
          id: sib.id,
          identifier: sibCode || sib.username,
          name: sib.fullName,
          fullName: sib.fullName,
          student: {
            id: sib.id,
            fullName: sib.fullName,
            studentCode: sibCode,
            className: sib.className,
            avatarUrl: sib.avatarUrl,
          },
          avatarUrl: sib.avatarUrl,
        };
        markSeen(sibObj);
        list.push({ user: sibObj });
      }
    });

    return list;
  }, [linkedAccounts, loggedOutChildKeys, heroStudent, user, homeroomClass, homeData?.siblings]);

  const getEnrollmentStatusLabel = () => {
    if (!homeData?.isHistorical) return t('parent.status.enrolled', 'Đang theo học');
    const rawStatus = homeroomClass?.status;
    if (rawStatus === 'GRADUATED') return t('parent.status.graduated', 'Đã tốt nghiệp');
    if (rawStatus === 'COMPLETED') return t('parent.status.completed', 'Đã hoàn thành năm học');
    if (rawStatus === 'TRANSFERRED_CLASS')
      return t('parent.status.transferredClass', 'Đã chuyển lớp');
    if (rawStatus === 'TRANSFERRED_SCHOOL')
      return t('parent.status.transferredSchool', 'Đã chuyển trường');
    if (rawStatus === 'RESERVED') return t('parent.status.reserved', 'Bảo lưu');
    return t('parent.status.completed', 'Đã hoàn thành năm học');
  };

  return (
    <div
      className="min-h-screen bg-background text-foreground flex flex-col select-none font-sans"
      data-node-id="5288:24533"
      data-name="FE-06A · Phụ huynh · Portal Shell (Option A: Integrated Hero Header)"
    >
      {/* 2. Mobile Navigation Drawer (Visible on small screens when hamburger is clicked) */}
      {isMobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[270px] bg-card border-r border-border p-4 flex flex-col justify-between shadow-2xl lg:hidden">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <img src="/logo.svg" alt="Sorak" className="size-6" />
                  <span className="font-bold text-[14px]">
                    {t('parent.portalTitle', 'Cổng Phụ Huynh')}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="size-7 rounded-none"
                >
                  <X className="size-4" />
                </Button>
              </div>

              {/* Active Child in Mobile Drawer */}
              <div className="flex items-center gap-2.5 p-2.5 bg-muted/40 border border-border">
                <img
                  src={avatarUrl}
                  alt={activeStudent.fullName}
                  className="size-9 object-cover border border-border"
                />
                <div className="flex flex-col min-w-0">
                  <span className="text-[13px] font-semibold text-foreground truncate">
                    {activeStudent.fullName}
                  </span>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    {activeStudent.studentCode} · {activeStudent.className}
                  </span>
                </div>
              </div>

              {/* Mobile Nav Links */}
              <nav className="flex flex-col gap-1">
                {navLinks.map((item) => {
                  const isActive = item.exact
                    ? location.pathname === item.to
                    : location.pathname.startsWith(item.to);
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        'h-10 px-3 flex items-center gap-3 text-[13.5px] font-medium transition-colors rounded-none',
                        isActive
                          ? 'bg-blue-50 text-[#1447e6] font-semibold dark:bg-blue-950/40 dark:text-blue-400'
                          : 'text-foreground hover:bg-muted/60',
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="flex flex-col gap-2 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsLinkChildModalOpen(true);
                }}
                className="w-full h-9 rounded-none text-[12.5px] flex items-center justify-center gap-2 text-[#1447e6]"
              >
                <UserPlus className="size-4" />
                <span>{t('parent.hero.addOtherChild', '+ Thêm tài khoản con khác')}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleOpenLogout();
                }}
                className="w-full h-9 rounded-none text-[12.5px] flex items-center justify-center gap-2 text-destructive hover:bg-destructive/10"
              >
                <LogOut className="size-4" />
                <span>{t('parent.hero.logout', 'Đăng xuất')}</span>
              </Button>
            </div>
          </aside>
        </>
      )}

      {/* 3. Main Layout: Full-bleed Hero at top + Centered Padded Content below */}
      <main className="flex-1 w-full flex flex-col">
        {/* Full-bleed Child Hero Banner with Integrated Utility Bar & Underline Tabs */}
        <ParentChildHero
          student={heroStudent}
          homeroomClass={homeroomClass}
          primaryTeacher={primaryTeacher}
          teachers={homeData?.teachers || []}
          status={getEnrollmentStatusLabel()}
          schoolYear={homeroomClass?.schoolYear || '2026–2027'}
          tabs={portalTabs}
          isMobileMenuOpen={isMobileMenuOpen}
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          onOpenLinkChildModal={() => setIsLinkChildModalOpen(true)}
          onOpenActivitySheet={() => setIsActivitySheetOpen(true)}
          linkedAccounts={allChildrenList}
          onSwitchAccount={handleSwitchChild}
          onRemoveAccount={handleRemoveChild}
          onLogout={handleOpenLogout}
          // Class Switcher props
          enrollments={homeData?.enrollments || []}
          selectedClassId={selectedClassId || homeroomClass?.id}
          isHistorical={Boolean(homeData?.isHistorical)}
          onSwitchClass={handleSwitchClass}
        />

        {/* Centered Page Content with standard padding & max-width 1440px */}
        <div className="w-full max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6 flex-1">
          <Outlet
            context={{
              student: heroStudent,
              homeroomClass,
              primaryTeacher,
              homeData,
              selectedClassId,
              isHistorical: Boolean(homeData?.isHistorical),
              onSwitchClass: handleSwitchClass,
              enrollments: homeData?.enrollments || [],
            }}
          />
        </div>
      </main>

      {/* 4. Link Child Modal */}
      <LinkChildModal
        isOpen={isLinkChildModalOpen}
        onClose={() => setIsLinkChildModalOpen(false)}
      />

      {/* 5. Activity Sheet Drawer */}
      <ParentActivitySheet
        isOpen={isActivitySheetOpen}
        onClose={() => setIsActivitySheetOpen(false)}
        studentName={heroStudent?.fullName || activeStudent.fullName}
        timeline={homeData?.timeline || homeData?.routineSlots || []}
        todayAttendance={homeData?.todayAttendance || null}
        healthSnapshot={homeData?.healthSnapshot || null}
      />

      {/* 6. Gợi ý đổi mật khẩu mặc định lần đầu trên thiết bị */}
      <RequirePasswordChangeModal />

      {/* 7. Hộp thoại xác nhận đăng xuất đồng nhất với BGH/Giáo viên */}
      <LogoutDialog open={isLogoutModalOpen} onOpenChange={setIsLogoutModalOpen} />

      {/* 8. Hộp thoại xác nhận đăng xuất từng tài khoản con */}
      <Dialog
        open={Boolean(pendingRemoveChild)}
        onOpenChange={(open) => {
          if (!open && !isRemovingChild) setPendingRemoveChild(null);
        }}
      >
        <DialogContent
          hideCloseButton
          className="w-[380px] max-w-[380px] p-4 gap-4 bg-card border-border rounded-none shadow-xl select-none"
        >
          <DialogHeader className="text-center items-center space-y-1.5">
            <DialogTitle className="text-[14px] font-medium text-foreground text-center">
              {t('parent.hero.confirmLogoutChildTitle', 'Xác nhận đăng xuất tài khoản')}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-muted-foreground leading-[19.5px] text-center">
              {(() => {
                const targetName =
                  pendingRemoveChild?.fullName ||
                  pendingRemoveChild?.name ||
                  getChildAccountKey(pendingRemoveChild);
                const isActive = isChildActiveAccount(pendingRemoveChild);
                const remaining = getRemainingChildrenFor(pendingRemoveChild);
                if (isActive && remaining.length > 0) {
                  const nextName = remaining[0]?.user?.fullName || remaining[0]?.user?.name;
                  return t(
                    'parent.hero.confirmLogoutChildSwitchDesc',
                    'Bạn có chắc muốn đăng xuất tài khoản {{name}}? Hệ thống sẽ tự động chuyển sang tài khoản {{nextName}}.',
                    { name: targetName, nextName },
                  );
                }
                if (isActive) {
                  return t(
                    'parent.hero.confirmLogoutChildLastDesc',
                    'Bạn có chắc muốn đăng xuất tài khoản {{name}}? Bạn sẽ quay về trang đăng nhập.',
                    { name: targetName },
                  );
                }
                return t(
                  'parent.hero.confirmLogoutChildOtherDesc',
                  'Bạn có chắc muốn đăng xuất tài khoản {{name}} khỏi thiết bị này?',
                  { name: targetName },
                );
              })()}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="flex flex-row gap-2.5 justify-center w-full pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isRemovingChild}
              onClick={() => setPendingRemoveChild(null)}
              className="flex-1 h-8 text-[14px] font-medium border-border hover:bg-muted/50 text-foreground shadow-none rounded-none"
            >
              {t('logout.cancel', 'Hủy')}
            </Button>
            <Button
              type="button"
              disabled={isRemovingChild}
              onClick={handleConfirmRemoveChild}
              className="flex-1 h-8 text-[14px] font-medium bg-[#1447e6] hover:bg-[#1447e6]/90 text-white shadow-none rounded-none"
            >
              {isRemovingChild
                ? t('common.processing', 'Đang xử lý...')
                : t('logout.confirm', 'Đăng xuất')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
