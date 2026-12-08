import { toast } from 'sonner';

/**
 * Check if an Axios error is an Optimistic Concurrency Control (409 Conflict) error.
 */
export function isConcurrencyConflictError(err) {
  if (!err) return false;
  const status = err.response?.status;
  const code = err.response?.data?.code || err.response?.data?.error?.code;
  const detailsCode = err.response?.data?.details?.code || err.response?.data?.error?.details?.code;
  const msg = String(err.response?.data?.message || err.message || '');
  return (
    status === 409 ||
    code === 'CONFLICT' ||
    detailsCode === 'STALE_DATA' ||
    msg.includes('phiên khác')
  );
}

/**
 * Show a user-friendly toast when a 409 Conflict occurs, optionally with a Reload action.
 * Returns true if the error was a concurrency conflict.
 */
export function handleConcurrencyConflictError(err, onReload) {
  if (!isConcurrencyConflictError(err)) return false;

  const details = err.response?.data?.details || err.response?.data?.error?.details || {};
  const serverMessage =
    err.response?.data?.message ||
    err.response?.data?.error?.message ||
    'Dữ liệu đã được cập nhật bởi người khác. Vui lòng tải lại dữ liệu mới nhất.';
  const updaterNote = details?.updaterName ? ` (Người cập nhật: ${details.updaterName})` : '';

  toast.error('Xung đột chỉnh sửa song song', {
    description: `${serverMessage}${updaterNote}`,
    duration: 8000,
    ...(typeof onReload === 'function'
      ? {
          action: {
            label: 'Tải lại',
            onClick: () => onReload(),
          },
        }
      : {}),
  });
  return true;
}
