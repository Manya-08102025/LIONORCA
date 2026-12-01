import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { ThemeProvider } from './hooks/useTheme'
import Preloader from './components/Preloader'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import WorkWithUs from './pages/WorkWithUs'
import Architects from './pages/Architects'
import Projects from './pages/Projects'
import Contact from './pages/Contact'
import Footer from './components/Footer'
import LeadModal from './components/LeadModal'
import FloatingWhatsApp from './components/FloatingWhatsApp'
import ProtectedRoute from './components/admin/ProtectedRoute'

const AdminApp = lazy(() => import('./pages/admin/AdminApp'))

export default function App() {
  const [currentPath, setCurrentPath] = useState(() => {
    if (typeof window !== 'undefined') {
      const pathname = window.location.pathname.toLowerCase()
      const search = window.location.search.toLowerCase()
      if (pathname.startsWith('/admin') || pathname.includes('/admin') || search.includes('page=admin') || search.includes('admin')) {
        return pathname.startsWith('/admin') ? pathname : '/admin'
      }
      if (pathname.includes('/work-with-us') || pathname.includes('/partner') || search.includes('page=work-with-us') || search.includes('page=partner')) {
        return '/work-with-us'
      }
      if (pathname.includes('/architects') || search.includes('page=architects') || search.includes('architects')) {
        return '/architects'
      }
      if (pathname.includes('/projects') || search.includes('page=projects') || search.includes('projects') || pathname.includes('/signature-projects')) {
        return '/projects'
      }
      if (pathname.includes('/contact') || search.includes('page=contact') || search.includes('contact')) {
        return '/contact'
      }
      return pathname
    }
    return '/'
  })

  const [isLoading, setIsLoading] = useState(() => {
    if (typeof window !== 'undefined') {
      if (
        window.location.pathname.toLowerCase().includes('/admin') ||
        window.location.search.toLowerCase().includes('admin') ||
        window.location.search.includes('nopreloader') ||
        window.location.search.includes('scroll') ||
        window.__SKIP_PRELOADER__
      ) {
        return false
      }
    }
    return true
  })

  const [isConsultOpen, setIsConsultOpen] = useState(false)
  const [selectedArchitect, setSelectedArchitect] = useState(null)
  const lenisRef = useRef(null)

  // ─── Live Supabase CMS Data Synchronization ───
  const [cmsData, setCmsData] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lionorca_supabase_cms_data')
      if (saved) {
        try {
          return JSON.parse(saved)
        } catch {
          // ignore
        }
      }
    }
    return { architects: null, projects: null, articles: null }
  })

  useEffect(() => {
    // Listen for live updates dispatched by Admin SimpleCmsContext
    const handleCmsUpdate = (e) => {
      if (e.detail) {
        setCmsData(e.detail)
      }
    }
    window.addEventListener('lionorca_cms_updated', handleCmsUpdate)

    // Initial silent fetch from Supabase if configured
    const fetchPublicCms = async () => {
      try {
        const { getClient } = await import('./services/supabase')
        const client = getClient()
        if (!client) return
        const [{ data: archs }, { data: projs }] = await Promise.all([
          client.from('architects').select('*').order('created_at', { ascending: false }),
          client.from('projects').select('*').order('created_at', { ascending: false }),
        ])
        if ((archs && archs.length > 0) || (projs && projs.length > 0)) {
          setCmsData((prev) => ({
            ...prev,
            architects: archs && archs.length > 0 ? archs : prev.architects,
            projects: projs && projs.length > 0 ? projs : prev.projects,
          }))
        }
      } catch {
        // Safe fallback to curated static data
      }
    }
    fetchPublicCms()

    return () => window.removeEventListener('lionorca_cms_updated', handleCmsUpdate)
  }, [])

  useEffect(() => {
    const handleLocationChange = () => {
      const pathname = window.location.pathname.toLowerCase()
      const search = window.location.search.toLowerCase()
      if (pathname.startsWith('/admin') || pathname.includes('/admin') || search.includes('page=admin') || search.includes('admin')) {
        setCurrentPath(pathname.startsWith('/admin') ? pathname : '/admin')
      } else if (pathname.includes('/work-with-us') || pathname.includes('/partner') || search.includes('page=work-with-us') || search.includes('page=partner')) {
        setCurrentPath('/work-with-us')
      } else if (pathname.includes('/architects') || search.includes('page=architects') || search.includes('architects')) {
        setCurrentPath('/architects')
      } else if (pathname.includes('/projects') || search.includes('page=projects') || search.includes('projects') || pathname.includes('/signature-projects')) {
        setCurrentPath('/projects')
      } else if (pathname.includes('/contact') || search.includes('page=contact') || search.includes('contact')) {
        setCurrentPath('/contact')
      } else {
        setCurrentPath(pathname)
      }
    }
    window.addEventListener('popstate', handleLocationChange)

    // Seamless SPA routing for internal navigation
    const handleAnchorClick = (e) => {
      const target = e.target.closest('a')
      if (!target) return
      const href = target.getAttribute('href')
      if (!href) return

      if (href === '/admin' || href.startsWith('/admin')) {
        e.preventDefault()
        window.history.pushState({}, '', href)
        setCurrentPath('/admin')
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (href === '/work-with-us' || href === '/partner') {
        e.preventDefault()
        window.history.pushState({}, '', href)
        setCurrentPath('/work-with-us')
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (href === '/architects') {
        e.preventDefault()
        window.history.pushState({}, '', href)
        setCurrentPath('/architects')
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (href === '/projects' || href === '/signature-projects') {
        e.preventDefault()
        window.history.pushState({}, '', '/projects')
        setCurrentPath('/projects')
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (href === '/contact') {
        e.preventDefault()
        window.history.pushState({}, '', '/contact')
        setCurrentPath('/contact')
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (href === '/' || href === '#' || href === '/index.html' || href === 'index.html') {
        if (currentPath === '/work-with-us' || currentPath === '/admin' || currentPath === '/architects' || currentPath === '/projects' || currentPath === '/contact') {
          e.preventDefault()
          window.history.pushState({}, '', '/')
          setCurrentPath('/')
          window.scrollTo({ top: 0, behavior: 'instant' })
        } else if (href === '/' || href === '/index.html' || href === 'index.html') {
          e.preventDefault()
          window.history.pushState({}, '', '/')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      } else if (href.startsWith('/#') && (currentPath === '/work-with-us' || currentPath === '/admin' || currentPath === '/architects' || currentPath === '/projects')) {
        e.preventDefault()
        const hash = href.replace('/', '')
        window.history.pushState({}, '', '/' + hash)
        setCurrentPath('/')
        setTimeout(() => {
          const el = document.querySelector(hash)
          if (el) el.scrollIntoView({ behavior: 'smooth' })
        }, 100)
      }
    }

    document.addEventListener('click', handleAnchorClick)
    return () => {
      window.removeEventListener('popstate', handleLocationChange)
      document.removeEventListener('click', handleAnchorClick)
    }
  }, [currentPath])

  // ══════════════════════════════════════════════════════════
  // LENIS SMOOTH MOMENTUM SCROLL ENGINE (Disabled on /admin)
  // ══════════════════════════════════════════════════════════
  useEffect(() => {
    if (currentPath === '/admin' || currentPath.startsWith('/admin')) {
      if (lenisRef.current) {
        lenisRef.current.destroy()
        lenisRef.current = null
      }
      return
    }

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
    })

    lenisRef.current = lenis
    if (typeof window !== 'undefined') window.lenis = lenis

    let rafId
    function raf(time) {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }

    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [currentPath])

  // Pause Lenis momentum when modals are active
  useEffect(() => {
    if (!lenisRef.current) return
    if (isConsultOpen) {
      lenisRef.current.stop()
    } else {
      lenisRef.current.start()
    }
  }, [isConsultOpen])

  const handleOpenConsult = (architect = null) => {
    setSelectedArchitect(architect)
    setIsConsultOpen(true)
  }

  const handleCloseConsult = () => {
    setIsConsultOpen(false)
    setSelectedArchitect(null)
  }

  const handleNavigate = (path, hash = '') => {
    if (path === '/admin' || path.startsWith('/admin')) {
      window.history.pushState({}, '', '/admin')
      setCurrentPath('/admin')
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }

    if (path === '/work-with-us' || path === '/partner') {
      window.history.pushState({}, '', '/work-with-us')
      setCurrentPath('/work-with-us')
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }

    if (path === '/architects') {
      window.history.pushState({}, '', '/architects')
      setCurrentPath('/architects')
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }

    if (path === '/projects' || path === '/signature-projects') {
      window.history.pushState({}, '', '/projects')
      setCurrentPath('/projects')
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }

    const targetUrl = hash ? `/${hash}` : '/'
    window.history.pushState({}, '', targetUrl)
    setCurrentPath('/')

    if (hash) {
      setTimeout(() => {
        const el = document.querySelector(hash)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      }, 150)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  // ══════════════════════════════════════════════════════════
  // RENDER ADMIN CMS PORTAL (SECURE & ISOLATED)
  // ══════════════════════════════════════════════════════════
  if (currentPath === '/admin' || currentPath.startsWith('/admin')) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#FBFBFA]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-neutral-300 border-t-neutral-900 rounded-full animate-spin" />
              <span className="text-xs uppercase tracking-wider text-neutral-400 font-sans">
                Loading Admin Portal...
              </span>
            </div>
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    )
  }

  return (
    <ThemeProvider>
      {/* 1. Custom Splash Screen Preloader */}
      {isLoading && <Preloader onComplete={() => setIsLoading(false)} />}

      <div className="min-h-screen bg-[#FCFCFA] text-charcoal font-sans selection:bg-champagne/20 selection:text-charcoal flex flex-col">
        {/* Sticky Header with Authentic Brand Logo */}
        <Navbar
          currentPath={currentPath}
          onOpenConsult={() => handleOpenConsult()}
          onNavigate={handleNavigate}
        />

        {/* ═══════════════════════════════════════════════════
            MAIN ROUTED VIEW
        ═══════════════════════════════════════════════════ */}
        <main className="flex-1">
          {currentPath === '/work-with-us' ? (
            <WorkWithUs />
          ) : currentPath === '/architects' ? (
            <Architects
              onOpenConsult={handleOpenConsult}
              onBack={() => handleNavigate('/', '#architects')}
              architects={cmsData.architects && cmsData.architects.length > 0 ? cmsData.architects : null}
            />
          ) : currentPath === '/projects' || currentPath === '/signature-projects' ? (
            <Projects
              onOpenConsult={handleOpenConsult}
              onBack={() => handleNavigate('/', '')}
              projects={cmsData.projects && cmsData.projects.length > 0 ? cmsData.projects : null}
            />
          ) : currentPath === '/contact' ? (
            <Contact
              onOpenConsult={handleOpenConsult}
            />
          ) : (
            <Home
              onOpenConsult={handleOpenConsult}
              onViewAllArchitects={() => handleNavigate('/architects')}
              onViewAllProjects={() => handleNavigate('/projects')}
              architects={cmsData.architects && cmsData.architects.length > 0 ? cmsData.architects : null}
              projects={cmsData.projects && cmsData.projects.length > 0 ? cmsData.projects : null}
            />
          )}
        </main>

        {/* Footer */}
        <Footer onOpenConsult={() => handleOpenConsult()} />

        {/* Lead Capture Modal */}
        <LeadModal
          isOpen={isConsultOpen}
          onClose={handleCloseConsult}
          preselectedArchitect={selectedArchitect}
        />

        {/* Floating WhatsApp Button */}
        <FloatingWhatsApp />
      </div>
    </ThemeProvider>
  )
}
