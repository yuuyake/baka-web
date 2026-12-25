import * as React from "react";
import { Toaster, toast as sonnerToast } from "sonner";

export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Toaster position="bottom-right" richColors />
      {children}
    </>
  );
}

export function useToast() {
  return {
    toast: (message: string, description?: string) => sonnerToast(message, description ? { description } : undefined),
  };
}
