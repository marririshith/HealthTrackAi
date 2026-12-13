import React, { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { activities, genders, validate } from '../utils/profileStorage'

const fields = [
  ['name', 'Full name', 'Your full name'],
  ['age', 'Age', 'Years'],
  ['gender', 'Gender', 'Select gender', genders],
  ['weight', 'Weight (kg)', 'e.g. 65'],
  ['height', 'Height (cm)', 'e.g. 170'],
  ['activity', 'Activity level', 'Select activity level', activities]
]

export default function ProfileSetup({ profile, legacy, onSave, onCancel }) {
  const [errors, setErrors] = useState({})
  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    data.name = data.name.trim()
    for (const key of ['age', 'weight', 'height']) data[key] = Number(data[key])
    const issues = validate(data)
    setErrors(issues)
    const first = Object.keys(issues)[0]
    if (first) form.elements.namedItem(first).focus()
    else onSave(data)
  }

  return <form className="panel" onSubmit={submit} noValidate>
    <button type="button" className="link" onClick={onCancel}><ArrowLeft size={17}/>{profile ? 'Cancel' : 'Back'}</button>
    <h1 tabIndex={-1}>{profile ? 'Edit your profile' : 'Set up your profile'}</h1>
    <p>We use your height and weight to calculate your BMI.</p>
    {legacy && <p>We found a profile for this email in your browser. Review it and save to move it to your account.</p>}
    <div className="fields">
      {fields.map(([name, label, placeholder, options]) => {
        const props = {
          name, defaultValue: (profile ?? legacy)?.[name] ?? '', required: name !== 'activity',
          'aria-invalid': Boolean(errors[name]),
          'aria-describedby': errors[name] ? name + '-error' : undefined,
          onChange: () => setErrors(prev => ({...prev, [name]: undefined}))
        }
        return <label key={name}>
          {label}{!props.required && <small> (optional)</small>}
          {options ? <select {...props}>
            <option value="">{placeholder}</option>
            {options.map(value => <option key={value}>{value}</option>)}
          </select> : <input {...props} placeholder={placeholder} maxLength={100}
            type={name === 'name' ? 'text' : 'number'} step={name === 'age' ? 1 : 'any'}
            autoComplete={name === 'name' ? 'name' : 'off'}/>}
          {errors[name] && <small role="alert" id={name + '-error'}>{errors[name]}</small>}
        </label>
      })}
    </div>
    <button className="primary">Save Profile <ArrowRight size={20}/></button>
  </form>
}
