import React, { useEffect, useRef } from 'react'
import { ChartNoAxesColumn } from 'lucide-react'
import './predictions.css'

export default function PredictionResults({ predictions, model }) {
  const title = useRef(null)
  useEffect(() => {
    title.current.focus({ preventScroll: true })
    title.current.scrollIntoView({ block: 'nearest' })
  }, [])

  return <section className="predictions" aria-labelledby="results-title">
    <h2 id="results-title" ref={title} tabIndex={-1}>
      <ChartNoAxesColumn aria-hidden="true"/>Prediction results
    </h2>
    <p><strong>{model}</strong> ranked these three matches highest among 13 conditions. Model scores don’t measure your personal risk or confirm a diagnosis.</p>
    <ol aria-label="Model scores">
      {predictions.map(({ condition, confidence }) => <li key={condition}>
        <strong>{condition.trim()}</strong>
        <span>{confidence.toFixed(2)}%</span>
        <div aria-hidden="true"><div style={{ width: confidence + '%' }}/></div>
      </li>)}
    </ol>
  </section>
}
