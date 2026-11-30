'use client'

import { useState, type FormEvent, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Leaf, ShieldCheck } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

type AuthMode = 'sign-in' | 'sign-up'

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter()
  const isSignUp = mode === 'sign-up'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setPending(true)

    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password })

      if (result.error) {
        setError(isSignUp
          ? 'We could not create your account with those details. Please check them and try again.'
          : 'We could not sign you in with those details. Check your email and password and try again.')
        return
      }

      router.push('/')
      router.refresh()
    } catch {
      setError('We could not complete that request. Please check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  const handleCompositionKey = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
      event.preventDefault()
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="auth-title">
        <aside className="auth-story">
          <Link href="/sign-in" className="auth-brand">
            <span className="auth-brand-icon"><Leaf size={22} aria-hidden="true" /></span>
            <span>rythuvoice</span>
          </Link>
          <div className="auth-story-copy">
            <span className="auth-eyebrow">YOUR FARM, IN YOUR HANDS</span>
            <h2>Your farm.<br />Your language.<br /><span>Your voice.</span></h2>
            <p>Practical farm tools and thoughtful guidance, made for the way you work.</p>
          </div>
          <div className="auth-story-footer"><ShieldCheck size={16} aria-hidden="true" /><span>Your farm records stay private to your account.</span></div>
          <div className="auth-orbit auth-orbit-one" aria-hidden="true" />
          <div className="auth-orbit auth-orbit-two" aria-hidden="true" />
        </aside>

        <div className="auth-content">
          <div className="auth-mobile-brand"><span className="auth-brand-icon"><Leaf size={20} aria-hidden="true" /></span><span>rythuvoice</span></div>
          <div className="auth-heading">
            <span className="auth-eyebrow">{isSignUp ? 'JOIN RYTHUVOICE' : 'WELCOME BACK'}</span>
            <h1 id="auth-title">{isSignUp ? 'Create your account' : 'Sign in to your farm'}</h1>
            <p>{isSignUp ? 'Start building a farm workspace that is yours.' : 'Your farm workspace is ready when you are.'}</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} onKeyDown={handleCompositionKey}>
            {isSignUp && (
              <label className="auth-field" htmlFor="auth-name">
                <span>Your name</span>
                <input id="auth-name" name="name" type="text" autoComplete="name" value={name} onChange={event => setName(event.target.value)} maxLength={80} required />
              </label>
            )}
            <label className="auth-field" htmlFor="auth-email">
              <span>Email address</span>
              <input id="auth-email" name="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={event => setEmail(event.target.value)} maxLength={254} required />
            </label>
            <label className="auth-field" htmlFor="auth-password">
              <span>Password</span>
              <input id="auth-password" name="password" type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} minLength={8} maxLength={128} required />
              {isSignUp && <small>Use at least 8 characters.</small>}
            </label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={pending}>
              <span>{pending ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}</span>
              {!pending && <ArrowRight size={17} aria-hidden="true" />}
            </button>
          </form>

          <p className="auth-switch">
            {isSignUp ? 'Already have an account?' : 'New to RythuVoice?'}{' '}
            <Link href={isSignUp ? '/sign-in' : '/sign-up'}>{isSignUp ? 'Sign in' : 'Create an account'}</Link>
          </p>
          {!isSignUp && <p className="auth-demo-link"><Link href="/demo">Explore a sample farm without signing in</Link></p>}
          <p className="auth-language-note">Telugu · Hindi · English · Tamil · Kannada</p>
        </div>
      </section>
    </main>
  )
}
