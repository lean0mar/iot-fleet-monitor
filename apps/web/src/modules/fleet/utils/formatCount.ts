import { DISPLAY_LOCALE } from '@/modules/core/constants';

export const formatCount = (count: number): string => count.toLocaleString(DISPLAY_LOCALE);
