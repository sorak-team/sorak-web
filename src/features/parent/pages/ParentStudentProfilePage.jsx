import React, { useState, useEffect } from 'react';
import { useSearchParams, useOutletContext } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { parentApi } from '../api/parent.api';
import { authApi } from '@/features/auth/auth.api';
import { useAuthStore } from '@/features/auth/auth.store';
import { toast } from 'sonner';
import { PickupDelegationDrawer } from '../components/PickupDelegationDrawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { cn } from '@/shared/lib/utils';

export function ParentStudentProfilePage() {
  const { t, i18n } = useTranslation();
  const isVi = (i18n?.language || 'vi').startsWith('vi');
  const [searchParams] = useSearchParams();
  const outletCtx = useOutletContext() || {};
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword.trim()) {
      toast.error(isVi ? 'Vui lòng nhập mật khẩu hiện tại.' : 'Please enter your current password.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      toast.error(
        isVi
          ? 'Mật khẩu mới phải có tối thiểu 8 ký tự.'
          : 'New password must be at least 8 characters.',
      );
      return;
    }
    if (newPassword === currentPassword) {
      toast.error(
        isVi
          ? 'Mật khẩu mới không được trùng với mật khẩu hiện tại.'
          : 'New password cannot be the same as the current password.',
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(isVi ? 'Mật khẩu xác nhận không khớp.' : 'Confirmation password does not match.');
      return;
    }

    try {
      setIsSubmittingPassword(true);
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      const msg =
        res?.message ||
        (isVi
          ? 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới.'
          : 'Password changed successfully. Please log in again with your new password.');
      sessionStorage.setItem('sorak_auth_notice', msg);
      toast.success(msg);
      setIsPasswordModalOpen(false);
      useAuthStore.getState().logout();
      window.location.href = '/login?reason=password_changed';
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          (isVi
            ? 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.'
            : 'Could not change password. Please check your current password.'),
      );
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  const classId = searchParams.get('classId') || outletCtx.selectedClassId || null;

  const fetchProfile = () => {
    setLoading(true);
    parentApi
      .getProfile(classId ? { classId } : {})
      .then((res) => {
        setProfile(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load student profile:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchProfile();
  }, [classId]);

  const student = profile?.student || {
    fullName: outletCtx.student?.fullName || 'Nguyễn Minh An',
    studentCode: outletCtx.student?.studentCode || 'HS26001',
    gender: 'Nam',
    dateOfBirth: '12/02/2023',
    ethnic: 'Kinh',
    nationality: 'Việt Nam',
    placeOfBirth: 'Kiên Giang',
    permanentResidence: 'Thị trấn Hòn Tre, Huyện Kiên Hải, Tỉnh Kiên Giang',
    currentResidence: 'Thị trấn Hòn Tre, Huyện Kiên Hải, Tỉnh Kiên Giang',
  };

  const guardians = profile?.guardians || [
    {
      fullName: 'Nguyễn Văn Minh',
      relationship: 'Bố',
      phone: '0901 111 001',
    },
    {
      fullName: 'Lê Thị Thảo',
      relationship: 'Mẹ',
      phone: '0901 111 051',
    },
    {
      fullName: 'Nguyễn Văn Thành',
      relationship: 'Ông nội',
      phone: '0901 111 091',
    },
  ];

  const pickupAuthorizations = profile?.pickupAuthorizations || [];
  const isHistorical = Boolean(profile?.isHistorical || outletCtx.isHistorical);

  return (
    <div
      className="w-full flex-1 flex flex-col bg-background text-foreground select-none gap-4 pb-8 font-sans"
      data-node-id="5294:25663"
      data-name="FE-06C · Phụ huynh · Hồ sơ & Đưa đón"
    >
      {/* 1. THÔNG TIN HỌC SINH */}
      <div className="border border-border bg-card overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-border bg-card">
          <h3 className="text-[13.5px] font-semibold text-foreground">
            {t('parent.profile.studentInfo', 'Thông tin học sinh')}
          </h3>
        </div>

        <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 text-[13px]">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t('parent.profile.dob', 'Ngày sinh')}
            </span>
            <span className="font-medium text-foreground font-mono mt-1 block">
              {student.dateOfBirth
                ? student.dateOfBirth
                    .split('/')
                    .map((p, idx) => (idx < 2 ? p.padStart(2, '0') : p))
                    .join('/')
                : '—'}
            </span>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t('parent.profile.gender', 'Giới tính')}
            </span>
            <span className="font-medium text-foreground mt-1 block">{student.gender || '—'}</span>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t('parent.profile.ethnicity', 'Dân tộc')}
            </span>
            <span className="font-medium text-foreground mt-1 block">
              {student.ethnic || 'Kinh'}
            </span>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t('student.nationality', 'Quốc tịch')}
            </span>
            <span className="font-medium text-foreground mt-1 block">
              {student.nationality || 'Việt Nam'}
            </span>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t('student.birthPlace', 'Nơi sinh')}
            </span>
            <span className="font-medium text-foreground mt-1 block">
              {student.placeOfBirth || 'Kiên Giang'}
            </span>
          </div>
          <div className="col-span-2 sm:col-span-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              {t('parent.profile.address', 'Địa chỉ thường trú')}
            </span>
            <span className="font-medium text-foreground mt-1 block">
              {student.permanentResidence || '—'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. THÔNG TIN PHỤ HUYNH */}
      <div className="border border-border bg-card overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-border bg-card">
          <h3 className="text-[13.5px] font-semibold text-foreground">
            {t('parent.profile.familyInfo', 'Thông tin phụ huynh')}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/15 text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-2.5 px-4 sm:px-5">{t('parent.profile.fullName', 'Họ và tên')}</th>
                <th className="py-2.5 px-4">
                  {t('parent.profile.delegateRelationship', 'Quan hệ')}
                </th>
                <th className="py-2.5 px-4">
                  {t('parent.profile.delegatePhone', 'Số điện thoại')}
                </th>
                <th className="py-2.5 px-4 sm:px-5 text-right">
                  {t('parent.profile.delegateIdCard', 'Số CCCD / CMND')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {guardians.map((g, idx) => (
                <tr key={idx} className="hover:bg-muted/10 transition-colors">
                  <td className="py-3 px-4 sm:px-5 font-medium text-foreground whitespace-nowrap">
                    {g.fullName}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                    {g.relationship}
                  </td>
                  <td className="py-3 px-4 font-mono text-foreground whitespace-nowrap">
                    {g.phone}
                  </td>
                  <td className="py-3 px-4 sm:px-5 font-mono text-muted-foreground text-right whitespace-nowrap">
                    {g.citizenId || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. NGƯỜI ĐƯỢC ỦY QUYỀN ĐÓN BÉ */}
      <div className="border border-border bg-card overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-border bg-card flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-[13.5px] font-semibold text-foreground">
            {t('parent.profile.pickupDelegation', 'Người được ủy quyền đón bé')}
          </h3>

          {!isHistorical && (
            <Button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-none text-[12.5px] h-8 px-3.5 font-medium shadow-none cursor-pointer"
            >
              {t('parent.profile.addDelegationBtn', '+ Thêm người ủy quyền đón')}
            </Button>
          )}
        </div>

        {pickupAuthorizations.length === 0 ? (
          <div className="p-6 text-center text-[12.5px] text-muted-foreground">
            {t(
              'parent.profile.noDelegationsNotice',
              'Chưa có người được ủy quyền đón bổ sung ngoài bố mẹ.',
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-border bg-muted/15 text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                  <th className="py-2.5 px-4 sm:px-5">
                    {t('parent.profile.delegateName', 'Họ và tên')}
                  </th>
                  <th className="py-2.5 px-4">
                    {t('parent.profile.delegateRelationship', 'Quan hệ')}
                  </th>
                  <th className="py-2.5 px-4">
                    {t('parent.profile.delegatePhone', 'Số điện thoại')}
                  </th>
                  <th className="py-2.5 px-4">{t('parent.profile.validityPeriod', 'Hiệu lực')}</th>
                  <th className="py-2.5 px-4">{t('common.notes', 'Ghi chú')}</th>
                  <th className="py-2.5 px-4">{t('common.status', 'Trạng thái')}</th>
                  <th className="py-2.5 px-4 sm:px-5 text-right">
                    {t('parent.profile.approvedBy', 'Người duyệt')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(() => {
                  const todayIso = new Date().toLocaleDateString('en-CA');
                  const toIso = (val) => {
                    if (!val) return '';
                    const s = String(val).trim();
                    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
                    const parts = s.split('/');
                    if (parts.length === 3) {
                      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                    }
                    return s;
                  };
                  const formatDmy = (val) => {
                    if (!val) return '—';
                    const s = String(val).trim();
                    const parts = s.split('/');
                    if (parts.length === 3) {
                      return `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
                    }
                    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
                      const [y, m, d] = s.slice(0, 10).split('-');
                      return `${d}/${m}/${y}`;
                    }
                    return s;
                  };

                  return [...pickupAuthorizations]
                    .map((auth) => {
                      const endIso = toIso(auth.endDate);
                      const isExpired =
                        (auth.status === 'APPROVED' || auth.status === 'PENDING') &&
                        Boolean(endIso && endIso < todayIso);
                      return { ...auth, _isExpired: isExpired };
                    })
                    .sort((a, b) => Number(a._isExpired) - Number(b._isExpired))
                    .map((auth) => (
                      <tr
                        key={auth.id}
                        className={cn(
                          'hover:bg-muted/10 transition-colors',
                          auth._isExpired && 'opacity-70',
                        )}
                      >
                        <td className="py-3 px-4 sm:px-5 font-medium text-foreground whitespace-nowrap">
                          {auth.pickupPersonName}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                          {auth.relationship}
                        </td>
                        <td className="py-3 px-4 font-mono text-foreground whitespace-nowrap">
                          {auth.pickupPersonPhone}
                        </td>
                        <td className="py-3 px-4 font-mono text-[12px] text-foreground whitespace-nowrap">
                          {formatDmy(auth.startDate)} – {formatDmy(auth.endDate)}
                        </td>
                        <td
                          className="py-3 px-4 text-[12.5px] text-muted-foreground max-w-[220px] truncate"
                          title={auth.note}
                        >
                          {auth.note || '—'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2 py-0.5 text-[11px] font-medium rounded-none inline-block',
                              auth._isExpired
                                ? 'bg-muted text-muted-foreground border border-border'
                                : auth.status === 'APPROVED'
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                  : auth.status === 'PENDING'
                                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                                    : 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
                            )}
                          >
                            {auth._isExpired
                              ? t('common.expired', 'Hết hiệu lực')
                              : auth.statusLabel ||
                                (auth.status === 'APPROVED'
                                  ? isVi
                                    ? 'Đã duyệt'
                                    : 'Approved'
                                  : auth.status === 'PENDING'
                                    ? isVi
                                      ? 'Chờ duyệt'
                                      : 'Pending'
                                    : isVi
                                      ? 'Đã từ chối'
                                      : 'Rejected')}
                          </span>
                        </td>
                        <td className="py-3 px-4 sm:px-5 text-right text-[12px] text-muted-foreground whitespace-nowrap">
                          {auth.approverName ||
                            (isVi ? 'Giáo viên phụ trách' : 'Homeroom Teacher')}
                        </td>
                      </tr>
                    ));
                })()}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. TÀI KHOẢN & BẢO MẬT (Gọn 1 hàng) */}
      <div className="border border-border bg-card px-4 sm:px-5 py-3.5 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-[13.5px] font-semibold text-foreground">
            {t('settings.accountSecurity', 'Tài khoản & Bảo mật')}
          </h3>
          <p className="text-[12px] text-muted-foreground mt-0.5">
            {isVi ? 'Tên đăng nhập: ' : 'Username: '}
            <span className="font-mono text-foreground font-medium">{student.studentCode}</span>
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setIsPasswordModalOpen(true);
          }}
          className="rounded-none text-[12.5px] h-8 px-3.5 font-medium border-border hover:bg-muted cursor-pointer"
        >
          {t('settings.changePassword', 'Đổi mật khẩu')}
        </Button>
      </div>

      {/* Modal Đổi mật khẩu cho phụ huynh */}
      <Dialog open={isPasswordModalOpen} onOpenChange={setIsPasswordModalOpen}>
        <DialogContent className="max-w-[420px] p-5 rounded-none border border-border bg-card text-card-foreground shadow-2xl">
          <DialogHeader className="space-y-1 text-left pb-1">
            <DialogTitle className="text-[16px] font-semibold text-foreground tracking-tight">
              {t('settings.changePassword', 'Đổi mật khẩu tài khoản')}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {t('settings.updatePasswordFor', 'Cập nhật mật khẩu mới cho tài khoản học sinh')}{' '}
              {student.fullName} ({student.studentCode}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleChangePassword} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                {isVi ? 'Mật khẩu hiện tại' : 'Current Password'}{' '}
                <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  type={showCurrentPassword ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={isVi ? 'Nhập mật khẩu đang sử dụng' : 'Enter current password'}
                  className="h-9 pr-9 text-[13px] rounded-none border-border/80 bg-background"
                  disabled={isSubmittingPassword}
                  autoFocus
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowCurrentPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/70 hover:text-foreground transition-colors p-1 cursor-pointer"
                  aria-label={
                    showCurrentPassword
                      ? isVi
                        ? 'Ẩn mật khẩu'
                        : 'Hide password'
                      : isVi
                        ? 'Hiện mật khẩu'
                        : 'Show password'
                  }
                >
                  {showCurrentPassword ? (
                    <EyeOff className="size-3.5" />
                  ) : (
                    <Eye className="size-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                {isVi
                  ? 'Mật khẩu mới (tối thiểu 8 ký tự)'
                  : 'New Password (minimum 8 characters)'}{' '}
                <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={isVi ? 'Nhập mật khẩu mới' : 'Enter new password'}
                  className="h-9 pr-9 text-[13px] rounded-none border-border/80 bg-background"
                  disabled={isSubmittingPassword}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/70 hover:text-foreground transition-colors p-1 cursor-pointer"
                  aria-label={
                    showNewPassword
                      ? isVi
                        ? 'Ẩn mật khẩu'
                        : 'Hide password'
                      : isVi
                        ? 'Hiện mật khẩu'
                        : 'Show password'
                  }
                >
                  {showNewPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                {isVi ? 'Xác nhận mật khẩu mới' : 'Confirm New Password'}{' '}
                <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={isVi ? 'Nhập lại mật khẩu mới' : 'Re-enter new password'}
                  className="h-9 pr-9 text-[13px] rounded-none border-border/80 bg-background"
                  disabled={isSubmittingPassword}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/70 hover:text-foreground transition-colors p-1 cursor-pointer"
                  aria-label={
                    showConfirmPassword
                      ? isVi
                        ? 'Ẩn mật khẩu'
                        : 'Hide password'
                      : isVi
                        ? 'Hiện mật khẩu'
                        : 'Show password'
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff className="size-3.5" />
                  ) : (
                    <Eye className="size-3.5" />
                  )}
                </button>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-border flex flex-row items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPasswordModalOpen(false)}
                disabled={isSubmittingPassword}
                className="h-9 px-5 rounded-none border border-border bg-background hover:bg-muted text-foreground text-[13px] font-medium shadow-none cursor-pointer"
              >
                {t('common.cancel', 'Hủy')}
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingPassword}
                className="h-9 px-6 rounded-none bg-primary hover:bg-primary/90 text-primary-foreground text-[13px] font-medium shadow-none inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {isSubmittingPassword ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>{isVi ? 'Đang cập nhật...' : 'Updating...'}</span>
                  </>
                ) : isVi ? (
                  'Lưu mật khẩu mới'
                ) : (
                  'Save new password'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Pickup Delegation Drawer */}
      <PickupDelegationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        studentName={student.fullName}
        guardians={guardians}
        onSuccess={() => {
          fetchProfile();
          setIsDrawerOpen(false);
        }}
      />
    </div>
  );
}

export default ParentStudentProfilePage;
