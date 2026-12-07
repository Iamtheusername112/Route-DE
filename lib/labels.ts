export const scenarioCategoryLabels = {
  shift_handover: "Shift handover",
  pflegeplanung: "Care planning",
  patient_intake: "Patient intake",
  doctor_call: "Call to the doctor",
} as const;

export const milestoneCategoryLabels = {
  language: "Language",
  documents: "Documents",
  finances: "Finances",
  embassy: "Embassy",
} as const;

export function scenarioCategoryLabel(category: string): string {
  return category in scenarioCategoryLabels
    ? scenarioCategoryLabels[category as keyof typeof scenarioCategoryLabels]
    : category;
}

export function milestoneCategoryLabel(category: string): string {
  return category in milestoneCategoryLabels
    ? milestoneCategoryLabels[category as keyof typeof milestoneCategoryLabels]
    : category;
}
