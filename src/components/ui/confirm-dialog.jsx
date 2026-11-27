import * as React from 'react';
import { create } from 'zustand';
import i18n from '@/shared/lib/i18n';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/shared/lib/utils';

export const useConfirmDialogStore = create((set) => ({
  isOpen: false,
  title: i18n.t('common.confirm', 'Xác nhận'),
  description: '',
  confirmText: i18n.t('common.confirm', 'Xác nhận'),
  cancelText: i18n.t('common.cancel', 'Hủy'),
  variant: 'destructive', // 'destructive' | 'default'
  resolve: null,
  open: ({
    title = i18n.t('common.confirm', 'Xác nhận'),
    description = '',
    confirmText = i18n.t('common.confirm', 'Xác nhận'),
    cancelText = i18n.t('common.cancel', 'Hủy'),
    variant = 'destructive',
  } = {}) =>
    new Promise((resolve) => {
      set({
        isOpen: true,
        title,
        description,
        confirmText,
        cancelText,
        variant,
        resolve,
      });
    }),
  confirm: () =>
    set((state) => {
      state.resolve?.(true);
      return { isOpen: false, resolve: null };
    }),
  cancel: () =>
    set((state) => {
      state.resolve?.(false);
      return { isOpen: false, resolve: null };
    }),
}));

/**
 * Hiển thị Popup Modal thống nhất để xác nhận thao tác (thay thế window.confirm trên toàn hệ thống).
 * @param {Object|string} opts - Tùy chọn modal hoặc chuỗi mô tả
 * @returns {Promise<boolean>}
 */
export const confirmDialog = (opts) => {
  if (typeof opts === 'string') {
    return useConfirmDialogStore.getState().open({ description: opts });
  }
  return useConfirmDialogStore.getState().open(opts || {});
};

export function ConfirmDialogContainer() {
  const { isOpen, title, description, confirmText, cancelText, variant, confirm, cancel } =
    useConfirmDialogStore();

  const isDestructive = variant === 'destructive';

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && cancel()}>
      <DialogContent
        className="w-[92vw] max-w-[400px] p-5 gap-0 rounded-none border border-border bg-card shadow-2xl text-foreground select-none"
        data-name="Dialog · Confirm Action"
      >
        <DialogHeader className="pb-3 border-b border-border/60 mb-3 text-left pr-6">
          <DialogTitle
            className={cn(
              'text-[15px] font-semibold tracking-tight',
              isDestructive ? 'text-rose-600 dark:text-rose-400' : 'text-foreground',
            )}
          >
            {title}
          </DialogTitle>
        </DialogHeader>

        {description && (
          <DialogDescription className="text-[13px] text-foreground/90 leading-relaxed whitespace-pre-wrap mb-4">
            {description}
          </DialogDescription>
        )}

        <DialogFooter className="flex flex-row items-center justify-end gap-2 pt-3 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={cancel}
            className="h-8 px-3 text-[12.5px] rounded-none cursor-pointer"
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={confirm}
            className={cn(
              'h-8 px-4 text-[12.5px] font-medium rounded-none cursor-pointer shadow-none transition-colors text-white',
              isDestructive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#1447e6] hover:bg-[#123ec4]',
            )}
          >
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
