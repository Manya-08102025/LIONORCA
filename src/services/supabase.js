import { createClient } from '@supabase/supabase-js'

const URL_STORAGE_KEY = 'lionorca_supabase_url'
const ANON_KEY_STORAGE_KEY = 'lionorca_supabase_anon_key'

const DEFAULT_SUPABASE_URL = 'https://fuqlchwlmvbgmhvxnnza.supabase.co'
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_n4BbRQle8Fl8uOvhYbLs8Q_YJyWt6oF'

export const SUPABASE_REGION = 'ap-south-1'

export function isValidSupabaseUrl(url) {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false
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
  if (envUrl && isValidSupabaseUrl(envUrl)) {
    return envUrl.replace(/\/+$/, '')
  }

  if (typeof window !== 'undefined') {
    const fromStorage = localStorage.getItem(URL_STORAGE_KEY)?.trim()
    if (fromStorage && isValidSupabaseUrl(fromStorage)) {
      return fromStorage.replace(/\/+$/, '')
    }
  }

  return DEFAULT_SUPABASE_URL
}

export function saveSupabaseUrl(url) {
  if (typeof window === 'undefined') return
  const trimmed = url ? url.trim().replace(/\/+$/, '') : ''
  if (trimmed && isValidSupabaseUrl(trimmed)) {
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

  return DEFAULT_SUPABASE_ANON_KEY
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

export const supabaseUrl = getSupabaseUrl()
export const isAnonKeySet = Boolean(getSupabaseAnonKey())
export const isSupabaseConfigured = hasSupabaseConfig()
export const SUPABASE_PROJECT_ID = getSupabaseProjectId()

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
  const url = (urlOverride ?? getSupabaseUrl()).trim()
  const key = (keyOverride ?? getSupabaseAnonKey()).trim()

  if (!url || !isValidSupabaseUrl(url)) {
    return {
      ok: false,
      status: 'unconfigured',
      message: 'Supabase URL is not configured or invalid.',
    }
  }

  if (!key) {
    return {
      ok: false,
      status: 'missing_key',
      message: 'Supabase Anon/Publishable Key is missing.',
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
        message: `Reached ${host}, but the API key was rejected (HTTP ${res.status}).`,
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
      message: `Cannot reach ${host}. Check your internet/DNS connection or verify the Supabase project is active.`,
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
    return `Unable to reach ${host}. Check your internet/DNS or verify your Supabase configuration.`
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
    throw new Error('Supabase Storage is not configured. Connect an active Supabase URL & key first.')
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
