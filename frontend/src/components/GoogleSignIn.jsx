import { useEffect, useRef, useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'

export default function GoogleSignIn({ onCredential, onError, disabled = false }) {
  const buttonContainerRef = useRef(null)
  const [buttonWidth, setButtonWidth] = useState(300)
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()

  useEffect(() => {
    const container = buttonContainerRef.current
    if (!container || !window.ResizeObserver) return undefined

    const resizeObserver = new ResizeObserver(() => {
      setButtonWidth(Math.max(200, Math.min(Math.floor(container.clientWidth), 400)))
    })
    resizeObserver.observe(container)
    return () => resizeObserver.disconnect()
  }, [])

  if (!clientId) {
    return <p role="status" className="text-center text-[10px] text-slate-400">
      Google sign-in is unavailable until VITE_GOOGLE_CLIENT_ID is configured.
    </p>
  }

  return <div ref={buttonContainerRef} className={`flex min-h-10 w-full justify-center overflow-hidden ${disabled ? 'pointer-events-none opacity-60' : ''}`}>
    <GoogleLogin
      onSuccess={response => {
        if (response.credential) onCredential(response.credential)
        else onError('Google did not return an identity credential. Please try again.')
      }}
      onError={() => onError('Google sign-in could not be completed. Please try again.')}
      theme="outline"
      size="large"
      text="continue_with"
      shape="rectangular"
      logo_alignment="left"
      width={String(buttonWidth)}
      useOneTap={false}
    />
  </div>
}
