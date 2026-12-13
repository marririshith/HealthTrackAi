import React from 'react'

const messages = {
  itching: 'Try a cool, damp cloth on itchy areas and avoid scratching.',
  skin_rash: 'Call emergency services if the rash does not fade under pressure or comes with sudden swelling of the lips or tongue.',
  nodal_skin_eruptions: 'Have a clinician check skin lumps that grow, hurt or last longer than two weeks.',
  continuous_sneezing: 'Note when sneezing starts and avoid known triggers such as pollen or dust.',
  shivering: 'Seek urgent medical help if you are shivering uncontrollably or feel very unwell.',
  chills: 'Check your temperature if you can. Seek urgent advice if you feel very cold and seriously unwell.',
  joint_pain: 'Rest the joint. Seek urgent care if it feels hot and swollen or you also have a fever.',
  stomach_pain: 'Get emergency help for sudden severe stomach pain. Seek medical advice if pain keeps returning.',
  acidity: 'For heartburn, try finishing your last meal at least three hours before bed.',
  vomiting: 'Take small sips of fluid. Seek urgent care if you cannot keep fluids down.',
  fatigue: 'Keep a regular sleep schedule and see a clinician if tiredness affects daily activities.',
  weight_loss: 'Arrange a medical check if you keep losing weight without trying.',
  cough: 'Rest and drink fluids regularly. Seek urgent care if you cough up blood.',
  high_fever: 'Seek urgent medical advice if your fever is getting worse or does not improve.',
  headache: 'Take breaks from screens. Get emergency help for a sudden, extremely painful headache.',
  nausea: 'Try smaller, more frequent meals and avoid lying down right after eating.',
  abdominal_pain: 'Get emergency help if the pain is sudden and severe or your abdomen hurts when touched.',
  chest_pain: 'Call emergency services now if chest pain persists or comes with sweating, nausea or breathlessness. Otherwise, seek prompt medical advice.',
  breathlessness: 'Call emergency services now if breathing is very difficult, you cannot get words out or your chest feels tight or heavy. Otherwise, seek prompt medical advice.',
  yellowish_skin: 'Seek urgent medical assessment for yellowing of the skin or whites of the eyes.',
  mild_fever: 'Rest, drink fluids regularly and monitor your temperature.',
  sweating: 'Try loose clothing and mention unexplained night sweats to a clinician.',
  runny_nose: 'Ask a pharmacist about a saline nasal spray for nasal irritation.',
  loss_of_appetite: 'Try small portions more often and get medical advice if you are also losing weight.',
  dizziness: 'Lie down until the dizziness passes, then rise slowly. Avoid driving while dizzy.',
}

const priority = ['chest_pain', 'breathlessness', 'yellowish_skin']

export function symptomLabel(id) {
  return id[0].toUpperCase() + id.slice(1).replaceAll('_', ' ')
}

export default function SymptomGuidance({ selected, warningsOnly }) {
  if (!selected.length) return null
  const warnings = priority.filter(id => selected.includes(id))
  if (warningsOnly) return warnings.map(id =>
    <div key={id} className="care-alert" role="alert">
      <strong>{symptomLabel(id)}. </strong>{messages[id]}
    </div>
  )
  const ordered = [
    ...warnings,
    ...selected.filter(id => !priority.includes(id)),
  ]
  return <section className="guidance" aria-label="Symptom guidance">
    <h2>Symptom guidance</h2>
    <ul aria-live="polite" aria-relevant="additions">
      {ordered.map(id => <li key={id} role={priority.includes(id) ? 'alert' : undefined}>
        <strong>{symptomLabel(id)}</strong>
        {messages[id]}
      </li>)}
    </ul>
  </section>
}
