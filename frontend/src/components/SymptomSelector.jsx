import React, { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import symptoms from '../symptoms.json'
import { predictSymptoms } from '../services/api'
import PredictionResults from './PredictionResults'
import SymptomGuidance, { symptomLabel } from './SymptomGuidance'
import './symptoms.css'

const options = [...symptoms].sort()
const models = { logistic_regression: 'Logistic Regression', random_forest: 'Random Forest' }

export default function SymptomSelector() {
  const [selected, setSelected] = useState([])
  const [model, setModel] = useState('')
  const [result, setResult] = useState({})
  const showGuidance = selected.length <= 2 || result.requested

  async function predict() {
    if (selected.length < 2) {
      setResult({ error: 'Select at least two symptoms to get a prediction.' })
      return
    }
    if (!model) {
      setResult({ error: 'Choose a model before predicting.' })
      return
    }
    setResult({ requested: true, loading: true })
    try {
      setResult({ requested: true, ...await predictSymptoms(selected, model) })
    } catch {
      setResult({ requested: true, error: 'Could not reach the prediction service. Please try again.' })
    }
  }

  function toggle(id) {
    setResult({})
    setSelected(current => current.includes(id)
      ? current.filter(value => value !== id)
      : [...current, id])
  }

  return <>
  <details className="symptoms">
    <summary>
      Select symptoms for prediction
      <small>{selected.length} selected</small>
      <ChevronDown className="chevron" size={20}/>
    </summary>
    <div className="symptom-content">
      <div className="symptom-tools">
        <small>Select all that apply.</small>
        <button className="link" disabled={!selected.length || result.loading} onClick={() => { setSelected([]); setResult({}) }}>Clear all</button>
      </div>
      <div className="symptom-grid" role="group" aria-label="Symptoms">
        {options.map(id => <button key={id} type="button" disabled={result.loading} aria-pressed={selected.includes(id)} onClick={() => toggle(id)}>
          {symptomLabel(id)}
        </button>)}
      </div>
      <label className="model-picker">
        Prediction model (required)
        <select required disabled={result.loading} value={model} onChange={event => {
          setModel(event.target.value)
          setResult({})
        }}>
          <option value="" disabled>Choose a model</option>
          {Object.entries(models).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <div className="symptom-tools">
        <small aria-live="polite">{showGuidance
          ? 'Only selected symptoms are sent for prediction.'
          : 'Click Predict to see symptom guidance and predictions.'}</small>
        <button className="primary" disabled={result.loading} onClick={predict}>
          {result.loading ? 'Checking…' : 'Predict'}
        </button>
      </div>
    </div>
  </details>
  {result.error && <div role="alert" className="care-alert">{result.error}</div>}
  {result.predictions && <PredictionResults predictions={result.predictions} model={models[model]}/>}
  <SymptomGuidance selected={selected} warningsOnly={!showGuidance}/>
  </>
}
