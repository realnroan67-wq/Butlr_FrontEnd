// Production/dev default to the server; tests and explicit demo mode retain isolated fixtures.
export const httpMode =
  import.meta.env.VITE_PERSISTENCE !== 'demo' && import.meta.env.MODE !== 'test'
