import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'
import { VApp } from 'vuetify/components/VApp'
import { VBtn } from 'vuetify/components/VBtn'
import { VIcon } from 'vuetify/components/VIcon'
import { Ripple } from 'vuetify/directives'

// ARCHITECTURE: Theme colors mirror tokens.css; review both when changing the palette.
export const vuetify = createVuetify({
  components: { VApp, VBtn, VIcon },
  directives: { Ripple },
  theme: {
    defaultTheme: 'butlrLight',
    themes: {
      butlrDark: {
        dark: true,
        colors: { primary: '#baa8f3', background: '#171722', surface: '#222230', error: '#ffacba' },
      },
      butlrLight: {
        dark: false,
        colors: { primary: '#765be8', background: '#f8f7ff', surface: '#ffffff', error: '#b53e56' },
      },
    },
  },
  defaults: { VBtn: { rounded: 'lg', elevation: 0 }, VCard: { rounded: 'xl', elevation: 0 } },
})
