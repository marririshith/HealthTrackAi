import React from 'react'
import { CircleCheck, Pencil, Trash2 } from 'lucide-react'
import { getBMI } from '../utils/bmi'

export default function ProfileWelcome({ profile, returning, onEdit, onDelete, onContinue }) {
  const { name, age, gender, weight, height, activity } = profile
  const { value, category } = getBMI(profile)
  return <section className="panel summary">
    <CircleCheck size={48}/>
    <h1 tabIndex={-1}>{returning ? 'Welcome Back' : "You're All Set"}, {name}!</h1>
    <p>{returning ? 'Good to see you again. Here’s your saved profile.' : 'Welcome to HealthTrack AI. Your profile is ready.'}</p>
    <dl>
      {Object.entries({Age: age + ' years', Gender: gender, Weight: weight + ' kg', Height: height + ' cm', 'Activity level': activity}).map(([label, detail]) =>
        detail ? <div key={label}><dt>{label}</dt><dd>{detail}</dd></div> : null)}
      <div className="bmi"><dt>BMI</dt><dd>{value}{category && ' · ' + category}</dd></div>
    </dl>
    <small>{category ? 'BMI is a screening measure, not a diagnosis.' : 'Adult BMI categories apply from age 20.'}</small>
    <button className="primary" onClick={onContinue}>Continue</button>
    <div className="actions">
      <button className="link" onClick={onEdit}><Pencil size={16}/>Edit Profile</button>
      <button className="link danger" onClick={() => {
        if (window.confirm('Delete your saved profile from your account on all devices? This cannot be undone.')) onDelete()
      }}><Trash2 size={16}/>Delete Profile</button>
    </div>
  </section>
}
