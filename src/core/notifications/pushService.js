import api from '../api/httpClient';
export { PUSH_TOKEN_STORAGE_KEY } from "../storage/storageKeys";

export async function registrarPushNotification() {
  return null;
}

export async function desativarPushNoBackend(expoPushToken) {
  try {
    if (!expoPushToken) return;
    await api.patch('/dispositivos/desativar', {
      expo_push_token: expoPushToken,
    });
  } catch {}
}
