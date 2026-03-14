import { BlurView } from 'expo-blur';
import { useColorScheme } from 'nativewind';
import { StyleSheet, View, type ViewProps } from 'react-native';

export function LiquidGlassTabShell({ children, style }: ViewProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <View style={[styles.wrapper, style]}>
      <BlurView
        intensity={70}
        tint={isDark ? 'dark' : 'light'}
        style={styles.blur}
      >
        <View style={[styles.overlay, isDark ? styles.overlayDark : styles.overlayLight]} />
        <View style={styles.topHighlight} />
        <View style={styles.bottomGlow} />
        <View style={styles.content}>{children}</View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  },
  blur: {
    position: 'relative',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayLight: {
    backgroundColor: 'rgba(255,255,255,0.20)',
  },
  overlayDark: {
    backgroundColor: 'rgba(36,36,36,0.25)',
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  bottomGlow: {
    position: 'absolute',
    bottom: -28,
    left: 20,
    right: 20,
    height: 50,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  content: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
