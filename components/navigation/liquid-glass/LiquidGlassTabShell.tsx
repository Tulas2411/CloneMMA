import { LiquidGlassCloneSurface } from '@/components/navigation/liquid-glass/android/LiquidGlassCloneSurface';
import { Platform, type ViewProps } from 'react-native';
import { LiquidGlassTabShell as IOSLiquidGlassTabShell } from './LiquidGlassTabShell.ios';

export function LiquidGlassTabShell(props: ViewProps) {
  if (Platform.OS === 'ios') {
    return <IOSLiquidGlassTabShell {...props} />;
  }

  return <LiquidGlassCloneSurface {...props} />;
}
