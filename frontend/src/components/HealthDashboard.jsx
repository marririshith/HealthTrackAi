import React from 'react'
import { Activity, CalendarDays, Pencil, Ruler, Scale, UserRound } from 'lucide-react'
import { getBMI } from '../utils/bmi'
import BodyIllustration from './BodyIllustration'
import SymptomSelector from './SymptomSelector'
import './dashboard.css'

export default function HealthDashboard({ profile, onEdit }) {
  const { name, age, gender, weight, height, activity } = profile
  const { value, category, band } = getBMI(profile)
  const details = [
    [CalendarDays, 'Age', age + ' years'],
    [UserRound, 'Gender', gender || 'Not provided'],
    [Scale, 'Weight', weight + ' kg'],
    [Ruler, 'Height', height + ' cm'],
  ]
  if (activity) details.push([Activity, 'Activity level', activity])
  return <section className="dashboard">
    <div className="greeting">
      <div><h1 tabIndex={-1}>Hello, <span>{name}!</span></h1>
        <p>Here’s your health overview.</p></div>
      <button className="link" onClick={onEdit}><Pencil size={17}/>Edit Profile</button>
    </div>
    <div className="overview">
      <dl className="metrics">
        {details.map(([Icon, label, detail]) => <div key={label} className={Icon === Activity ? 'activity' : undefined}>
          <dt><Icon size={19}/>{label}</dt><dd>{detail}</dd>
        </div>)}
        <div className="index">
          <dt>Body mass index (BMI)</dt>
          <dd>{value}{category && <span data-category={category}>{category}</span>}</dd>
          <small>{category ? 'BMI is a screening measure, not a diagnosis.' : 'Adult BMI categories apply from age 20.'}</small>
        </div>
      </dl>
      <figure>
        <BodyIllustration band={band} gender={gender}/>
        <figcaption>{category ? 'Illustration based on your BMI range. Your body shape may differ.' : 'General illustration. Adult BMI ranges aren’t used for this age.'}</figcaption>
      </figure>
    </div>
    <SymptomSelector/>
  </section>
}
