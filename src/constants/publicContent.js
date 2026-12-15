export const siteOrigin = 'https://butlr-front-end.vercel.app'
export const socialImage = `${siteOrigin}/images/butlr-social.jpg`
export const publicPages = {
  '/': {
    title: 'BUTLR — Your Personal Digital Butler',
    description:
      'Organize your tasks, manage deadlines, and take control of your day with BUTLR, your personal digital assistant.',
    index: true,
  },
  '/roadmap': {
    title: 'Product Roadmap · BUTLR',
    description:
      'See what BUTLR offers today and the personal assistance, automation, and integrations planned for future releases.',
    index: true,
  },
  '/privacy': {
    title: 'Privacy Policy — Pending Publication · BUTLR',
    description: 'The BUTLR privacy policy is awaiting review and publication.',
    index: false,
  },
  '/terms': {
    title: 'Terms of Service — Pending Publication · BUTLR',
    description: 'The BUTLR terms of service are awaiting review and publication.',
    index: false,
  },
}
// BUSINESS RULE: Current claims map to implemented organizer features; roadmap items are proposals.
export const features = [
  {
    icon: 'tasks',
    title: 'A place for every responsibility',
    text: 'Capture tasks, add notes and estimates, and track progress from the first step to done.',
  },
  {
    icon: 'grid',
    title: 'Organized your way',
    text: 'Group tasks into your own categories. Use priorities, search, and filters to find what needs attention.',
  },
  {
    icon: 'calendar',
    title: 'Deadlines in perspective',
    text: 'See your month, upcoming responsibilities, and overdue tasks without losing the bigger picture.',
  },
  {
    icon: 'spark',
    title: 'A thoughtful daily briefing',
    text: 'Get a rule-based overview drawn from your tasks and deadlines. A clear starting point for your day.',
  },
  {
    icon: 'chart',
    title: 'Progress you can see',
    text: 'Keep completed, pending, and overdue work in view with summaries derived from your workspace.',
  },
  {
    icon: 'person',
    title: 'A butler that feels like yours',
    text: 'Choose an assistant name and image, then make your workspace comfortable with light, dark, or system appearance.',
  },
]
export const plannedFeatures = [
  [
    'AI-powered personal assistance',
    'Explore conversational help grounded in the responsibilities you choose to share.',
  ],
  [
    'Intelligent task prioritization',
    'Explore suggestions for what to focus on next, with your decisions staying in your hands.',
  ],
  ['Workflow automation', 'Build toward authorized workflows for repetitive responsibilities.'],
  [
    'Automated email correspondence',
    'Prepare correspondence with explicit approval before consequential delivery.',
  ],
  [
    'Scheduled submissions',
    'Explore authorized scheduling with clear delivery and completion records.',
  ],
  ['Recurring accomplishment reports', 'Turn progress into repeatable summaries and reports.'],
  ['Document generation', 'Explore drafts and useful documents from approved information.'],
  [
    'Third-party integrations',
    'Connect supported services through reviewed, authorized integrations.',
  ],
]
