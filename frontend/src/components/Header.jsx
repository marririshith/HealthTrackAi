import React, { useEffect, useRef, useState } from 'react'
import { HeartPulse, LogOut, UserRound, ContactRound } from 'lucide-react'
import './header.css'

export default function Header({ children, onLogout, onProfile, busy }) {
  return <header>
    <div className="brand"><i><HeartPulse size={28}/></i>HealthTrack<span>AI</span></div>
    {children}
    {onLogout && <AccountMenu onProfile={onProfile} onLogout={onLogout} busy={busy}/>}
  </header>
}

function AccountMenu({ onProfile, onLogout, busy }) {
  const [open, setOpen] = useState(false)
  const menu = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return
    function outside(event) {
      if (!menu.current?.contains(event.target)) setOpen(false)
    }
    function escape(event) {
      if (event.key === 'Escape') {
        if (menu.current?.contains(document.activeElement)) trigger.current.focus()
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return <div className="account-menu" ref={menu}
    onPointerEnter={e => { if (e.pointerType === 'mouse' && !busy && !open) setOpen('hover') }}
    onPointerLeave={e => { if (e.pointerType === 'mouse' && !menu.current.matches(':focus-within')) setOpen(false) }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <button className="account-icon" ref={trigger} aria-label="Profile menu" disabled={busy}
      aria-expanded={Boolean(open)} aria-controls="profile-actions"
      onClick={() => setOpen(open === 'clicked' ? false : 'clicked')}>
      <UserRound size={23} aria-hidden="true"/>
    </button>
    <div id="profile-actions" hidden={!open}>
      <div className="account-actions">
        <button disabled={busy} onClick={() => { setOpen(false); onProfile() }}>
          <ContactRound size={18}/>View Profile
        </button>
        <button disabled={busy} onClick={() => { setOpen(false); onLogout() }}>
          <LogOut size={18}/>Log out
        </button>
      </div>
    </div>
  </div>
}
