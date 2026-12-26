import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "anter.mobile.access-token";

export const session = {
  async getToken() {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async saveToken(token: string) {
    return SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  async clear() {
    return SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};
