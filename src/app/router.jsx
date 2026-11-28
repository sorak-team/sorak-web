import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useParams, Outlet } from 'react-router-dom';
import { DashboardShell } from '@/shared/components/layout';
import { ProtectedRoute, PublicOnlyRoute, useAuthStore, isParentRole } from '@/features/auth';
import { useClassesStore, findTeacherClassForYear } from '@/features/classes/classes.store';
import { classesApi } from '@/features/classes/classes.api';
import { useAcademicYearStore } from '@/features/academic-years/academic-years.store';
import { ParentPortalShell } from '@/features/parent/components/ParentPortalShell';
import { useTranslation } from 'react-i18next';

// Loading fallback for lazy-loaded routes
function PageFallback() {
  const { t } = useTranslation();
  return (
    <div
      className="flex items-center justify-center min-h-[60vh] p-8 select-none"
      role="status"
      aria-live="polite"
    >
      <style>{`
        @keyframes sorakIndeterminate {
          0% { left: -45%; width: 35%; }
          50% { left: 30%; width: 45%; }
          100% { left: 105%; width: 35%; }
        }
      `}</style>
      <div className="flex flex-col items-center gap-3.5">
        <img
          src="/logo.svg"
          alt="Sorak"
          className="h-7 w-auto block animate-pulse"
        />
        <div className="relative w-[140px] h-[2px] bg-border overflow-hidden">
          <div
            className="absolute inset-y-0 bg-[#1447e6] dark:bg-blue-500"
            style={{ animation: 'sorakIndeterminate 1.25s cubic-bezier(0.65, 0, 0.35, 1) infinite' }}
          />
        </div>
        <span className="text-[12px] font-medium text-muted-foreground tracking-[0.01em]">
          {t('common.loading', 'Đang tải...')}
        </span>
      </div>
    </div>
  );
}

// Auto-reload once when a lazy-loaded chunk fails after a new deploy (prevents white screen)
const CHUNK_RELOAD_KEY = 'sorak_chunk_reload_at';
function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      const mod = await importer();
      try {
        sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch {}
      return mod;
    } catch (error) {
      const msg = String(error?.message || error || '');
      const isChunkError =
        msg.includes('Failed to fetch dynamically imported module') ||
        msg.includes('Importing a module script failed') ||
        msg.includes('error loading dynamically imported module') ||
        error?.name === 'ChunkLoadError';
      let canReload = false;
      try {
        const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        canReload = Date.now() - lastReload > 15000;
        if (isChunkError && canReload) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
        }
      } catch {
        canReload = false;
      }
      if (isChunkError && canReload) {
        window.location.reload();
        return new Promise(() => {});
      }
      throw error;
    }
  });
}

// Lazy-loaded pages with chunk isolation
const LoginPage = lazyWithRetry(() => import('@/features/auth/LoginPage'));
const ForgotPasswordPage = lazyWithRetry(() => import('@/features/auth/ForgotPasswordPage'));
const OtpVerifyPage = lazyWithRetry(() => import('@/features/auth/OtpVerifyPage'));

const AcademicYearsPage = lazyWithRetry(() =>
  import('@/features/academic-years/AcademicYearsPage').then((m) => ({
    default: m.AcademicYearsPage,
  })),
);
const AcademicYearOverviewPage = lazyWithRetry(() =>
  import('@/features/academic-years/AcademicYearOverviewPage').then((m) => ({
    default: m.AcademicYearOverviewPage,
  })),
);

const TeachersPage = lazyWithRetry(() =>
  import('@/features/teachers/TeachersPage').then((m) => ({ default: m.TeachersPage })),
);
const TeacherOverviewPage = lazyWithRetry(() =>
  import('@/features/teachers/TeacherOverviewPage').then((m) => ({
    default: m.TeacherOverviewPage,
  })),
);

const StudentsPage = lazyWithRetry(() => import('@/features/students/StudentsPage'));
const StudentOverviewPage = lazyWithRetry(() => import('@/features/students/StudentOverviewPage'));
const StudentReportPage = lazyWithRetry(() => import('@/features/students/StudentReportPage'));

const AccountsPage = lazyWithRetry(() =>
  import('@/features/accounts/AccountsPage').then((m) => ({ default: m.AccountsPage })),
);
const AccountOverviewPage = lazyWithRetry(() =>
  import('@/features/accounts/AccountOverviewPage').then((m) => ({
    default: m.AccountOverviewPage,
  })),
);

