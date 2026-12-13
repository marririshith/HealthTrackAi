export async function predictSymptoms(symptoms, model) {
  const response = await fetch('/api/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symptoms, model }),
    signal: AbortSignal.timeout(15000),
  })
  const data = await response.json()
  if (response.status === 400 && typeof data.error === 'string') {
    return { error: data.error }
  }
  if (!response.ok || !Array.isArray(data.predictions) || data.predictions.length !== 3 ||
      !data.predictions.every(row => row?.condition?.trim() && Number.isFinite(row.confidence))) {
    throw new Error('Invalid prediction response')
  }
  return { predictions: data.predictions }
}
