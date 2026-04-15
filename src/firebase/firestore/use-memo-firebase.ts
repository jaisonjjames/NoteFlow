
'use client';

import { useMemo } from 'react';

/**
 * A utility hook to stabilize Firebase references (Collection, Document, Query).
 */
export function useMemoFirebase<T>(factory: () => T, deps: React.DependencyList): T {
  return useMemo(factory, deps);
}
