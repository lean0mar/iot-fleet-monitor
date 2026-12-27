export interface ISearchParamUpdate {
  replace?: boolean;
  state?: unknown;
}

export type SearchParamSetter = (value: string | null, update?: ISearchParamUpdate) => void;
