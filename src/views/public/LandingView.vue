<script setup>
import { features } from '../../constants/publicContent'
import MarketingIcon from '../../components/marketing/MarketingIcon.vue'
import FeatureCard from '../../components/marketing/FeatureCard.vue'
import PublicDashboardPreview from '../../components/marketing/PublicDashboardPreview.vue'
</script>
<template>
  <section class="marketing-hero marketing-container">
    <div class="marketing-hero-copy">
      <span class="marketing-eyebrow"
        ><i aria-hidden="true" />EARLY ACCESS · A LITTLE LESS ON YOUR MIND</span
      >
      <h1>More than a to-do list.<br />Your <em>personal butler.</em></h1>
      <p class="marketing-lead">
        Organize your responsibilities, stay ahead of deadlines, and make room for what truly
        matters.
      </p>
      <div class="marketing-actions">
        <RouterLink class="marketing-button" to="/register"
          >Get started for free <MarketingIcon name="arrow" /></RouterLink
        ><a class="marketing-text-link" href="#features"
          >Explore features <span aria-hidden="true">↓</span></a
        >
      </div>
      <p class="marketing-microcopy">A calm personal workspace. Free during early access.</p>
    </div>
    <div class="marketing-hero-art">
      <div class="marketing-orbit" aria-hidden="true" />
      <picture
        ><source :srcset="'/images/butler-marketing.webp'" type="image/webp" />
        <img
          :src="'/images/butler-hero-v2.png'"
          alt="BUTLR’s personal butler, ready to help you organize your day"
          width="512"
          height="768"
          fetchpriority="high"
          decoding="async"
      /></picture>
      <div class="marketing-floating-note">
        <span class="marketing-icon"><MarketingIcon name="check" /></span
        ><span>One place for your day.<small>A little room to breathe.</small></span>
      </div>
      <span class="marketing-art-caption">At your service. At your pace.</span>
    </div>
  </section>
  <section class="marketing-container marketing-product" aria-labelledby="product-preview-title">
    <div class="marketing-section-heading">
      <span class="marketing-eyebrow">A CLEARER PICTURE OF YOUR DAY</span>
      <h2 id="product-preview-title">Less juggling. More <em>headspace.</em></h2>
      <p>Your tasks, deadlines, and daily overview—together in one thoughtful workspace.</p>
    </div>
    <PublicDashboardPreview />
  </section>
  <section id="features" class="marketing-section marketing-container">
    <div class="marketing-section-heading">
      <span class="marketing-eyebrow">AVAILABLE TODAY</span>
      <h2>Small details.<br />A more organized day.</h2>
      <p>Practical tools to help you keep track of what matters, without adding to the noise.</p>
    </div>
    <div class="marketing-feature-grid">
      <FeatureCard v-for="feature in features" :key="feature.title" :feature="feature" />
    </div>
  </section>
  <section id="how-it-works" class="marketing-section marketing-how">
    <div class="marketing-container">
      <div class="marketing-section-heading">
        <span class="marketing-eyebrow">MAKE YOURSELF AT HOME</span>
        <h2>A calmer day starts<br />with three simple steps.</h2>
      </div>
      <ol class="marketing-steps">
        <li>
          <span>01</span>
          <h3>Create your account.</h3>
          <p>Register, verify your email, and settle into your own personal workspace.</p>
        </li>
        <li>
          <span>02</span>
          <h3>Organize your responsibilities.</h3>
          <p>Add tasks, choose priorities, and give your deadlines a place to live.</p>
        </li>
        <li>
          <span>03</span>
          <h3>Let BUTLR help you stay on track.</h3>
          <p>Check your daily briefing, review what’s ahead, and see your progress.</p>
        </li>
      </ol>
    </div>
  </section>
  <section class="marketing-section marketing-container marketing-meet">
    <div class="marketing-meet-art">
      <span class="marketing-eyebrow">YOUR OWN LITTLE CORNER</span
      ><img
        :src="'/images/butler-marketing.webp'"
        alt="The original BUTLR assistant character"
        width="512"
        height="768"
        loading="lazy"
        decoding="async"
      /><span class="marketing-name-tag">Hello, I’m <strong>your butler.</strong></span>
    </div>
    <div>
      <span class="marketing-eyebrow">MEET YOUR BUTLER</span>
      <h2>A familiar face.<br />A workspace that’s yours.</h2>
      <p>
        Give your assistant a name. Keep the original character or upload an image of your own.
        Choose the appearance that feels right for you.
      </p>
      <p>
        Today, your butler helps you see your responsibilities clearly with task-based briefings and
        summaries. Conversational AI is part of our future vision.
      </p>
      <RouterLink class="marketing-text-link" to="/register"
        >Make it yours <MarketingIcon name="arrow"
      /></RouterLink>
    </div>
  </section>
  <section class="marketing-section marketing-vision">
    <div class="marketing-container">
      <div class="marketing-section-heading">
        <span class="marketing-eyebrow">THE VISION · PLANNED, NOT AVAILABLE YET</span>
        <h2>From managing tasks<br />to <em>getting them done.</em></h2>
        <p>
          We’re starting with a thoughtful organizer. Our longer-term vision is an assistant that
          helps you act—with your permission.
        </p>
      </div>
      <div class="marketing-vision-grid">
        <article>
          <span class="marketing-available">Available today</span>
          <h3>A home for your responsibilities.</h3>
          <p>Tasks, categories, deadlines, daily briefings, and a customizable assistant.</p>
        </article>
        <article class="marketing-vision-future">
          <span class="marketing-planned">Future releases</span>
          <h3>Thoughtful help with what comes next.</h3>
          <p>
            AI assistance, task prioritization, workflow automation, correspondence, submissions,
            reports, documents, and integrations.
          </p>
          <RouterLink class="marketing-text-link" to="/roadmap"
            >Explore the roadmap <MarketingIcon name="arrow"
          /></RouterLink>
        </article>
      </div>
      <p class="marketing-philosophy">
        Automate the repetitive. Assist with the complicated.<br />Remind about the unavoidable.
      </p>
    </div>
  </section>
  <section class="marketing-section marketing-container marketing-early">
    <span class="marketing-eyebrow">LET’S BUILD SOMETHING THOUGHTFUL</span>
    <h2>Early days.<br />Room to grow, together.</h2>
    <p>
      BUTLR is in early development and testing. Register, explore the organizer, and help shape
      what comes next. Features may evolve as we learn. A public feedback channel and legal policies
      are still being prepared for review.
    </p>
    <RouterLink class="marketing-text-link" to="/roadmap"
      >See where we’re heading <MarketingIcon name="arrow"
    /></RouterLink>
  </section>
  <section class="marketing-final marketing-container">
    <img :src="'/images/butlr-mark.svg'" width="64" height="54" alt="" />
    <h2>Consider it done.</h2>
    <p>Meet your new personal assistant.</p>
    <RouterLink class="marketing-button marketing-button-light" to="/register"
      >Get started for free <MarketingIcon name="arrow" /></RouterLink
    ><span>More room for what truly matters.</span>
  </section>
</template>
