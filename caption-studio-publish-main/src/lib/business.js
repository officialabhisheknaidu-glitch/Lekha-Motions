// Public build settings only. Never substitute a personal phone or guessed address.
export const legalBusinessName = import.meta.env.VITE_LEGAL_BUSINESS_NAME?.trim() || 'Lekha Captions'
export const legalBusinessAddress = import.meta.env.VITE_LEGAL_BUSINESS_ADDRESS?.trim() || ''
export const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL?.trim() || 'support@lekhacaptions.com'
export const grievanceOfficerName = import.meta.env.VITE_GRIEVANCE_OFFICER_NAME?.trim() || ''
export const grievanceEmail = import.meta.env.VITE_GRIEVANCE_EMAIL?.trim() || supportEmail
export const supportPhone = import.meta.env.VITE_SUPPORT_PHONE?.trim() || ''
export const grievancePhone = import.meta.env.VITE_GRIEVANCE_PHONE?.trim() || ''

export const deletionNotice = 'Account deletion is permanent. We keep a minimal record of the account ID, request time and status with no automatic expiry to prevent accidental reactivation. Support, payment and security records, cached transcripts and backups may remain as described in the Privacy Policy.'
