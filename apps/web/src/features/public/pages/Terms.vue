<script setup lang="ts">
import { termsDoc } from '../content/legal'
import LegalPage from './LegalPage.vue'
</script>
<template>
  <LegalPage :doc="termsDoc" />
</template>