const ClassroomsPage = lazyWithRetry(() =>
  import('@/features/classes/ClassroomsPage').then((m) => ({ default: m.ClassroomsPage })),
);
const ClassOverviewPage = lazyWithRetry(() => import('@/features/classes/ClassOverviewPage'));
const ClassSettingsPage = lazyWithRetry(() =>
  import('@/features/classes/ClassSettingsPage').then((m) => ({ default: m.ClassSettingsPage })),
);
const ClassStudentsPage = lazyWithRetry(() => import('@/features/classes/ClassStudentsPage'));
const ClassExportPage = lazyWithRetry(() => import('@/features/classes/ClassExportPage'));

const TransfersManagementPage = lazyWithRetry(
  () => import('@/features/transfers/TransfersManagementPage'),
);
const TransferDetailPage = lazyWithRetry(() => import('@/features/transfers/TransferDetailPage'));

const CurriculumFrameworkPage = lazyWithRetry(() =>
  import('@/features/curriculum/CurriculumFrameworkPage').then((m) => ({
    default: m.CurriculumFrameworkPage,
  })),
);
const CurriculumThemeDetailPage = lazyWithRetry(
  () => import('@/features/curriculum/CurriculumThemeDetailPage'),
);
const CurriculumGoalDetailPage = lazyWithRetry(
  () => import('@/features/curriculum/CurriculumGoalDetailPage'),
);
const CurriculumSingleGoalDetailPage = lazyWithRetry(
  () => import('@/features/curriculum/CurriculumSingleGoalDetailPage'),
);

const ClassPlanningPage = lazyWithRetry(() => import('@/features/planning/ClassPlanningPage'));
const ThemePlanReviewListPage = lazyWithRetry(
  () => import('@/features/planning/ThemePlanReviewListPage'),
);

const DailyRoutinePage = lazyWithRetry(() => import('@/features/daily/DailyRoutinePage'));
const AttendancePage = lazyWithRetry(() => import('@/features/attendance/AttendancePage'));
const HealthPage = lazyWithRetry(() => import('@/features/health/HealthPage'));
const AssessmentPage = lazyWithRetry(() => import('@/features/assessment/AssessmentPage'));
const GoodBehaviorPage = lazyWithRetry(() => import('@/features/good-behavior/GoodBehaviorPage'));

const NotificationsManagementPage = lazyWithRetry(
  () => import('@/features/notifications-management/NotificationsManagementPage'),
);
const NotificationOverviewPage = lazyWithRetry(
  () => import('@/features/notifications-management/NotificationOverviewPage'),
);
const AutomatedNotificationsPage = lazyWithRetry(
  () => import('@/features/notifications-management/AutomatedNotificationsPage'),
);
const AutomatedNotificationOverviewPage = lazyWithRetry(
  () => import('@/features/notifications-management/AutomatedNotificationOverviewPage'),
);

const ParentSchedulePage = lazyWithRetry(
  () => import('@/features/parent/pages/ParentSchedulePage'),
);
const ParentGoodBehaviorPage = lazyWithRetry(
  () => import('@/features/parent/pages/ParentGoodBehaviorPage'),
);
const ParentHealthPage = lazyWithRetry(() => import('@/features/parent/pages/ParentHealthPage'));
const ParentStudentProfilePage = lazyWithRetry(
  () => import('@/features/parent/pages/ParentStudentProfilePage'),
);

const NotFoundPage = lazyWithRetry(() => import('@/features/error/NotFoundPage'));

function RootRedirect() {
  const user = useAuthStore((state) => state.user);
  const isParent = isParentRole(user?.role);
  return <Navigate to={isParent ? '/parent' : '/classes'} replace />;
}

