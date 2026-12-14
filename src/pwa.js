import { registerSW } from "virtual:pwa-register";

// Mise à jour automatique : la nouvelle version s'active au prochain chargement.
registerSW({ immediate: true });
