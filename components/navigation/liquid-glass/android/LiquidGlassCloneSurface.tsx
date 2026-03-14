import { useColorScheme } from 'nativewind';
import { StyleSheet, View, type ViewProps } from 'react-native';

export function LiquidGlassCloneSurface({ children, style }: ViewProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <View
      style={[
        styles.wrapper,
        isDark ? styles.wrapperDark : styles.wrapperLight,
        style,
      ]}
    >
      <View style={[styles.fillLayer, isDark ? styles.fillDark : styles.fillLight]} />
      <View style={styles.topHighlight} />
      <View style={styles.midSheen} />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  wrapperLight: {
    borderColor: 'rgba(255,255,255,0.45)',
    backgroundColor: 'rgba(245,245,245,0.72)',
  },
  wrapperDark: {
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: 'rgba(24,24,24,0.78)',
  },
  fillLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  fillLight: {
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  fillDark: {
    backgroundColor: 'rgba(72,72,72,0.18)',
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.34)',
  },
  midSheen: {
    position: 'absolute',
    top: 4,
    left: 18,
    right: 18,
    height: 16,
    borderRadius: 999,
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
