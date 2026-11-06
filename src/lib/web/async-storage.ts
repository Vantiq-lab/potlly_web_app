/**
 * Minimal AsyncStorage stand-in backed by localStorage, so mobile lib files
 * that persist small JSON blobs can be ported unchanged. Every call tolerates
 * storage being unavailable (private mode, SSR) by acting as empty.
 */
function store(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

const AsyncStorage = {
  async getItem(key: string): Promise<string | null> {
    return store()?.getItem(key) ?? null
  },
  async setItem(key: string, value: string): Promise<void> {
    try {
      store()?.setItem(key, value)
    } catch {
      // Quota or blocked storage: drop the write.
    }
  },
  async removeItem(key: string): Promise<void> {
    store()?.removeItem(key)
  },
  async multiGet(keys: string[]): Promise<Array<[string, string | null]>> {
    const s = store()
    return keys.map((k) => [k, s?.getItem(k) ?? null])
  },
  async multiSet(pairs: Array<[string, string]>): Promise<void> {
    for (const [k, v] of pairs) await AsyncStorage.setItem(k, v)
  },
}

export default AsyncStorage
