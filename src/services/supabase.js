import { createClient } from '@supabase/supabase-js'

const URL_STORAGE_KEY = 'lionorca_supabase_url'
const ANON_KEY_STORAGE_KEY = 'lionorca_supabase_anon_key'

// Known retired/non-existent project hosts that must never be used silently
const DEPRECATED_SUPABASE_HOSTS = ['fuqlchwlmvbgmhvxnnza.supabase.co']

export const SUPABASE_REGION = 'ap-south-1'

export function isDeprecatedSupabaseHost(url) {
  if (!url) return false
  const lower = url.toLowerCase()
  return DEPRECATED_SUPABASE_HOSTS.some((host) => lower.includes(host))
}

export function isValidSupabaseUrl(url) {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed || isDeprecatedSupabaseHost(trimmed)) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' && Boolean(parsed.hostname)
  } catch {
    return false
  }
}

export function getSupabaseUrl() {
  const envUrl =
    typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_URL?.trim() : ''
  if (envUrl) {
    return isDeprecatedSupabaseHost(envUrl) ? '' : envUrl.replace(/\/+$/, '')
  }

  if (typeof window !== 'undefined') {
    const fromStorage = localStorage.getItem(URL_STORAGE_KEY)?.trim()
    if (fromStorage) {
      if (isDeprecatedSupabaseHost(fromStorage)) {
        localStorage.removeItem(URL_STORAGE_KEY)
        return ''
      }
      return fromStorage.replace(/\/+$/, '')
    }
  }
  return ''
}

export function saveSupabaseUrl(url) {
  if (typeof window === 'undefined') return
  const trimmed = url ? url.trim().replace(/\/+$/, '') : ''
  if (trimmed && !isDeprecatedSupabaseHost(trimmed)) {
    localStorage.setItem(URL_STORAGE_KEY, trimmed)
  } else {
    localStorage.removeItem(URL_STORAGE_KEY)
  }
}

export function getSupabaseAnonKey() {
  const envKey =
    typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_ANON_KEY?.trim() : ''
  if (envKey) return envKey

  if (typeof window !== 'undefined') {
    const fromStorage = localStorage.getItem(ANON_KEY_STORAGE_KEY)?.trim()
    if (fromStorage) return fromStorage
  }
  return ''
}

export function saveSupabaseAnonKey(key) {
  if (typeof window === 'undefined') return
  if (key && key.trim()) {
    localStorage.setItem(ANON_KEY_STORAGE_KEY, key.trim())
  } else {
    localStorage.removeItem(ANON_KEY_STORAGE_KEY)
  }
}

export function clearSupabaseConfig() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(URL_STORAGE_KEY)
  localStorage.removeItem(ANON_KEY_STORAGE_KEY)
}

export function hasSupabaseConfig() {
  return Boolean(isValidSupabaseUrl(getSupabaseUrl()) && getSupabaseAnonKey())
}

export function getSupabaseProjectId(urlOverride = null) {
  const url = urlOverride ?? getSupabaseUrl()
  if (!url) return ''
  try {
    const host = new URL(url).hostname
    return host.split('.')[0] || ''
  } catch {
    return ''
  }
}

// Backwards-compatible snapshots (prefer dynamic helpers above)
export const supabaseUrl = getSupabaseUrl()
export const isAnonKeySet = Boolean(getSupabaseAnonKey())
export const isSupabaseConfigured = hasSupabaseConfig()
export const SUPABASE_PROJECT_ID = getSupabaseProjectId()

// Create a Supabase client only when both URL and key are validly configured
export function createConfiguredClient(customKey = null, customUrl = null) {
  const url = (customUrl ?? getSupabaseUrl()).trim()
  const key = (customKey ?? getSupabaseAnonKey()).trim()
  if (!isValidSupabaseUrl(url) || !key) {
    return null
  }
  return createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    },
  })
}

export function getClient() {
  return createConfiguredClient()
}

export const supabase = createConfiguredClient()

