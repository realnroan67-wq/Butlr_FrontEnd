// ARCHITECTURE: Preset IDs resolve only to bundled assets, never editable image paths.
export const assistantPresets = [
  {
    id: 'sebastian',
    name: 'Sebastian',
    description: 'The classic butler · elegant and composed.',
    personality: 'professional',
    style: 'formal',
    image: '/images/butler-marketing.webp',
  },
  {
    id: 'celeste',
    name: 'Celeste',
    description: 'The elegant assistant · patient and attentive.',
    personality: 'supportive',
    style: 'formal',
    image: '/images/characters/celeste.webp',
  },
  {
    id: 'arthur',
    name: 'Arthur',
    description: 'The strategist · analytical and precise.',
    personality: 'analytical',
    style: 'concise',
    image: '/images/characters/arthur.webp',
  },
  {
    id: 'luna',
    name: 'Luna',
    description: 'The friendly assistant · warm and encouraging.',
    personality: 'friendly',
    style: 'friendly',
    image: '/images/characters/luna.webp',
  },
]
export const assistantPreset = (id) =>
  assistantPresets.find((p) => p.id === id) || assistantPresets[0]
