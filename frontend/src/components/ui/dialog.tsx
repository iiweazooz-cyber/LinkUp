import * as RadixDialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  children?: ReactNode;
  footer: ReactNode;
}

/** Confirmation dialog used for Register, Send request, Accept, Reject and Publish event. */
export function ConfirmDialog({ open, onOpenChange, title, description, children, footer }: Props) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <RadixDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(460px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-surface p-6 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.35)]">
          <RadixDialog.Title className="font-display text-[20px] font-semibold leading-7 text-ink">{title}</RadixDialog.Title>
          <RadixDialog.Description className="mt-2 text-[15px] leading-6 text-body">{description}</RadixDialog.Description>
          {children}
          <div className="mt-6 flex justify-end gap-2">{footer}</div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export const DialogClose = RadixDialog.Close;
