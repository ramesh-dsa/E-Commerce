"use client";

import React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "./cn";
import { Button, IconButton } from "./core";

const dialogStack: symbol[] = [];

const subscribeToMount = () => () => {};

function useMounted() {
  return React.useSyncExternalStore(
    subscribeToMount,
    () => true,
    () => false
  );
}

function useDialogBehavior(active: boolean, onClose: () => void) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef(onClose);

  React.useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    if (!active) return;
    const panel = panelRef.current;
    if (!panel) return;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const token = Symbol("admin-dialog");
    dialogStack.push(token);

    const getFocusable = () =>
      Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null);

    const first = getFocusable()[0];
    (first ?? panel).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (dialogStack[dialogStack.length - 1] !== token) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = getFocusable();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      const index = dialogStack.indexOf(token);
      if (index >= 0) dialogStack.splice(index, 1);
      previous?.focus();
    };
  }, [active]);

  return panelRef;
}

const MODAL_SIZES = {
  sm: "max-w-[420px]",
  md: "max-w-[560px]",
  lg: "max-w-[720px]",
  xl: "max-w-[960px]",
} as const;

export interface ModalProps {
  open?: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: keyof typeof MODAL_SIZES;
  className?: string;
  bodyClassName?: string;
  hideClose?: boolean;
  closeLabel?: string;
}

export function Modal({
  open = true,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
  bodyClassName,
  hideClose = false,
  closeLabel = "Close dialog",
}: ModalProps) {
  const mounted = useMounted();
  const active = open && mounted;
  const panelRef = useDialogBehavior(active, onClose);
  const titleId = React.useId();
  const shouldReduceMotion = useReducedMotion();

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {active && (
        <motion.div
          key="admin-modal-scrim"
          className="fixed inset-0 z-[100000] flex items-center justify-center bg-[rgba(17,17,17,0.45)] p-4"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: "easeOut" }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.975, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 6 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 440, damping: 36, mass: 0.9 }
            }
            className={cn(
              "flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-[12px] border border-[var(--admin-border-strong)] bg-[var(--admin-elevated)] shadow-[var(--admin-shadow-popover)] focus:outline-none",
              MODAL_SIZES[size],
              className
            )}
          >
        {(title || !hideClose) && (
          <div className="flex items-start justify-between gap-4 border-b border-[var(--admin-border)] px-5 py-4">
            <div className="min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="font-heading text-[16px] font-semibold leading-6 tracking-[-0.01em] text-[var(--admin-text-primary)]"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p className="mt-0.5 text-[12px] leading-5 text-[var(--admin-text-muted)]">{description}</p>
              )}
            </div>
            {!hideClose && (
              <IconButton aria-label={closeLabel} onClick={onClose} size="sm">
                <X size={16} />
              </IconButton>
            )}
          </div>
        )}
        <div className={cn("min-h-0 flex-1 overflow-y-auto admin-scroll p-5", bodyClassName)}>{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--admin-border)] px-5 py-4">
            {footer}
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

const DRAWER_WIDTHS = {
  md: "max-w-[460px]",
  lg: "max-w-[620px]",
  xl: "max-w-[780px]",
} as const;

export interface DrawerProps {
  open?: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: keyof typeof DRAWER_WIDTHS;
  className?: string;
  bodyClassName?: string;
}

export function Drawer({
  open = true,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
  bodyClassName,
}: DrawerProps) {
  const mounted = useMounted();
  const active = open && mounted;
  const panelRef = useDialogBehavior(active, onClose);
  const titleId = React.useId();
  const shouldReduceMotion = useReducedMotion();

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {active && (
        <motion.div
          key="admin-drawer-scrim"
          className="fixed inset-0 z-[100000] flex justify-end bg-[rgba(17,17,17,0.45)]"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: "easeOut" }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            initial={shouldReduceMotion ? false : { opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 440, damping: 38, mass: 0.9 }
            }
            className={cn(
              "flex h-full w-full flex-col border-l border-[var(--admin-border-strong)] bg-[var(--admin-elevated)] shadow-[var(--admin-shadow-popover)] focus:outline-none",
              DRAWER_WIDTHS[size],
              className
            )}
          >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--admin-border)] px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2
                id={titleId}
                className="font-heading text-[16px] font-semibold leading-6 tracking-[-0.01em] text-[var(--admin-text-primary)]"
              >
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-[12px] leading-5 text-[var(--admin-text-muted)]">{description}</p>
            )}
          </div>
          <IconButton aria-label="Close panel" onClick={onClose} size="sm">
            <X size={16} />
          </IconButton>
        </div>
        <div className={cn("min-h-0 flex-1 overflow-y-auto admin-scroll p-5", bodyClassName)}>{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--admin-border)] px-5 py-4">
            {footer}
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export interface ConfirmDialogProps {
  open?: boolean;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  isConfirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export function ConfirmDialog({
  open = true,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
  isConfirming = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={isConfirming}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            loading={isConfirming}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
