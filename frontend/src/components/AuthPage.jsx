import React, { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRoundPlus } from 'lucide-react'
import { login, signup } from '../services/auth'
import heart from '../heart.svg'
import './auth.css'

export default function AuthPage({ onLogin }) {
  const [creating, setCreating] = useState(false)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function switchMode(form, message = '') {
    form.elements.password.value = ''
    setCreating(!creating)
    setVisible(false)
    setError('')
    setNotice(message)
    form.elements.email.focus()
  }

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const { email, password, confirm } = Object.fromEntries(new FormData(form))
    setNotice('')
    if (creating && [...password.trim()].length < 8) return setError('Use at least 8 characters for your password.')
    if (creating && password !== confirm) return setError('Passwords do not match.')
    setBusy(true)
    setError('')
    try {
      if (creating) {
        await signup({ email, password })
        switchMode(form, 'Account created. Log in with your new password.')
      } else {
        onLogin(await login({ email, password }))
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return <section className="auth-layout">
    <img src={heart} alt=""/>
    <form className="panel auth-form" onSubmit={submit}>
      {creating ? <UserRoundPlus size={32}/> : <LockKeyhole size={32}/>}
      <h1>{creating ? 'Create an account' : 'Log in'}</h1>
      <p>{creating ? 'Use your email to join HealthTrack AI.' : 'Enter your email and password to continue.'}</p>
      <label>Email address
        <input name="email" type="email" autoComplete="username" required readOnly={busy}/>
      </label>
      <label htmlFor="password">Password</label>
      <div className="password-field">
        <input id="password" name="password" type={visible ? 'text' : 'password'} required
          readOnly={busy} maxLength={128} autoComplete={creating ? 'new-password' : 'current-password'}/>
        <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={19}/> : <Eye size={19}/>}
        </button>
      </div>
      {creating && <>
        <small>Use 8–128 characters.</small>
        <label>Confirm password
          <input name="confirm" type="password" autoComplete="new-password" required readOnly={busy} maxLength={128}/>
        </label>
      </>}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? 'Please wait…' : creating ? 'Create account' : 'Log in'} <ArrowRight size={19}/>
      </button>
      <div className="auth-switch">
        {creating ? 'Already have an account?' : 'New to HealthTrack AI?'}
        <button type="button" className="link" disabled={busy} onClick={e => switchMode(e.currentTarget.form)}>
          {creating ? 'Log in' : 'Sign up'}
        </button>
      </div>
    </form>
  </section>
}
