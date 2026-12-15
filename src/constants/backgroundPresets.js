// PERFORMANCE: Selection cards use thumbnails; only the active environment resolves a full image.
export const backgroundPresets = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'A clean, distraction-free lavender workspace.',
    image: null,
    thumbnail: null,
  },
  ...[
    ['grand_study', 'The Grand Study', 'Warm wood, tall windows and a private library.'],
    ['midnight_city', 'Midnight City', 'A quiet penthouse above the illuminated skyline.'],
    ['serenity_garden', 'Serenity Garden', 'Soft daylight, greenery and peaceful water.'],
    ['rainy_retreat', 'Rainy Retreat', 'Warm interiors and rain over distant mountains.'],
  ].map(([id, name, description]) => ({
    id,
    name,
    description,
    image: `/images/environments/${id}.webp`,
    thumbnail: `/images/environments/thumbnails/${id}.webp`,
  })),
]
export const backgroundPreset = (id) =>
  backgroundPresets.find((p) => p.id === id) || backgroundPresets[0]
export const overlayLevels = { gentle: 0.48, balanced: 0.62, strong: 0.76 }
