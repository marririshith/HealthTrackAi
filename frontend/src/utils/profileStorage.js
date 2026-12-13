const key = "healthtrack.profile.v1";

export const genders = [
  "Female",
  "Male",
  "Non-binary",
  "Other",
  "Prefer not to say",
];
export const activities = [
  "Sedentary",
  "Lightly active",
  "Moderately active",
  "Very active",
  "Extremely active",
];

export function validate(profile, { allowLegacyGender = false } = {}) {
  const errors = {};
  if (
    typeof profile.name !== "string" ||
    !profile.name.trim() ||
    profile.name.length > 100
  )
    errors.name = "Enter your full name.";
  if (!Number.isInteger(profile.age) || profile.age < 1 || profile.age > 100)
    errors.age = "Enter a whole age from 1 to 125.";
  if (
    !Number.isFinite(profile.weight) ||
    profile.weight < 1 ||
    profile.weight > 200
  )
    errors.weight = "Enter a weight from 1 to 700 kg.";
  if (
    !Number.isFinite(profile.height) ||
    profile.height < 30 ||
    profile.height > 250
  )
    errors.height = "Enter a height from 30 to 300 cm.";
  if (
    !genders.includes(profile.gender) &&
    !(allowLegacyGender && !profile.gender)
  )
    errors.gender = "Select a gender option.";
  if (profile.activity && !activities.includes(profile.activity))
    errors.activity = "Choose a listed option.";
  return errors;
}

export function loadProfile() {
  try {
    const profile = JSON.parse(localStorage.getItem(key));
    return profile &&
      !Object.keys(validate(profile, { allowLegacyGender: true })).length
      ? profile
      : null;
  } catch {
    return null;
  }
}

export function storeProfile(profile) {
  if (profile) localStorage.setItem(key, JSON.stringify(profile));
  else localStorage.removeItem(key);
}
