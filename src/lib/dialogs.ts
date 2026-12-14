import { create } from 'zustand';

export interface PromptOptions {
  title: string;
  label?: string;
  initial?: string;
  confirmLabel?: string;
  placeholder?: string;
}
export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

interface DialogState {
  prompt: (PromptOptions & { resolve: (v: string | null) => void }) | null;
  confirm: (ConfirmOptions & { resolve: (v: boolean) => void }) | null;
}

export const useDialogStore = create<DialogState>(() => ({ prompt: null, confirm: null }));

export const promptText = (o: PromptOptions) =>
  new Promise<string | null>((resolve) => useDialogStore.setState({ prompt: { ...o, resolve } }));

export const confirmDialog = (o: ConfirmOptions) =>
  new Promise<boolean>((resolve) => useDialogStore.setState({ confirm: { ...o, resolve } }));
