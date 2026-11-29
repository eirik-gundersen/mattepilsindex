// TTK4115 bruker det felles lageret i src/shared/state. Navnene under er de ttk-koden alltid har brukt.
// Nøklene ligger som før under «ttk4115:» i localStorage, så eksisterende fremgang leses uendret.
import { createStore } from '#/shared/state/store'

export const store = createStore('ttk4115')
export const PREFIX = store.prefix

export const getStored = store.get
export const setStored = store.set
export const updateStored = store.update
export const invalidate = store.invalidate
export const allKeys = store.keys
export const storageAvailable = store.available
export const useStored = store.useStored
export const useSet = store.useSet
export { useHydrated } from '#/shared/state/store'
