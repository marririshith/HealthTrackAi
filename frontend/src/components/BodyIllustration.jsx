import React from 'react'

// Mirror one continuous contour so the shoulders, arms and legs stay connected.
export default function BodyIllustration({ band, gender }) {
  const size = band ?? 1
  const male = band !== null && gender === 'Male'
  const female = band !== null && gender === 'Female'
  const waist = (male ? 26 : female ? 20 : 22) + size * 6
  const hip = (male ? 29 : female ? 36 : 30) + size * 5
  const shoulder = (male ? 45 : female ? 35 : 38) + size * 4
  const hand = (male ? 75 : 69) + size * 7
  const calf = (male ? 30 : female ? 27 : 28) + size * 2
  const neck = male ? 14 : female ? 10 : 12
  const side = `M0 12 C21 12 22 33 17 46 Q14 54 11 56
    L${neck} 65 C18 72 ${shoulder} 69 ${shoulder+4} 89
    Q${shoulder+10} 111 ${hand-9} 151 L${hand+4} 195
    Q${hand+16} 224 ${hand+8} 223 L${hand-4} 208
    Q${hand-7} 219 ${hand-9} 210 L${hand-10} 196
    Q${hand-26} 164 ${hand-28} 150 L${shoulder-9} 113
    Q${waist} 142 ${waist} 153
    C${waist} 167 ${hip} 179 ${hip} 204
    Q${hip+3} 235 ${calf} 275
    C${calf+8} 304 ${calf-4} 327 23 353
    Q22 361 32 371 Q36 379 10 377
    Q6 375 9 354 L${8-size} 313 Q${4-size/2} 300 6 274
    Q1 243 0 212 Z`
  return <svg className="figure" viewBox="-150 0 300 400" role="img"
    aria-label={band === null ? 'General human outline' : 'Illustrative adult BMI silhouette'}>
    <defs>
      <linearGradient id="bodyFill" x1="0" y1="0" x2="0.5" y2="1">
        <stop stopColor="#51d5bb"/><stop offset=".5" stopColor="#079a90"/><stop offset="1" stopColor="#105673"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke="#93dace">
      <circle cy="196" r="142" strokeDasharray="3 6"/>
      <circle cy="196" r="119" opacity=".6"/>
      <circle cy="196" r="94" opacity=".4"/>
    </g>
    <ellipse cy="378" rx="63" ry="7" fill="#118a80" opacity=".15"/>
    <g fill="url(#bodyFill)">
      <path d={side}/><path transform="scale(-1 1)" d={side}/>
    </g>
    <path d="M-22 103 H-9 L-4 94 L2 113 L9 99 L13 103 H22" stroke="white" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none"/>
  </svg>
}
