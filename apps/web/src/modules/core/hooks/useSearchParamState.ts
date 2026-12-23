import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import type { SearchParamSetter } from '../interfaces';

export const useSearchParamState = (name: string): [string | null, SearchParamSetter] => {
  const [searchParams, setSearchParams] = useSearchParams();

  const setValue = useCallback<SearchParamSetter>(
    (value, update) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value === null) next.delete(name);
          else next.set(name, value);
          return next;
        },
        { replace: update?.replace ?? value === null, state: update?.state },
      );
    },
    [name, setSearchParams],
  );

  return [searchParams.get(name), setValue];
};
