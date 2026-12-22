import { useCallback } from 'react';
import { useAsync } from './useAsync';
import { iaRepository } from '../infrastructure/ia.repository';
import type { SeccionGenerada } from '../domain';

export function useDividirLetra() {
  const { loading, error, run } = useAsync();

  const dividirLetra = useCallback(
    (letra: string): Promise<SeccionGenerada[] | null> => run(() => iaRepository.dividirLetra(letra)),
    [run]
  );

  return { loading, error, dividirLetra };
}
