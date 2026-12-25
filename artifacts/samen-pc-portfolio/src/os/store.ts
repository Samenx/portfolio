import { useSyncExternalStore } from 'react';

export function createStore<T extends object>(initial: T, persistKey?: string) {
  let state = initial;
  if (persistKey) {
    try { state = { ...initial, ...JSON.parse(localStorage.getItem(persistKey) ?? '{}') }; } catch { /* corrupt or blocked storage */ }
  }
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => { listeners.add(listener); return () => void listeners.delete(listener); };
  return {
    get: () => state,
    set(next: Partial<T> | ((current: T) => Partial<T>)) {
      state = { ...state, ...(typeof next === 'function' ? next(state) : next) };
      if (persistKey) try { localStorage.setItem(persistKey, JSON.stringify(state)); } catch { /* storage full or blocked */ }
      listeners.forEach((listener) => listener());
    },
    /** The selector must return a stable reference for an unchanged state. */
    use<S>(select: (state: T) => S): S { return useSyncExternalStore(subscribe, () => select(state)); },
  };
}
