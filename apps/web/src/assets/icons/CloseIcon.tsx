interface ICloseIconProps {
  className?: string;
}

export const CloseIcon = ({ className }: ICloseIconProps) => (
  <svg viewBox="0 0 20 20" className={className} aria-hidden>
    <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
