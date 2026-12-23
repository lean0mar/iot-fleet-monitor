export const isKeyOf = <T extends object>(map: T, value: PropertyKey): value is keyof T => Object.hasOwn(map, value);
