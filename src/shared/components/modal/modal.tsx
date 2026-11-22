import type { ReactNode } from "react";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  maxWidthClassName?: string;
};

export function Modal({ isOpen, onClose, children, maxWidthClassName = "max-w-md" }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="absolute inset-0" onClick={onClose} />
      <div className={`relative z-10 w-full ${maxWidthClassName} rounded-lg bg-white p-6 shadow-lg`}>
        {children}
      </div>
    </div>
  );
}
