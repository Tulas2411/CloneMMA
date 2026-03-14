import { useAuth } from '@/components/AuthProvider';
import { getProfileImagePublicUrl, upsertProfile, uploadCardImage } from '@/lib/profile';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

type SaveSection = 'basic' | 'about';

export function useProfileEditor() {
  const { session, profile, refreshProfile } = useAuth();

  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('other');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [aboutSelf, setAboutSelf] = useState('');
  const [strengths, setStrengths] = useState('');
  const [limits, setLimits] = useState('');
  const [notes, setNotes] = useState('');
  const [benefits, setBenefits] = useState('');
  const [pricing, setPricing] = useState('');
  const [cardImageUploading, setCardImageUploading] = useState(false);

  useEffect(() => {
    if (!profile) {
      return;
    }

    setName(profile.name ?? '');
    setAge(profile.age?.toString() ?? '');
    setGender(profile.gender ?? 'other');
    setPhoneNumber(profile.phone_number ?? '');
    setIsAnonymous(profile.is_anonymous);
    setHeight(profile.height?.toString() ?? '');
    setWeight(profile.weight?.toString() ?? '');
    setAboutSelf(profile.about_self ?? '');
    setStrengths(profile.strengths ?? '');
    setLimits(profile.limits ?? '');
    setNotes(profile.notes ?? '');
    setBenefits(profile.benefits ?? '');
    setPricing(profile.pricing ?? '');
    setLatitude(profile.latitude ?? null);
    setLongitude(profile.longitude ?? null);
  }, [profile]);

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

  const pickCardImage = async () => {
    if (!session?.user || profile?.role !== 'provider' || cardImageUploading) {
      return;
    }

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Thiếu quyền truy cập',
          'Vui lòng cấp quyền thư viện ảnh để cập nhật ảnh hiển thị Nearby.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [9, 16],
        quality: 0.9,
      });

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      setCardImageUploading(true);
      await uploadCardImage(session.user.id, result.assets[0], profile?.card_img_path ?? null);
      await refreshProfile();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể cập nhật ảnh Nearby';
      Alert.alert('Tải ảnh thất bại', message);
    } finally {
      setCardImageUploading(false);
    }
  };

  const saveProfile = async (section: SaveSection) => {
    if (!session?.user) {
      Alert.alert('Chưa đăng nhập', 'Vui lòng đăng nhập lại.');
      return;
    }

    const normalizedName = name.trim() || profile?.name || '';
    const parsedAge = Number(age);
    const normalizedAge =
      Number.isFinite(parsedAge) && parsedAge > 0 ? parsedAge : (profile?.age ?? null);
    const normalizedGender = gender.trim() || profile?.gender || 'other';
    const normalizedPhoneNumber = phoneNumber.trim();
    const parsedHeight = Number(height);
    const parsedWeight = Number(weight);

    if (section === 'basic') {
      if (!normalizedName) {
        Alert.alert('Lỗi xác thực', 'Vui lòng nhập họ tên.');
        return;
      }

      if (!normalizedAge || normalizedAge < 18) {
        Alert.alert('Lỗi xác thực', 'Tuổi phải là số và từ 18 trở lên.');
        return;
      }
    }

    setSaving(true);

    try {
      if (section === 'basic') {
        await upsertProfile(session.user.id, {
          role: profile?.role ?? 'renter',
          name: normalizedName,
          age: normalizedAge,
          gender: normalizedGender,
          phone_number: normalizedPhoneNumber || null,
          is_anonymous: isAnonymous,
          latitude,
          longitude,
        });
      } else {
        await upsertProfile(session.user.id, {
          role: profile?.role ?? 'renter',
          height: Number.isFinite(parsedHeight) ? parsedHeight : null,
          weight: Number.isFinite(parsedWeight) ? parsedWeight : null,
          about_self: aboutSelf,
          strengths,
          limits,
          notes,
          benefits,
          pricing: profile?.role === 'provider' ? pricing : undefined,
        });
      }

      await refreshProfile();

      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(app)/(tabs)/settings');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể cập nhật hồ sơ';
      console.error('[useProfileEditor] save failed', {
        section,
        message,
        error,
      });
      Alert.alert('Cập nhật thất bại', message);
    } finally {
      setSaving(false);
    }
  };

  return {
    profile,
    saving,
    name,
    setName,
    age,
    setAge,
    gender,
    setGender,
    phoneNumber,
    setPhoneNumber,
    isAnonymous,
    setIsAnonymous,
    height,
    setHeight,
    weight,
    setWeight,
    latitude,
    longitude,
    locationLoading,
    locationError,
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
    pricing,
    setPricing,
    cardImageUrl: getProfileImagePublicUrl(profile?.card_img_path),
    cardImageUploading,
    pickCardImage,
    captureLocation,
    saveBasicInformation: () => saveProfile('basic'),
    saveAboutMe: () => saveProfile('about'),
  };
}
