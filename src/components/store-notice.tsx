// A message over any screen when the last change did not work, for example when there is no connection.
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner } from '@/components/ui/kit';
import { useOperations } from '@/lib/operations';

export function StoreNotice() {
  const insets = useSafeAreaInsets();
  const { problem, clearProblem } = useOperations();
  if (!problem) return null;
  return (
    <View style={[styles.wrap, { top: insets.top + 8 }]} pointerEvents="box-none">
      <Pressable accessibilityRole="button" accessibilityLabel="Close message" onPress={clearProblem}>
        <View accessibilityRole="alert">
          <Banner title="That did not work" tone="warning">
            {problem}
          </Banner>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, maxWidth: 480, marginHorizontal: 'auto' },
});
