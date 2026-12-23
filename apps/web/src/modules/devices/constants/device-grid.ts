export const DEVICE_GRID_CLASSES = 'grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3';

export const XL_GRID_COLUMNS_CLASS_MAP = {
  4: 'xl:grid-cols-4',
} as const;

export const DEVICE_GRID_XL_COLUMNS: keyof typeof XL_GRID_COLUMNS_CLASS_MAP = 4;

export const DEVICE_GRID_XL_COLUMNS_CLASS = XL_GRID_COLUMNS_CLASS_MAP[DEVICE_GRID_XL_COLUMNS];

export const DEVICE_AREA_LIST_CLASSES = `flex flex-col gap-6 xl:grid xl:gap-x-3 xl:gap-y-6 ${DEVICE_GRID_XL_COLUMNS_CLASS}`;

export const DEVICE_AREA_SECTION_CLASSES = 'flex flex-col gap-3 xl:grid xl:grid-cols-subgrid xl:content-start';

export const DEVICE_AREA_HEADER_CLASSES = 'flex items-baseline gap-3 xl:col-span-full';

export const DEVICE_AREA_CARDS_CLASSES = `${DEVICE_GRID_CLASSES} xl:contents`;

export const DEVICE_GRID_SKELETON_AREA_COUNT = 2;

export const DEVICE_GRID_SKELETON_CARDS_PER_AREA = 4;

export const DEVICE_GRID_SKELETON_AREAS = Array.from({ length: DEVICE_GRID_SKELETON_AREA_COUNT }, (_, areaIndex) => ({
  key: `area-skeleton-${areaIndex}`,
  cardKeys: Array.from(
    { length: DEVICE_GRID_SKELETON_CARDS_PER_AREA },
    (_, cardIndex) => `device-skeleton-${areaIndex}-${cardIndex}`,
  ),
}));
