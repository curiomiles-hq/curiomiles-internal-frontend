import { Info } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'

const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

let googleScriptPromise: Promise<void> | null = null

function loadGoogleScript(): Promise<void> {
  if (googleScriptPromise) {
    return googleScriptPromise
  }

  googleScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_SCRIPT_SRC}"]`,
    )

    if (existing) {
      if (window.google?.accounts?.id) {
        resolve()
      } else {
        existing.addEventListener('load', () => resolve(), { once: true })
        existing.addEventListener('error', () => reject(new Error('Google script failed.')), {
          once: true,
        })
      }
      return
    }

    const script = document.createElement('script')
    script.src = GOOGLE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Google script failed to load.'))
    document.head.appendChild(script)
  })

  return googleScriptPromise
}

interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => void
  disabled?: boolean
}

export function GoogleSignInButton({ onCredential, disabled = false }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const credentialHandlerRef = useRef(onCredential)
  const [scriptError, setScriptError] = useState(false)

  useEffect(() => {
    credentialHandlerRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !containerRef.current) {
      return
    }

    let cancelled = false

    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.google?.accounts?.id) {
          return
        }

        const width = Math.min(containerRef.current.clientWidth || 360, 400)
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response.credential) {
              credentialHandlerRef.current(response.credential)
            }
          },
          ux_mode: 'popup',
          context: 'signin',
        })

        containerRef.current.innerHTML = ''
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'left',
          width,
        })
      })
      .catch(() => {
        if (!cancelled) {
          setScriptError(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (!GOOGLE_CLIENT_ID) {
    return (
      <Alert>
        <Info />
        <AlertDescription>
          Google SSO is not configured. Set <code>VITE_GOOGLE_CLIENT_ID</code> to enable
          sign-in.
        </AlertDescription>
      </Alert>
    )
  }

  if (scriptError) {
    return (
      <Alert variant="destructive">
        <Info />
        <AlertDescription>
          Could not load Google sign-in. Check your network and Google client ID.
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div
      ref={containerRef}
      className="flex min-h-10 w-full justify-center sm:justify-start"
      style={{ pointerEvents: disabled ? 'none' : undefined, opacity: disabled ? 0.6 : 1 }}
    />
  )
}
