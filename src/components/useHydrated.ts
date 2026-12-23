import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False in the server HTML and before hydration. True after React attaches the event handlers. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
