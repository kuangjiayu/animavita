<script setup lang="ts">
import { ref } from "vue";
import { useAuth } from "../stores/auth";

const email = ref("owner@email.com");
const password = ref("Password123");
const error = ref("");
const result = ref("");

async function submit() {
  error.value = "";
  try {
    await useAuth().signIn(email.value, password.value);
    result.value = useAuth().token.slice(0, 20);
  } catch (e) {
    error.value = (e as Error).message;
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <input v-model="email" placeholder="email" />
    <input v-model="password" type="password" placeholder="password" />
    <button type="submit">登录</button>
  </form>
  <p v-if="error" style="color: red">错误：{{ error }}</p>
  <p v-if="result">token 前 20 位：{{ result }}…</p>
</template>
