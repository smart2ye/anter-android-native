import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { apiRequest } from "@/src/lib/api";

/**
 * Registers the native FCM/APNs device token with ANTER.
 * Permission denial or unavailable native credentials must never block login.
 */
export async function registerPushDevice(): Promise<void> {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("anter-updates", {
        name: "إشعارات أنتر",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        sound: "default",
      });
    }

    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) {
      permission = await Notifications.requestPermissionsAsync();
    }
    if (!permission.granted) return;

    const deviceToken = await Notifications.getDevicePushTokenAsync();
    const token = typeof deviceToken.data === "string"
      ? deviceToken.data
      : String(deviceToken.data ?? "");
    if (!token) return;

    await apiRequest("/push/fcm/register", {
      method: "POST",
      body: JSON.stringify({
        token,
        platform: Platform.OS === "ios" ? "ios" : "android",
        deviceName: Platform.OS === "android" ? "ANTER Android" : "ANTER iOS",
      }),
    });
  } catch {
    // Push setup is best-effort and must not interrupt authentication.
  }
}
