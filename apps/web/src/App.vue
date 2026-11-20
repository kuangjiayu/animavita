<script setup lang="ts">
import Login from "./pages/Login.vue";
import Pets from "./pages/Pets.vue";
import { useAuth } from "./stores/auth";

const auth = useAuth();
</script>

<template>
  <Pets v-if="auth.token" />
  <Login v-else />
</template>
