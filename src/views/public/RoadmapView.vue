<script setup>
import { features, plannedFeatures } from '../../constants/publicContent'
import FeatureCard from '../../components/marketing/FeatureCard.vue'
</script>
<template>
  <div class="marketing-container marketing-document">
    <RouterLink class="marketing-text-link" to="/">← Back to BUTLR</RouterLink
    ><span class="marketing-eyebrow">GROWING THOUGHTFULLY</span>
    <h1>One thoughtful step<br />at a time.</h1>
    <p class="marketing-lead">
      A clear look at what you can use now, and what we hope to build next.
    </p>
    <section>
      <span class="marketing-available">Available today · Early access</span>
      <h2>Your personal organizer.</h2>
      <div class="marketing-feature-grid">
        <FeatureCard v-for="feature in features" :key="feature.title" :feature="feature" />
      </div>
    </section>
    <section>
      <span class="marketing-planned">Planned · Not currently available</span>
      <h2>From managing tasks to getting them done.</h2>
      <p>
        These are areas we intend to explore, not release commitments. There are no announced
        delivery dates. AI output and automation would require reviewed integrations and your
        authorization.
      </p>
      <div class="marketing-roadmap-grid">
        <article v-for="[title, text] in plannedFeatures" :key="title">
          <span class="marketing-eyebrow">FUTURE VISION</span>
          <h3>{{ title }}</h3>
          <p>{{ text }}</p>
        </article>
      </div>
    </section>
    <blockquote>
      Automate the repetitive. Assist with the complicated. Remind about the unavoidable.
    </blockquote>
    <RouterLink class="marketing-button" to="/register">Explore early access ↗</RouterLink>
  </div>
</template>
