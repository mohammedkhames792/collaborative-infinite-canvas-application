import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useDialogStore } from '@/lib/dialogs';

function PromptDialog() {
  const prompt = useDialogStore((s) => s.prompt);
  const [value, setValue] = useState('');
  useEffect(() => setValue(prompt?.initial ?? ''), [prompt]);
  const close = (v: string | null) => {
    prompt?.resolve(v);
    useDialogStore.setState({ prompt: null });
  };
  return (
    <Modal open={!!prompt} onClose={() => close(null)} title={prompt?.title} className="max-w-md">
      <form
        className="space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) close(value.trim());
        }}
      >
        {prompt?.label && <label className="block text-xs font-medium text-muted">{prompt.label}</label>}
        <input
          autoFocus
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setValue(e.target.value)}
          placeholder={prompt?.placeholder}
          maxLength={80}
          className="h-10 w-full rounded-lg border border-line bg-app/60 px-3 text-sm text-fg outline-none focus:border-primary focus:ring-2 focus:ring-primary/25"
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => close(null)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={!value.trim()}>
            {prompt?.confirmLabel ?? 'Save'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ConfirmDialog() {
  const confirm = useDialogStore((s) => s.confirm);
  const close = (v: boolean) => {
    confirm?.resolve(v);
    useDialogStore.setState({ confirm: null });
  };
  return (
    <Modal open={!!confirm} onClose={() => close(false)} title={confirm?.title} className="max-w-md">
      <div className="space-y-5 p-5">
        <p className="text-sm text-muted">{confirm?.message}</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button variant={confirm?.danger ? 'danger' : 'primary'} onClick={() => close(true)} autoFocus>
            {confirm?.confirmLabel ?? 'Confirm'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function DialogHost() {
  return (
    <>
      <PromptDialog />
      <ConfirmDialog />
    </>
  );
}
