export function getBMI({ weight, height, age }) {
  const value = weight / (height / 100) ** 2
  const band = age < 20 ? null : [18.5, 25, 30, 35, 40, Infinity].findIndex(limit => value < limit)
  const category = band === null ? null : ['Underweight', 'Healthy weight', 'Overweight'][band] ?? 'Obesity'
  return { value: value.toFixed(1), category, band }
}
