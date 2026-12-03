<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <a class="skip-link" href="#main">跳到主要内容</a>
  <!-- main + tabindex=-1：路由切换后把焦点移到这里（见 router.ts 的 afterEach） -->
  <main id="main" tabindex="-1">
    <RouterView />
  </main>
</template>

<style>
#main:focus {
  outline: none; /* 焦点归位用，不需要给整页画轮廓 */
}
</style>
