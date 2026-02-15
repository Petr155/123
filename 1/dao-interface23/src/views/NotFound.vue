<template>
  <v-container class="fill-height">
    <v-row justify="center" align="center">
      <v-col cols="12" class="text-center">
        <v-icon icon="mdi-alert-circle-outline" size="128" color="grey" />
        <h1 class="text-h2 font-weight-bold mt-4">404</h1>
        <p class="text-h5 text-grey mt-2">Страница не найдена</p>
        <p class="text-body-1 text-grey">
          Запрашиваемая страница не существует или была удалена.
        </p>
        <v-btn
          color="primary"
          to="/"
          prepend-icon="mdi-home"
          class="mt-6"
        >
          На главную
        </v-btn>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
// No script needed
</script>
