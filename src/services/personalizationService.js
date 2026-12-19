import { assistantPresets } from '../constants/assistantPresets'
import { backgroundPresets } from '../constants/backgroundPresets'
export const preferenceDefaults = Object.freeze({
  assistant_preset: 'sebastian',
  assistant_name: 'Sebastian',
  assistant_personality: 'professional',
  communication_style: 'formal',
  preferred_form_of_address: null,
  dashboard_background: 'classic',
  contrast_overlay: 'balanced',
  reduced_transparency: false,
  theme: 'light',
  ai_enabled: false,
  ai_briefings_enabled: false,
  ai_context_enabled: false,
})
export const personalities = ['professional', 'supportive', 'analytical', 'friendly']
export const communicationStyles = ['formal', 'friendly', 'concise']
export const preferenceChoices = {
  assistant_preset: assistantPresets.map((p) => p.id),
  assistant_personality: personalities,
  communication_style: communicationStyles,
  dashboard_background: backgroundPresets.map((p) => p.id),
  contrast_overlay: ['gentle', 'balanced', 'strong'],
  theme: ['light', 'dark', 'system'],
}
export function preferenceSnapshot(user = {}) {
  const result = { ...preferenceDefaults }
  for (const key of Object.keys(result)) if (user[key] !== undefined) result[key] = user[key]
  for (const [key, choices] of Object.entries(preferenceChoices))
    if (!choices.includes(result[key])) result[key] = preferenceDefaults[key]
  result.reduced_transparency = result.reduced_transparency === true
  for (const key of ['ai_enabled', 'ai_briefings_enabled', 'ai_context_enabled'])
    result[key] = result[key] === true
  result.assistant_name =
    typeof result.assistant_name === 'string' && result.assistant_name.trim()
      ? result.assistant_name
      : 'Sebastian'
  result.preferred_form_of_address =
    typeof result.preferred_form_of_address === 'string'
      ? result.preferred_form_of_address.slice(0, 60)
      : null
  return result
}
export function validatePreferencePatch(input) {
  // GUARDRAIL: Legacy image data may remain stored, but new custom images have no supported path.
  if (Object.hasOwn(input, 'avatar_reference'))
    throw new Error('Custom image uploads are unavailable.')
  const patch = {}
  for (const key of Object.keys(preferenceDefaults))
    if (Object.hasOwn(input, key)) patch[key] = input[key]
  for (const [key, choices] of Object.entries(preferenceChoices))
    if (key in patch && !choices.includes(patch[key]))
      throw new Error('Choose a valid appearance or assistant preference.')
  for (const key of ['ai_enabled', 'ai_briefings_enabled', 'ai_context_enabled'])
    if (key in patch && typeof patch[key] !== 'boolean')
      throw new Error('Choose a valid AI preference.')
  if ('reduced_transparency' in patch && typeof patch.reduced_transparency !== 'boolean')
    throw new Error('Choose a valid transparency preference.')
  if ('assistant_name' in patch) {
    if (
      typeof patch.assistant_name !== 'string' ||
      !patch.assistant_name.trim() ||
      patch.assistant_name.trim().length > 60
    )
      throw new Error('Assistant name must contain 1–60 characters.')
    patch.assistant_name = patch.assistant_name.trim()
  }
  if ('preferred_form_of_address' in patch && patch.preferred_form_of_address !== null) {
    if (
      typeof patch.preferred_form_of_address !== 'string' ||
      patch.preferred_form_of_address.trim().length > 60
    )
      throw new Error('Use a form of address of at most 60 characters.')
    patch.preferred_form_of_address = patch.preferred_form_of_address.trim() || null
  }
  return patch
}
