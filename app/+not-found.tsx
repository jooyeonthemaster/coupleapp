import { View, Text, StyleSheet } from 'react-native';
import { Link } from 'expo-router';
import { colors } from '@theme/colors';

export default function NotFound() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Page not found</Text>
      <Link href="/" style={styles.link}>Go home</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary.navy },
  text: { color: colors.neutral.cream, fontSize: 18, fontWeight: '600' },
  link: { color: colors.accent.gold, marginTop: 16, fontSize: 16 },
});
