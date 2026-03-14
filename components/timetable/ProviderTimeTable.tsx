import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { THEME } from '@/lib/theme';
import {
  createEmptyTimetableSession,
  deleteTimetable,
  formatDateKey,
  formatTimetableDate,
  formatTimetableSessions,
  hasAnyTimetableSession,
  insertTimetable,
  listTimetableByProvider,
  TIMETABLE_SESSION_OPTIONS,
  type TimetableEntry,
  type TimetableSessionKey,
  updateTimetable,
} from '@/lib/timetable';
import { useFocusEffect } from '@react-navigation/native';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View, useWindowDimensions } from 'react-native';
import { Calendar } from 'react-native-calendars';

export default function ProviderTimeTable() {
  const { profile } = useAuth();
  const { colorScheme } = useColorScheme();
  const palette = THEME[colorScheme ?? 'light'];
  const { width: windowWidth } = useWindowDimensions();
  const today = useMemo(() => formatDateKey(), []);
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [draftDate, setDraftDate] = useState(today);
  const [draftSession, setDraftSession] = useState(createEmptyTimetableSession());
  const dialogWidth = Math.min(Math.max(windowWidth - 24, 280), 420);

  const loadEntries = useCallback(async () => {
    if (!profile?.user_id) {
      return;
    }

    setLoading(true);

    try {
      const response = await listTimetableByProvider(profile.user_id, today);
      setEntries(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể tải lịch trống.';
      Alert.alert('Tải thất bại', message);
    } finally {
      setLoading(false);
    }
  }, [profile?.user_id, today]);

  useFocusEffect(
    useCallback(() => {
      void loadEntries();
    }, [loadEntries])
  );

  const openCreateDialog = useCallback(() => {
    setEditingDate(null);
    setDraftDate(today);
    setDraftSession(createEmptyTimetableSession());
    setDialogOpen(true);
  }, [today]);

  const openEditDialog = useCallback((entry: TimetableEntry) => {
    setEditingDate(entry.date);
    setDraftDate(entry.date);
    setDraftSession({
      morning: entry.morning,
      afternoon: entry.afternoon,
      evening: entry.evening,
      allday: entry.allday,
    });
    setDialogOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setDialogOpen(false);
    setEditingDate(null);
    setDraftDate(today);
    setDraftSession(createEmptyTimetableSession());
  }, [today]);

  const toggleSession = useCallback((sessionKey: TimetableSessionKey) => {
    setDraftSession((current) => {
      if (sessionKey === 'allday') {
        const nextValue = !current.allday;
        return {
          morning: false,
          afternoon: false,
          evening: false,
          allday: nextValue,
        };
      }

      return {
        ...current,
        allday: false,
        [sessionKey]: !current[sessionKey],
      };
    });
  }, []);

  const handleSave = useCallback(async () => {
    if (!profile?.user_id) {
      return;
    }

    const normalizedDate = draftDate;

    if (normalizedDate < today) {
      Alert.alert('Ngày không hợp lệ', 'Chỉ có thể tạo lịch trống từ hôm nay trở đi.');
      return;
    }

    if (!hasAnyTimetableSession(draftSession)) {
      Alert.alert('Thiếu khung giờ', 'Chọn ít nhất một khung giờ có thể bắt đầu buổi hẹn.');
      return;
    }

    const existingOnTargetDate = entries.find((entry) => entry.date === normalizedDate) ?? null;

    if ((!editingDate || editingDate !== normalizedDate) && existingOnTargetDate) {
      Alert.alert('Ngày đã tồn tại', 'Ngày này đã có trong lịch trống. Hãy chọn ngày khác.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        provider_id: profile.user_id,
        date: normalizedDate,
        ...draftSession,
      };

      if (editingDate && editingDate !== normalizedDate) {
        await insertTimetable(payload);
        await deleteTimetable(profile.user_id, editingDate);
      } else if (editingDate) {
        await updateTimetable(payload);
      } else {
        await insertTimetable(payload);
      }

      await loadEntries();
      closeDialog();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể lưu lịch trống.';
      Alert.alert('Lưu thất bại', message);
    } finally {
      setSaving(false);
    }
  }, [closeDialog, draftDate, draftSession, editingDate, entries, loadEntries, profile?.user_id, today]);

  const handleDelete = useCallback(() => {
    if (!profile?.user_id || !editingDate) {
      return;
    }

    Alert.alert('Xóa ngày trống', 'Ngày này sẽ bị xóa khỏi danh sách lịch trống.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              setSaving(true);
              await deleteTimetable(profile.user_id, editingDate);
              await loadEntries();
              closeDialog();
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Không thể xóa lịch trống.';
              Alert.alert('Xóa thất bại', message);
            } finally {
              setSaving(false);
            }
          })();
        },
      },
    ]);
  }, [closeDialog, editingDate, loadEntries, profile?.user_id]);

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-lg font-semibold text-foreground">Lịch trống</Text>
          <Text className="text-sm text-muted-foreground">
            Chạm vào một dòng để sửa ngày và khung giờ có thể bắt đầu nhận date.
          </Text>
        </View>
        <Button size="sm" onPress={openCreateDialog}>
          <Icon as={Plus} size={16} className="text-primary-foreground" />
          <Text>Thêm</Text>
        </Button>
      </View>

      {loading ? (
        <View className="items-center justify-center py-8">
          <ActivityIndicator />
        </View>
      ) : entries.length === 0 ? (
        <View className="rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-5">
          <Text className="text-sm text-muted-foreground">
            Chưa có ngày trống nào. Nhấn `Thêm` để tạo thủ công.
          </Text>
        </View>
      ) : (
        <View className="gap-2">
          {entries.map((entry) => (
            <Pressable
              key={`${entry.provider_id}-${entry.date}`}
              className="rounded-2xl border border-border bg-background px-4 py-3 active:bg-accent"
              onPress={() => openEditDialog(entry)}>
              <Text className="font-semibold text-foreground">{formatTimetableDate(entry.date)}</Text>
              <Text className="mt-1 text-sm text-muted-foreground">
                {formatTimetableSessions(entry)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (open) {
            setDialogOpen(true);
          } else {
            closeDialog();
          }
        }}>
        <DialogContent className="w-full rounded-[28px] px-5 py-5" style={{ width: dialogWidth }}>
          <DialogHeader>
            <DialogTitle>{editingDate ? 'Chỉnh sửa ngày trống' : 'Thêm ngày trống'}</DialogTitle>
            <DialogDescription>
              Chọn ngày trên lịch, sau đó chọn những khung giờ bạn có thể bắt đầu buổi hẹn.
            </DialogDescription>
          </DialogHeader>

          <View className="gap-4">
            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Ngày</Text>
              <View className="rounded-3xl border border-border bg-card p-2">
                <Calendar
                  current={draftDate}
                  minDate={today}
                  onDayPress={(day) => setDraftDate(day.dateString)}
                  markedDates={{
                    [draftDate]: {
                      selected: true,
                      selectedColor: palette.primary,
                      selectedTextColor: palette.primaryForeground,
                    },
                  }}
                  renderArrow={(direction) =>
                    direction === 'left' ? (
                      <ArrowLeft size={18} color={palette.foreground} />
                    ) : (
                      <ArrowRight size={18} color={palette.foreground} />
                    )
                  }
                  theme={{
                    calendarBackground: palette.card,
                    monthTextColor: palette.foreground,
                    dayTextColor: palette.foreground,
                    textDisabledColor: palette.mutedForeground,
                    textSectionTitleColor: palette.mutedForeground,
                    selectedDayBackgroundColor: palette.primary,
                    selectedDayTextColor: palette.primaryForeground,
                    todayTextColor: palette.primary,
                    arrowColor: palette.foreground,
                  }}
                />
              </View>
              <Text className="text-sm text-muted-foreground">
                Đang chọn: {formatTimetableDate(draftDate)}
              </Text>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Khung giờ có thể bắt đầu date</Text>
              <View className="flex-row flex-wrap gap-2">
                {TIMETABLE_SESSION_OPTIONS.map((option) => {
                  const isActive = draftSession[option.key];

                  return (
                    <Pressable
                      key={option.key}
                      className={[
                        'rounded-full border px-4 py-2',
                        isActive
                          ? 'border-primary bg-primary'
                          : 'border-border bg-background active:bg-accent',
                      ].join(' ')}
                      onPress={() => toggleSession(option.key)}>
                      <Text className={isActive ? 'font-semibold text-primary-foreground' : 'text-foreground'}>
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <DialogFooter>
            {editingDate ? (
              <Button
                variant="outline"
                className="border-destructive/40"
                onPress={handleDelete}
                disabled={saving}>
                <Text className="text-destructive">Xóa</Text>
              </Button>
            ) : null}
            <Button variant="outline" onPress={closeDialog} disabled={saving}>
              <Text>Hủy</Text>
            </Button>
            <Button onPress={handleSave} disabled={saving}>
              <Text>{saving ? 'Đang lưu...' : editingDate ? 'Lưu thay đổi' : 'Tạo mới'}</Text>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </View>
  );
}
