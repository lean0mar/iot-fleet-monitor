import { useId, useRef, useState } from 'react';
import { Button } from '@/modules/core/components';

interface IRebootControlProps {
  deviceName: string;
  isDisabled: boolean;
  onReboot: () => void;
}

const focusOnMount = (element: HTMLElement | null): void => element?.focus();

export const RebootControl = ({ deviceName, isDisabled, onReboot }: IRebootControlProps) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const questionId = useId();
  const isOpen = isConfirming && !isDisabled;

  const close = (): void => {
    setIsConfirming(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <Button
        ref={triggerRef}
        className="mt-7 self-start"
        aria-expanded={isOpen}
        aria-disabled={isDisabled}
        onClick={() => {
          if (!isDisabled) setIsConfirming(true);
        }}
      >
        Reboot
      </Button>
      {isOpen && (
        <fieldset
          aria-labelledby={questionId}
          className="flex w-full flex-col gap-3 rounded-lg border border-ink-700 bg-ink-850 p-3"
        >
          <p id={questionId} className="text-sm text-ink-100">
            Reboot {deviceName}? It stops reporting for a few seconds.
          </p>
          <div className="flex gap-2">
            <Button
              tone="danger"
              onClick={() => {
                onReboot();
                close();
              }}
            >
              Reboot now
            </Button>
            <Button ref={focusOnMount} onClick={close}>
              Cancel
            </Button>
          </div>
        </fieldset>
      )}
    </>
  );
};
