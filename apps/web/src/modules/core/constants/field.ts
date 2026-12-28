export const FIELD_CLASSES = 'h-10 rounded-md border bg-ink-900 px-3 text-sm text-ink-100';
export const FIELD_LABEL_CLASSES = 'text-sm font-medium text-ink-300';

export const getFieldBorderClass = (hasError: boolean): string => (hasError ? 'border-alert' : 'border-ink-500');