function ClassRouteGuard() {
  const { t } = useTranslation();
  const { id } = useParams();
  const classes = useClassesStore((state) => state.classes) || [];
  const isLoading = useClassesStore((state) => state.isLoading);
  const hasLoaded = useClassesStore((state) => state.hasLoaded);
  const lastFetchedYearId = useClassesStore((state) => state.lastFetchedYearId);
  const fetchClasses = useClassesStore((state) => state.fetchClasses);
  const upsertClass = useClassesStore((state) => state.upsertClass);
  const selectedYearId = useAcademicYearStore((state) => state.selectedYearId);
  const setSelectedYearId = useAcademicYearStore((state) => state.setSelectedYearId);

  const user = useAuthStore((state) => state.user);
  const isTeacher =
    user?.role === 'TEACHER_GV' ||
    user?.role === 'TEACHER' ||
    user?.role?.toLowerCase()?.includes('teacher');

  const [apiCheckedId, setApiCheckedId] = useState(null);
  const [classNotFound, setClassNotFound] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const lastSyncedClassIdRef = useRef(null);

  const currentClassInStore = id
    ? classes.find((c) => String(c.id) === String(id) || String(c.publicId) === String(id))
    : null;

  // 2. Fetch classes if store has not loaded for this academic year yet
  useEffect(() => {
    const isLoadedForYear = hasLoaded && String(lastFetchedYearId) === String(selectedYearId);
    if (!isLoadedForYear && !isLoading) {
      fetchClasses(selectedYearId);
    }
  }, [hasLoaded, lastFetchedYearId, isLoading, fetchClasses, selectedYearId]);

  // 3. Validate existence and sync academic year ONLY on initial navigation to class URL
  useEffect(() => {
    if (!id || /^\d+$/.test(String(id).trim())) return;

    if (currentClassInStore) {
      setClassNotFound(false);
      setAccessDenied(false);
      setApiCheckedId(id);
      if (lastSyncedClassIdRef.current !== id) {
        lastSyncedClassIdRef.current = id;
        if (
          currentClassInStore.schoolYearId &&
          String(currentClassInStore.schoolYearId) !==
            String(useAcademicYearStore.getState().selectedYearId)
        ) {
          setSelectedYearId(String(currentClassInStore.schoolYearId));
        }
      }
      return;
    }

    let active = true;
    classesApi
      .getById(id)
      .then((res) => {
        if (!active) return;
        if (res && (res.id || res.publicId)) {
          setClassNotFound(false);
          setAccessDenied(false);
          upsertClass(res);
          if (lastSyncedClassIdRef.current !== id) {
            lastSyncedClassIdRef.current = id;
            if (res.schoolYearId) {
              setSelectedYearId(String(res.schoolYearId));
              fetchClasses(String(res.schoolYearId));
            }
          }
        } else {
          setClassNotFound(true);
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('ClassRouteGuard getById error:', err);
        if (err?.response?.status === 403) {
          setAccessDenied(true);
        } else {
          setClassNotFound(true);
        }
      })
      .finally(() => {
        if (active) {
          setApiCheckedId(id);
        }
      });

    return () => {
      active = false;
    };
  }, [id, currentClassInStore, setSelectedYearId, fetchClasses, upsertClass]);

  // Strict teacher authorization: Teacher cannot view or operate on classes they are not assigned to
  if (isTeacher && id) {
    const teacherClass = findTeacherClassForYear(user, classes, selectedYearId);
    const isAssigned =
      teacherClass &&
      (String(teacherClass.id) === String(id) || String(teacherClass.publicId) === String(id));

    if (accessDenied || (classes.length > 0 && !isAssigned)) {
      if (teacherClass) {
        return <Navigate to={`/classes/${teacherClass.publicId || teacherClass.id}`} replace />;
      }
      return <Navigate to="/classes" replace />;
    }
  }

  // Pure numeric sequence ID (e.g., /classes/10 or /classes/17) -> Strict 404 immediately
  if (id && /^\d+$/.test(String(id).trim())) {
    return <NotFoundPage />;
  }

  if (classNotFound) {
    return <NotFoundPage />;
  }

  // Prevent flashing child pages or premature 404 while checking/fetching class
  if (id && !currentClassInStore && apiCheckedId !== id && !accessDenied) {
    return (
      <div className="p-12 text-center text-muted-foreground select-none">
        <p className="text-[14px]">
          {t('classes.loadingClassInfo', 'Đang tải thông tin lớp học...')}
        </p>
      </div>
    );
  }

  return <Outlet />;
}

export function AppRouter() {
  const { t } = useTranslation();

  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Standalone Authentication Pages (Guest only) */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/otp-verify" element={<OtpVerifyPage />} />
          <Route path="/reset-password" element={<OtpVerifyPage />} />
        </Route>

        {/* Protected Routes (Requires Login) */}
        <Route element={<ProtectedRoute />}>
          {/* Root redirect based on active role */}
          <Route path="/" element={<RootRedirect />} />

          {/* Parent Portal Routes - 3 Pillars: Lịch sinh hoạt, Sổ bé ngoan, Hồ sơ & Đưa đón */}
          <Route element={<ParentPortalShell />}>
            <Route path="/parent" element={<ParentSchedulePage />} />
            <Route path="/parent/schedule" element={<Navigate to="/parent" replace />} />
            <Route path="/parent/good-behavior" element={<ParentGoodBehaviorPage />} />
            <Route path="/parent/health" element={<ParentHealthPage />} />
            <Route path="/parent/profile" element={<ParentStudentProfilePage />} />
            <Route path="/parent/requests" element={<Navigate to="/parent/profile" replace />} />
          </Route>

          {/* School Management & Faculty Dashboard Shell */}
          <Route element={<DashboardShell />}>
            {/* Sub-routes under dashboard shell */}
            <Route path="/classes" element={<ClassroomsPage />} />

            {/* Class scoped routes guarded by ClassRouteGuard */}
            <Route path="/classes/:id" element={<ClassRouteGuard />}>
              <Route index element={<DailyRoutinePage />} />
              <Route path="daily" element={<DailyRoutinePage />} />
              <Route path="reports" element={<ClassStudentsPage />} />
              <Route path="students" element={<ClassStudentsPage />} />
              <Route path="students/:studentId" element={<StudentReportPage />} />
              <Route path="reports/:studentId" element={<StudentReportPage />} />
              <Route path="export" element={<ClassExportPage />} />
              <Route path="settings" element={<ClassSettingsPage />} />
              <Route path="planning" element={<ClassPlanningPage />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="health" element={<HealthPage />} />
              <Route path="assessment" element={<AssessmentPage />} />
              <Route path="good-behavior" element={<GoodBehaviorPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route path="/daily" element={<DailyRoutinePage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/health" element={<HealthPage />} />
            <Route path="/assessment" element={<AssessmentPage />} />
            <Route path="/good-behavior" element={<GoodBehaviorPage />} />
            <Route path="/reports/good-behavior" element={<GoodBehaviorPage />} />
            <Route path="/reports" element={<ClassOverviewPage />} />
            <Route path="/notifications" element={<NotificationsManagementPage />} />
            <Route path="/notifications/automated" element={<AutomatedNotificationsPage />} />
            <Route
              path="/notifications/automated/:id"
              element={<AutomatedNotificationOverviewPage />}
            />
            <Route path="/notifications/:id" element={<NotificationOverviewPage />} />
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/accounts/:id" element={<AccountOverviewPage />} />
            <Route path="/teachers" element={<TeachersPage />} />
            <Route path="/teachers/:id" element={<TeacherOverviewPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/students/:id" element={<StudentOverviewPage />} />
            <Route path="/transfers" element={<TransfersManagementPage />} />
            <Route path="/transfers/:id" element={<TransferDetailPage />} />
            <Route path="/school-years" element={<AcademicYearsPage />} />
            <Route path="/school-years/:id" element={<AcademicYearOverviewPage />} />
            <Route path="/curriculum" element={<CurriculumFrameworkPage />} />
            <Route path="/curriculum/reviews" element={<ThemePlanReviewListPage />} />
            <Route path="/planning/reviews" element={<ThemePlanReviewListPage />} />
            <Route
              path="/curriculum/themes/:yearId/:ageGroup"
              element={<CurriculumThemeDetailPage />}
            />
            <Route
              path="/curriculum/themes/:yearId/:ageGroup/:themeId"
              element={<CurriculumThemeDetailPage />}
            />
            <Route
              path="/curriculum/goals/:yearId/:ageGroup"
              element={<CurriculumGoalDetailPage />}
            />
            <Route
              path="/curriculum/goals/:yearId/:ageGroup/:goalId"
              element={<CurriculumSingleGoalDetailPage />}
            />
            <Route
              path="/support"
              element={
                <div className="text-sm text-muted-foreground p-6">
                  {t('supportCenter', 'Trung tâm Hỗ trợ Sorak')}
                </div>
              }
            />
          </Route>
        </Route>

        {/* Error 404 Pages */}
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default AppRouter;
