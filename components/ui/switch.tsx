import { cn } from '@/lib/utils';
import { Platform, Pressable, View } from 'react-native';

type SwitchProps = React.ComponentProps<typeof Pressable> & {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

function Switch({ className, checked = false, disabled, onCheckedChange, ...props }: SwitchProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked, disabled }}
      className={cn(
        'flex h-[1.15rem] w-8 shrink-0 flex-row items-center rounded-full border border-transparent px-0.5 shadow-sm shadow-black/5',
        Platform.select({
          web: 'focus-visible:border-ring focus-visible:ring-ring/50 peer inline-flex outline-none transition-all focus-visible:ring-[3px] disabled:cursor-not-allowed',
        }),
        checked ? 'bg-primary' : 'bg-input dark:bg-input/80',
        disabled && 'opacity-50',
        className
      )}
      disabled={disabled}
      onPress={() => onCheckedChange?.(!checked)}
      {...props}>
      <View
        className={cn(
          'size-4 rounded-full bg-background',
          checked ? 'translate-x-3.5 dark:bg-primary-foreground' : 'translate-x-0 dark:bg-foreground'
        )}
      />
    </Pressable>
  );
}

export { Switch };
