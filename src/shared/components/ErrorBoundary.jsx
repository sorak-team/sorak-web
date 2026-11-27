import React from 'react';
import { Button } from '@/components/ui/button';
import i18n from '@/shared/lib/i18n';

const CHUNK_RELOAD_KEY = 'sorak_chunk_reload_at';

function isChunkLoadError(error) {
  const msg = String(error?.message || error || '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    error?.name === 'ChunkLoadError'
  );
}

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, isReloading: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    if (isChunkLoadError(error)) {
      try {
        const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        if (Date.now() - lastReload > 15000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          this.setState({ isReloading: true });
          window.location.reload();
          return;
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }
    console.error('Uncaught UI error:', error, errorInfo);
  }

  render() {
    if (this.state.isReloading) {
      return null;
    }

    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[99999] min-h-screen w-screen bg-background flex flex-col p-6 sm:p-10 select-none overflow-y-auto">
          {/* Top Header with Sorak Brand (matching NotFoundPage) */}
          <div className="w-full flex items-center shrink-0">
            <a
              href="/"
              className="inline-flex items-center gap-2 hover:opacity-85 transition-opacity"
            >
              <img src="/logo.svg" alt="Sorak Logo" className="h-6 sm:h-7 w-auto block shrink-0" />
              <span className="font-bold text-lg sm:text-xl text-foreground tracking-tight">
                Sorak
              </span>
            </a>
          </div>

          {/* Centered Error Content */}
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto px-4 py-8">
            <div className="space-y-2 mb-6">
              <h1 className="text-2xl font-medium text-foreground tracking-tight">
                {i18n.t('errorBoundary.title', 'Trang tạm thời gián đoạn')}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {i18n.t(
                  'errorBoundary.description',
                  'Rất tiếc, đã có sự cố xảy ra khi hiển thị trang này. Vui lòng tải lại trang để tiếp tục.',
                )}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  window.location.href = '/';
                }}
                className="h-9 px-4 text-[13px] rounded-none cursor-pointer"
              >
                {i18n.t('errorBoundary.goHome', 'Về trang chủ')}
              </Button>
              <Button
                type="button"
                onClick={() => window.location.reload()}
                className="h-9 px-4 text-[13px] bg-[#1447e6] hover:bg-[#123ec4] text-white rounded-none cursor-pointer"
              >
                {i18n.t('errorBoundary.reload', 'Tải lại trang')}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
