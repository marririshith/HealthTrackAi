import React, { useState, useEffect } from 'react'
import { HeartPulse, LockKeyhole } from 'lucide-react'
import WelcomePage from './components/WelcomePage'
import ProfileSetup from './components/ProfileSetup'
import ProfileWelcome from './components/ProfileWelcome'
import HealthDashboard from './components/HealthDashboard'
import { loadProfile, storeProfile } from './utils/profileStorage'

export default function App() {
  const [profile, setProfile] = useState(loadProfile)
  const [editing, setEditing] = useState(false)
  const [returning, setReturning] = useState(Boolean(profile))
  const [error, setError] = useState('')
  const [dashboard, setDashboard] = useState(false)
  const step = editing ? 2 : dashboard ? 4 : profile ? 3 : 1
  const edit = () => { setError(''); setEditing(true) }

  useEffect(() => {
    document.querySelector('h1')?.focus()
    window.scrollTo(0, 0)
  }, [step])

  function changeProfile(next) {
    try {
      storeProfile(next)
    } catch {
      setError('Could not update your profile. Check browser storage permissions and try again.')
      return
    }
    setError('')
    setProfile(next)
    setReturning(false)
    setEditing(false)
  }

  return <div className="shell">
    <header>
      <div className="brand"><i><HeartPulse size={28}/></i>HealthTrack<span>AI</span></div>
      {step === 4 ? <button className="link" onClick={() => setDashboard(false)}>View Profile</button> :
      <div className="steps" aria-label={`Step ${step} of 3`}>
        {[1,2,3].map(n => <b key={n} className={step === n ? 'active' : ''}/>)}
      </div>}
    </header>
    <main>
      {editing
        ? <ProfileSetup profile={profile} onSave={changeProfile} onCancel={() => { setError(''); setEditing(false) }}/>
        : dashboard
          ? <HealthDashboard profile={profile} onEdit={edit}/>
        : profile
          ? <ProfileWelcome profile={profile} returning={returning} onEdit={edit} onDelete={() => changeProfile(null)} onContinue={() => setDashboard(true)}/>
          : <WelcomePage onStart={() => setEditing(true)}/>}
      {error && <p role="alert">{error}</p>}
    </main>
    {!editing && !dashboard && (
      <footer><LockKeyhole size={16}/>Your profile stays in this browser on this device.</footer>
    )}
  </div>
}
