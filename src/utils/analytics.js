/**
 * Google Analytics 4 (GA4) & Lead Conversion Tracking
 * 
 * Supports VITE_GA_ID (or NEXT_PUBLIC_GA_ID / placeholder G-XXXXXXXXXX)
 * Configurable via environment variables (e.g. in Vercel or .env)
 */

export const GA_TRACKING_ID =
  (typeof import.meta !== 'undefined' && import.meta.env && (import.meta.env.VITE_GA_ID || import.meta.env.NEXT_PUBLIC_GA_ID)) ||
  ''

/**
 * Initialize GA4 by dynamically injecting gtag.js into <head>
 * Only loads if a valid Measurement ID starting with "G-" is provided.
 */
export function initGA() {
  if (typeof window === 'undefined') return

  const id = (GA_TRACKING_ID || '').trim()
  if (!id || id === 'G-XXXXXXXXXX' || !id.startsWith('G-')) {
    return
  }

  // Prevent duplicate script injection
  if (document.getElementById('ga-gtag-script')) return

  const script = document.createElement('script')
  script.id = 'ga-gtag-script'
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
  document.head.appendChild(script)

  window.dataLayer = window.dataLayer || []
  function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag = gtag

  gtag('js', new Date())
  gtag('config', id, { send_page_view: true })
}

/**
 * Safe Lead Conversion Tracking Helper
 * Fires standard GA4 'generate_lead' event.
 * 
 * @param {string} formType - Label describing the form (e.g. 'Client Consultation', 'Architect Partner')
 */
export function trackLeadConversion(formType) {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    try {
      window.gtag('event', 'generate_lead', {
        event_category: 'Form Submission',
        event_label: formType,
      })
    } catch (err) {
      console.warn('GA4 lead conversion tracking note:', err)
    }
  }
}
