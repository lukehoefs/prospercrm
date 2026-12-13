'use client';

import { useSyncExternalStore } from 'react';

const noop = () => () => {};

/** The network demo's data lives in this browser (localStorage), which the
 *  server can't see, so these screens render only on the client. */
export function ClientOnly({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  if (!mounted) {
    return (
      <div className="space-y-3" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded bg-black/5" />
        <div className="h-24 animate-pulse rounded bg-black/5" />
        <div className="h-64 animate-pulse rounded bg-black/5" />
      </div>
    );
  }
  return <>{children}</>;
}
