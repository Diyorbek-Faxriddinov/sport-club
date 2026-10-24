import { CircleAlert, TriangleAlert } from 'lucide-react';
import { useConfirmStore } from '@/store/confirm';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { Modal } from './Modal';

/** Ilovada bitta marta joylanadi; `confirm()` chaqiruvlariga javob beradi. */
export function ConfirmHost() {
  const options = useConfirmStore((s) => s.options);
  const close = useConfirmStore((s) => s.close);
  const tone = options?.tone ?? 'danger';
  const Icon = tone === 'danger' ? TriangleAlert : CircleAlert;

  return (
    <Modal
      open={!!options}
      onClose={() => close(false)}
      size="sm"
      title={options?.title}
      description={options?.description}
      icon={
        <div
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-2xl',
            tone === 'danger' && 'bg-rose-500/12 text-rose-500',
            tone === 'warning' && 'bg-amber-500/15 text-amber-500',
            tone === 'default' && 'bg-brand-500/12 text-brand-500',
          )}
        >
          <Icon className="size-5" />
        </div>
      }
      footer={
        <>
          <Button variant="outline" onClick={() => close(false)}>
            {options?.cancelText ?? 'Bekor qilish'}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={() => close(true)} data-autofocus>
            {options?.confirmText ?? 'Tasdiqlash'}
          </Button>
        </>
      }
    />
  );
}
