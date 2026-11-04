<script setup lang="ts">
import { Icon } from '@yuna/ui'
import type { LegalDoc } from '../content/legal'

defineProps<{ doc: LegalDoc }>()
</script>
<template>
  <article class="legal-page">
    <header class="legal-head">
      <h1>{{ doc.title }}</h1>
      <p class="legal-meta">最后更新：{{ doc.updatedAt }}</p>
      <p class="legal-intro">{{ doc.intro }}</p>
    </header>
    <section v-for="section in doc.sections" :key="section.heading" class="legal-section">
      <h2>{{ section.heading }}</h2>
      <p v-for="paragraph in section.paragraphs ?? []" :key="paragraph">{{ paragraph }}</p>
      <ul v-if="section.bullets">
        <li v-for="bullet in section.bullets" :key="bullet">{{ bullet }}</li>
      </ul>
    </section>
    <footer class="legal-foot">
      <RouterLink to="/" class="workspace-button"><Icon name="chevronLeft" />返回首页</RouterLink>
    </footer>
  </article>
</template>
<style scoped>
.legal-page {
  max-width: 72ch;
  margin-inline: auto;
  padding-block: var(--ws-gap-6) var(--ws-gap-12);
  counter-reset: legal-section;
}
.legal-head {
  padding-bottom: var(--ws-gap-8);
  border-bottom: 1px solid var(--ws-line);
}
.legal-head h1 {
  font-size: var(--ws-font-title);
  line-height: 1.4;
  margin-bottom: var(--ws-gap-3);
}
.legal-meta {
  color: var(--ws-faint);
  font-size: var(--ws-font-caption);
  font-variant-numeric: tabular-nums;
  margin-bottom: var(--ws-gap-5);
}
.legal-intro {
  color: var(--ws-muted);
  font-size: var(--ws-font-body);
  line-height: 1.9;
}
.legal-section {
  margin-top: var(--ws-gap-8);
  counter-increment: legal-section;
}
.legal-section h2 {
  color: var(--ws-ink);
  font-size: var(--ws-font-body);
  font-weight: 600;
  line-height: 1.6;
  margin-bottom: var(--ws-gap-3);
}
.legal-section h2::before {
  content: counter(legal-section) '.';
  color: var(--yuna-primary);
  font-variant-numeric: tabular-nums;
  margin-right: var(--ws-gap-1);
}
.legal-section p,
.legal-section li {
  color: var(--ws-muted);
  font-size: var(--ws-font-body);
  line-height: 1.95;
}
.legal-section p + p {
  margin-top: var(--ws-gap-3);
}
.legal-section ul {
  margin-top: var(--ws-gap-3);
  padding-left: var(--ws-gap-5);
  list-style: disc;
}
.legal-section li + li {
  margin-top: var(--ws-gap-2);
}
.legal-section li::marker {
  color: var(--ws-faint);
}
.legal-foot {
  margin-top: var(--ws-gap-12);
  padding-top: var(--ws-gap-6);
  border-top: 1px solid var(--ws-line);
}
@media (max-width: 600px) {
  .legal-page {
    padding-block: var(--ws-gap-2) var(--ws-gap-8);
  }
  .legal-head {
    padding-bottom: var(--ws-gap-6);
  }
  .legal-section {
    margin-top: var(--ws-gap-6);
  }
}
</style>