/**
 * Verify that the configured Supabase host actually resolves and responds.
 */
export async function checkSupabaseHealth(urlOverride = null, keyOverride = null) {
  const rawEnvUrl =
    typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SUPABASE_URL?.trim() : ''
  const url = (urlOverride ?? getSupabaseUrl()).trim()
  const key = (keyOverride ?? getSupabaseAnonKey()).trim()

  if (isDeprecatedSupabaseHost(rawEnvUrl) || isDeprecatedSupabaseHost(url)) {
    return {
      ok: false,
      status: 'unreachable',
      message:
        'Configured Supabase host is retired/non-existent. Update VITE_SUPABASE_URL with an active project URL.',
    }
  }

  if (!url || !isValidSupabaseUrl(url)) {
    return {
      ok: false,
      status: 'unconfigured',
      message: 'Supabase URL is not configured. Using local fallback mode.',
    }
  }

  if (!key) {
    return {
      ok: false,
      status: 'missing_key',
      message: 'Supabase Anon Key is missing. Paste your anon key or use local fallback mode.',
    }
  }

  const host = (() => {
    try {
      return new URL(url).hostname
    } catch {
      return url
    }
  })()

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timeoutId = controller ? setTimeout(() => controller.abort(), 5000) : null

    const res = await fetch(`${url}/auth/v1/health`, {
      method: 'GET',
      headers: { apikey: key },
      signal: controller?.signal,
    })

    if (timeoutId) clearTimeout(timeoutId)

    if (res.ok) {
      return {
        ok: true,
        status: 'connected',
        message: `Connected to Supabase (${getSupabaseProjectId(url)})`,
      }
    }
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        status: 'invalid_key',
        message: `Reached ${host}, but the Anon Key was rejected (HTTP ${res.status}).`,
      }
    }
    return {
      ok: false,
      status: 'error',
      message: `Supabase health check returned HTTP ${res.status}.`,
    }
  } catch {
    return {
      ok: false,
      status: 'unreachable',
      message: `Cannot reach ${host}. The project may be paused/deleted or blocked by DNS/network.`,
    }
  }
}

export function formatSupabaseError(err, urlOverride = null) {
  const raw = err?.message || String(err || '')
  const url = (urlOverride ?? getSupabaseUrl()).trim()
  const host = (() => {
    try {
      return url ? new URL(url).hostname : 'Supabase'
    } catch {
      return url || 'Supabase'
    }
  })()

  if (
    /failed to fetch|networkerror|load failed|fetch failed|enotfound|err_name_not_resolved/i.test(
      raw
    )
  ) {
    return `Unable to reach ${host}. Check your internet/DNS or update your Supabase URL & Anon Key below.`
  }
  return raw || 'Authentication failed. Please check your credentials.'
}

/**
 * Upload an image file directly to Supabase Storage
 * Tries the 'public-assets' bucket (or 'media' / 'images'),
 * and returns the public CDN URL.
 */
export async function uploadImageToSupabase(file, bucketName = 'public-assets') {
  if (!file) throw new Error('No file provided for upload')

  const client = getClient()
  if (!client) {
    throw new Error('Supabase Storage is not configured. Connect an active Supabase URL & Anon Key first.')
  }

  const fileExt = file.name ? file.name.split('.').pop() : 'jpg'
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`
  const filePath = `uploads/${fileName}`

  const bucketsToTry = [bucketName, 'media', 'images', 'cms']
  let lastError = null

  for (const b of bucketsToTry) {
    try {
      const { data, error } = await client.storage
        .from(b)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        })

      if (!error && data) {
        const { data: publicData } = client.storage.from(b).getPublicUrl(filePath)
        if (publicData?.publicUrl) {
          return publicData.publicUrl
        }
      }
      lastError = error
    } catch (e) {
      lastError = e
    }
  }

  console.warn('Supabase storage upload note:', lastError?.message || lastError)
  throw lastError || new Error('Failed to upload image to Supabase Storage')
}
