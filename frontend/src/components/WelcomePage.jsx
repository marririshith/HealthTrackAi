import React from 'react'
import { ArrowRight, Plus, ShieldCheck, ChartNoAxesColumnIncreasing, Sparkle } from 'lucide-react'
import heart from '../heart.svg'

export default function WelcomePage({ onStart }) {
  return <section className="hero">
    <div className="copy">
      <h1 tabIndex={-1}>Your Health<br/><span>Journey</span> Starts<br/>Here.</h1>
      <p>Get to know your health with a personal profile and a simple overview of your body mass index (BMI).</p>
      <button className="primary" onClick={onStart}>Get Started <ArrowRight size={22}/></button>
    </div>
    <div className="art" aria-hidden="true">
      <img src={heart} alt=""/>
      <i className="plus"><Plus strokeWidth={5}/></i>
      <i className="shield"><ShieldCheck/></i>
      <i className="chart"><ChartNoAxesColumnIncreasing strokeWidth={4}/></i>
      <Sparkle className="star"/><Sparkle className="star second"/>
    </div>
  </section>
}
