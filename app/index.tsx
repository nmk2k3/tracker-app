import { StyleSheet, Text, View } from 'react-native';

// Placeholder Home route; real composition arrives with later stories (AD-21).
export default function Home() {
  return (
    <View style={styles.container}>
      <Text>Trabit</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
