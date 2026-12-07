'use client'

import Script from 'next/script'
import * as React from 'react'

import { env } from '@/env.mjs'

// Cloudflare Turnstile: proves a human submitted the form before the API sends
// an email to the address typed in it. Most visitors never see a challenge.

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      callback: (token: string) => void
      'expired-callback': () => void
      'error-callback': () => void
      theme?: 'auto' | 'light' | 'dark'
      language?: string
      size?: 'normal' | 'flexible' | 'compact'
    },
  ) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

// Without a site key the widget is skipped, and so is the check: the API only
// enforces it once TURNSTILE_SECRET_KEY is set.
export const isCaptchaEnabled = Boolean(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)

export function useCaptcha() {
  const [token, setToken] = React.useState<string | null>(null)
  const widgetRef = React.useRef<{ reset: () => void }>(null)

  const reset = React.useCallback(() => {
    setToken(null)
    widgetRef.current?.reset()
  }, [])

  return {
    token,
    // Ready to submit: solved, or no CAPTCHA configured.
    isReady: !isCaptchaEnabled || Boolean(token),
    // A token is single-use: call after every submit attempt.
    reset,
    widget: <Turnstile ref={widgetRef} onToken={setToken} />,
  }
}

interface TurnstileProps {
  onToken: (token: string | null) => void
}

const Turnstile = React.forwardRef<{ reset: () => void }, TurnstileProps>(
  function Turnstile({ onToken }, ref) {
    const containerRef = React.useRef<HTMLDivElement>(null)
    const widgetIdRef = React.useRef<string>()
    const onTokenRef = React.useRef(onToken)
    onTokenRef.current = onToken
    const [isScriptReady, setIsScriptReady] = React.useState(false)

    React.useImperativeHandle(ref, () => ({
      reset() {
        if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current)
      },
    }))

    React.useEffect(() => {
      const siteKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
      if (!siteKey || !isScriptReady || !containerRef.current) return
      if (!window.turnstile) return

      const widgetId = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: (token) => onTokenRef.current(token),
        'expired-callback': () => onTokenRef.current(null),
        'error-callback': () => onTokenRef.current(null),
        theme: 'auto',
        language: 'pt-br',
        size: 'flexible',
      })
      widgetIdRef.current = widgetId

      return () => {
        window.turnstile?.remove(widgetId)
        widgetIdRef.current = undefined
      }
    }, [isScriptReady])

    if (!isCaptchaEnabled) return null

    return (
      <>
        <Script
          src={SCRIPT_URL}
          strategy="afterInteractive"
          onReady={() => setIsScriptReady(true)}
        />
        <div ref={containerRef} className="min-h-[65px]" />
      </>
    )
  },
)
