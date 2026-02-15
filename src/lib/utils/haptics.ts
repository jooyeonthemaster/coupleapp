import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

function isHapticsAvailable(): boolean {
  return Platform.OS !== 'web';
}

export async function lightImpact(): Promise<void> {
  if (!isHapticsAvailable()) {
    return;
  }
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

export async function mediumImpact(): Promise<void> {
  if (!isHapticsAvailable()) {
    return;
  }
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
}

export async function heavyImpact(): Promise<void> {
  if (!isHapticsAvailable()) {
    return;
  }
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
}

export async function selectionFeedback(): Promise<void> {
  if (!isHapticsAvailable()) {
    return;
  }
  await Haptics.selectionAsync();
}

export async function notificationSuccess(): Promise<void> {
  if (!isHapticsAvailable()) {
    return;
  }
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

export async function notificationWarning(): Promise<void> {
  if (!isHapticsAvailable()) {
    return;
  }
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
}

export async function notificationError(): Promise<void> {
  if (!isHapticsAvailable()) {
    return;
  }
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
}
