import { useEffect } from 'react';

/**
 * Triggers saveBtnRef.current.click() when Enter is pressed,
 * skipping modals, textareas, selects, buttons, and links.
 */
export function useEnterToSave(saveBtnRef, enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e) => {
      if (e.key !== 'Enter' || e.defaultPrevented) return;
      if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;

      const target = e.target;
      const tag = target?.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') return;
      if (target?.isContentEditable) return;
      if (target?.closest('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;

      const btn = saveBtnRef.current;
      if (!btn || btn.disabled) return;

      e.preventDefault();
      btn.click();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [saveBtnRef, enabled]);
}
