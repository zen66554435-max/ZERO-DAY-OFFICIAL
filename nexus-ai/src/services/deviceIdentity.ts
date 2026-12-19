const STORAGE_KEY = 'nexus.deviceId'

export function getNexusDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY)
    if (existing && /^[a-zA-Z0-9-]{16,64}$/.test(existing)) return existing
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 14)}`
    window.localStorage.setItem(STORAGE_KEY, id)
    return id
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 14)}`
  }
}
