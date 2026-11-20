<script setup lang="ts">
import { ref, onMounted } from "vue";
import { request } from "../api";
import { useAuth } from "../stores/auth";

type Pet = { id: string; name: string; breed: string };

const pets = ref<Pet[]>([]);
const error = ref("");

onMounted(async () => {
  try {
    pets.value = await request<Pet[]>("/pets/my", {
      headers: { Authorization: `Bearer ${useAuth().token}` },
    });
  } catch (e) {
    error.value = (e as Error).message;
  }
});
</script>

<template>
  <p v-if="error" style="color: red">{{ error }}</p>
  <p v-else-if="pets.length === 0">还没有宠物</p>
  <ul v-else>
    <li v-for="pet in pets" :key="pet.id">{{ pet.name }} · {{ pet.breed }}</li>
  </ul>
</template>
