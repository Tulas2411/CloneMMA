import { cn } from '@/lib/utils';
import { useHeaderHeight } from '@react-navigation/elements';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type FormScreenLayoutProps = {
  children: ReactNode;
  actions?: ReactNode;
  contentContainerClassName?: string;
  actionContainerClassName?: string;
};

export function FormScreenLayout({
  children,
  actions,
  contentContainerClassName,
  actionContainerClassName,
}: FormScreenLayoutProps) {
  const headerHeight = useHeaderHeight();

  return (
    <SafeAreaView className="bg-background flex-1" edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? headerHeight : 0}>
        <ScrollView
          className="flex-1"
          contentContainerClassName={cn('gap-4 px-5 py-6', actions ? 'pb-8' : 'pb-12', contentContainerClassName)}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>

        {actions ? (
          <View className={cn('border-border bg-background gap-3 border-t px-5 pb-5 pt-3', actionContainerClassName)}>
            {actions}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
