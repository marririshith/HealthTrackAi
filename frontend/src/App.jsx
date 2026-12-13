import React, { useState, useEffect } from 'react'
import { LockKeyhole } from 'lucide-react'
import AuthPage from './components/AuthPage'
import Header from './components/Header'
import { currentUser, logout, saveProfile } from './services/auth'
import WelcomePage from './components/WelcomePage'
import ProfileSetup from './components/ProfileSetup'
import ProfileWelcome from './components/ProfileWelcome'
import HealthDashboard from './components/HealthDashboard'
import { loadLegacyProfile, removeLegacyProfile } from './utils/profileStorage'

export default function App() {
  const [user, setUser] = useState(undefined)
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user === null || busy) return
    let active = true
    async function check() {
      try {
        const account = await currentUser()
        if (active && (user === undefined || account?.email !== user.email)) {
          setUser(account)
          setFailure('')
        }
      } catch (err) {
        if (active) setFailure(err.message)
      }
    }
    if (user === undefined) check()
    const timer = setInterval(check, 60000)
    window.addEventListener('focus', check)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [user, busy])

  async function signOut() {
    setBusy(true)
    try {
      await logout()
      setUser(null)
    } catch (err) {
      setFailure(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (failure || !user) return <div className="shell">
    <Header/>
    <main>
      {failure ? <>
        <p role="alert">{failure}</p>
        <button className="primary" onClick={() => window.location.reload()}>Retry</button>
      </> : user === undefined ? <p role="status">Checking your session…</p> :
        <AuthPage onLogin={account => setUser({ ...account, freshLogin: true })}/>}
    </main>
  </div>

  return <ProfileFlow key={user.email} user={user} onLogout={signOut} busy={busy}/>
}

function ProfileFlow({ user, onLogout, busy }) {
  const [profile, setProfile] = useState(user.profile)
  const [legacy, setLegacy] = useState(() => user.profile ? null : loadLegacyProfile(user.email))
  const [saving, setSaving] = useState(false)
  const [welcome, setWelcome] = useState(Boolean(user.freshLogin))
  const [editing, setEditing] = useState(false)
  const [returning, setReturning] = useState(Boolean(profile))
  const [error, setError] = useState('')
  const [dashboard, setDashboard] = useState(false)
  const step = welcome ? 1 : editing ? 2 : dashboard ? 4 : profile ? 3 : 1
  const edit = () => { setError(''); setEditing(true) }

  useEffect(() => {
    document.querySelector('h1')?.focus()
    window.scrollTo(0, 0)
  }, [step])

  async function changeProfile(next) {
    setSaving(true)
    setError('')
    try {
      const saved = await saveProfile(user.email, next)
      setProfile(saved.profile)
      if (legacy || !next) removeLegacyProfile(user.email)
      setLegacy(null)
      setReturning(false)
      setEditing(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return <div className="shell">
    <Header onLogout={onLogout} busy={busy || saving} onProfile={() => {
      setWelcome(false)
      setDashboard(false)
      setEditing(!profile)
      setError('')
    }}>
      {step !== 4 &&
      <div className="steps" aria-label={`Step ${step} of 3`}>
        {[1,2,3].map(n => <b key={n} className={step === n ? 'active' : ''}/>)}
      </div>}
    </Header>
    <main aria-busy={saving}>
      {saving && <p role="status">Updating your profile…</p>}
      <div inert={saving || busy}>
      {editing
        ? <ProfileSetup profile={profile} legacy={legacy} onSave={changeProfile} onCancel={() => { setError(''); setEditing(false) }}/>
        : dashboard
          ? <HealthDashboard profile={profile}/>
        : profile && !welcome
          ? <ProfileWelcome profile={profile} returning={returning} onEdit={edit} onDelete={() => changeProfile(null)} onContinue={() => setDashboard(true)}/>
          : <WelcomePage onStart={() => { setWelcome(false); setEditing(!profile) }}/>}
      </div>
      {error && <p role="alert">{error}</p>}
    </main>
    {!editing && !dashboard && (
      <footer><LockKeyhole size={16}/>Your profile is saved to your account.</footer>
    )}
  </div>
}
