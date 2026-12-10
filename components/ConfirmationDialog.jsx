"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useConfirmation() {
  const [confirmation, setConfirmation] = useState(null);
  const resolverRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const previouslyFocusedRef = useRef(null);

  const requestConfirmation = useCallback((options) => new Promise((resolve) => {
    resolverRef.current?.(false);
    previouslyFocusedRef.current = document.activeElement;
    resolverRef.current = resolve;
    setConfirmation(options);
  }), []);

  const settleConfirmation = useCallback((confirmed) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setConfirmation(null);
    resolve?.(confirmed);
  }, []);

  useEffect(() => {
    if (confirmation) {
      cancelButtonRef.current?.focus();
    } else {
      previouslyFocusedRef.current?.focus?.();
    }
  }, [confirmation]);

  const handleDialogKeyDown = (event) => {
    if (event.key === "Escape") {
      settleConfirmation(false);
      return;
    }

    if (event.key !== "Tab") return;
    const buttons = dialogRef.current?.querySelectorAll("button:not(:disabled)");
    if (!buttons?.length) return;

    const firstButton = buttons[0];
    const lastButton = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === firstButton) {
      event.preventDefault();
      lastButton.focus();
    } else if (!event.shiftKey && document.activeElement === lastButton) {
      event.preventDefault();
      firstButton.focus();
    }
  };

  const confirmationDialog = confirmation ? (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) settleConfirmation(false);
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmation-dialog-title"
        aria-describedby="confirmation-dialog-description"
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
      >
        <h2 id="confirmation-dialog-title" className="text-lg font-semibold text-slate-900">
          {confirmation.title}
        </h2>
        <p id="confirmation-dialog-description" className="mt-2 text-sm leading-6 text-slate-600">
          {confirmation.message}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={() => settleConfirmation(false)}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            {confirmation.cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => settleConfirmation(true)}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 ${
              confirmation.variant === "danger"
                ? "bg-red-600 hover:bg-red-700 focus:ring-red-500"
                : "bg-emerald-700 hover:bg-emerald-800 focus:ring-emerald-600"
            }`}
          >
            {confirmation.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return { requestConfirmation, confirmationDialog };
}
