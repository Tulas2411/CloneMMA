import { useAuth } from '@/components/AuthProvider';
import { createRequest, getRequest, updateRequest, type RequestStatus } from '@/lib/requests';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';

function toDateInput(date: Date) {
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}-${`${date.getDate()}`.padStart(2, '0')}`;
}

function toTimeInput(date: Date) {
  return `${`${date.getHours()}`.padStart(2, '0')}:${`${date.getMinutes()}`.padStart(2, '0')}`;
}

function getDefaultSchedule() {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 2);

  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

  return {
    startDate: toDateInput(start),
    startTime: toTimeInput(start),
    endDate: toDateInput(end),
    endTime: toTimeInput(end),
  };
}

function toIsoString(datePart: string, timePart: string) {
  const value = new Date(`${datePart}T${timePart}:00`);

  if (Number.isNaN(value.getTime())) {
    return null;
  }

  return value.toISOString();
}

export function useRequestEditor(requestId: string, providerId?: string) {
  const { session, profile } = useAuth();
  const isEditing = requestId !== 'new';
  const isRenting = providerId !== undefined;
  const defaultSchedule = useMemo(() => getDefaultSchedule(), []);

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [price, setPrice] = useState('');
  const [pricing, setPricing] = useState('');
  const [aboutSelf, setAboutSelf] = useState('');
  const [strengths, setStrengths] = useState('');
  const [limits, setLimits] = useState('');
  const [notes, setNotes] = useState('');
  const [benefits, setBenefits] = useState('');
  const [status, setStatus] = useState<RequestStatus>('active');
  const [startDate, setStartDate] = useState(defaultSchedule.startDate);
  const [startTime, setStartTime] = useState(defaultSchedule.startTime);
  const [endDate, setEndDate] = useState(defaultSchedule.endDate);
  const [endTime, setEndTime] = useState(defaultSchedule.endTime);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    if (initialized) {
      return;
    }

    if (isEditing) {
      let cancelled = false;

      const loadRequest = async () => {
        try {
          const request = await getRequest(requestId);

          if (cancelled) {
            return;
          }

          setTitle(request.title);
          setDescription(request.description);
          setRequirements(request.requirements);
          setLocationLabel(request.location_label ?? '');
          setPrice(request.price?.toString() ?? '');
          setPricing(request.pricing ?? '');
          setAboutSelf(request.about_self ?? '');
          setStrengths(request.strengths ?? '');
          setLimits(request.limits ?? '');
          setNotes(request.notes ?? '');
          setBenefits(request.benefits ?? '');
          setStatus(request.status === 'expired' ? 'closed' : request.status);
          setLatitude(request.latitude);
          setLongitude(request.longitude);
          setLocationError('');

          const start = new Date(request.time_start);
          const end = new Date(request.time_end);

          setStartDate(toDateInput(start));
          setStartTime(toTimeInput(start));
          setEndDate(toDateInput(end));
          setEndTime(toTimeInput(end));
          setInitialized(true);
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Không thể tải yêu cầu.';
          Alert.alert('Tải dữ liệu thất bại', message, [
            { text: 'Đóng', onPress: () => router.back() },
          ]);
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      };

      void loadRequest();

      return () => {
        cancelled = true;
      };
    }

    if (!profile) {
      return;
    }

    setAboutSelf(profile.about_self ?? '');
    setStrengths(profile.strengths ?? '');
    setLimits(profile.limits ?? '');
    setNotes(profile.notes ?? '');
    setBenefits(profile.benefits ?? '');
    setLatitude(profile.latitude ?? null);
    setLongitude(profile.longitude ?? null);
    setLocationError(
      profile.latitude !== null && profile.longitude !== null
        ? ''
        : 'Chưa có vị trí lưu trong hồ sơ.'
    );
    setInitialized(true);
    setLoading(false);
  }, [initialized, isEditing, profile, requestId]);

  const captureLocation = async () => {
    setLocationLoading(true);
    setLocationError('');

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        setLocationError('Bạn đã từ chối quyền truy cập vị trí.');
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLatitude(current.coords.latitude);
      setLongitude(current.coords.longitude);
    } catch {
      setLocationError('Không thể lấy vị trí. Vui lòng thử lại.');
    } finally {
      setLocationLoading(false);
    }
  };

  const save = async () => {
    if (!session?.user) {
      Alert.alert('Chưa đăng nhập', 'Vui lòng đăng nhập lại.');
      return;
    }

    if (!title.trim() || !description.trim() || !requirements.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tiêu đề, mô tả và yêu cầu đối phương.');
      return;
    }

    if (latitude === null || longitude === null) {
      Alert.alert('Thiếu vị trí', 'Vui lòng cập nhật vị trí cho yêu cầu.');
      return;
    }

    const timeStart = toIsoString(startDate, startTime);
    const timeEnd = toIsoString(endDate, endTime);

    if (!timeStart || !timeEnd) {
      Alert.alert('Sai định dạng thời gian', 'Vui lòng nhập ngày giờ theo đúng định dạng.');
      return;
    }

    if (new Date(timeEnd).getTime() <= new Date(timeStart).getTime()) {
      Alert.alert('Sai thời gian', 'Thời gian kết thúc phải sau thời gian bắt đầu.');
      return;
    }

    const normalizedPrice = price.trim().length > 0 ? Number(price) : null;

    if (normalizedPrice !== null && (!Number.isFinite(normalizedPrice) || normalizedPrice < 0)) {
      Alert.alert('Sai định dạng giá', 'Ngân sách phải là số hợp lệ.');
      return;
    }

    if (normalizedPrice === null && pricing.trim().length === 0) {
      Alert.alert('Thiếu giá cả', 'Vui lòng nhập ngân sách hoặc ghi chú giá cả.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        title,
        description,
        location_label: locationLabel,
        latitude,
        longitude,
        time_start: timeStart,
        time_end: timeEnd,
        price: normalizedPrice,
        pricing,
        requirements,
        about_self: aboutSelf,
        strengths,
        limits,
        notes,
        benefits,
        status,
      };

      if (isEditing) {
        await updateRequest(requestId, payload);
      } else {
        if (isRenting) {
          await createRequest(session.user.id, payload, providerId);
        }
        else {
          await createRequest(session.user.id, payload);
        }
      }

      router.back();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể lưu yêu cầu.';
      Alert.alert(isEditing ? 'Cập nhật thất bại' : 'Tạo yêu cầu thất bại', message);
    } finally {
      setSaving(false);
    }
  };

  return {
    isEditing,
    loading,
    saving,
    title,
    setTitle,
    description,
    setDescription,
    requirements,
    setRequirements,
    locationLabel,
    setLocationLabel,
    price,
    setPrice,
    pricing,
    setPricing,
    aboutSelf,
    setAboutSelf,
    strengths,
    setStrengths,
    limits,
    setLimits,
    notes,
    setNotes,
    benefits,
    setBenefits,
    status,
    setStatus,
    startDate,
    setStartDate,
    startTime,
    setStartTime,
    endDate,
    setEndDate,
    endTime,
    setEndTime,
    latitude,
    longitude,
    locationLoading,
    locationError,
    captureLocation,
    save,
  };
}
