import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { shadows } from '@theme/shadows';
import { Text } from '@components/ui';
import { Screen } from '@components/layout';
import { PressableScale, FadeIn } from '@components/animated';
import { EmptyState } from '@components/feedback';
import { PhotoGrid } from '@features/records/album/components/PhotoGrid';
import { useCoupleStore } from '@stores/coupleStore';
import { useAuthStore } from '@stores/authStore';
import { getPhotos, uploadPhoto } from '@services/api/recordsApi';
import type { Photo } from '@lib/types/records';

export default function PhotoAlbumScreen() {
  const router = useRouter();
  const couple = useCoupleStore((s) => s.couple);
  const user = useAuthStore((s) => s.user);

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);

  const loadPhotos = useCallback(async () => {
    if (!couple?.id) return;
    try {
      const { data } = await getPhotos(couple.id);
      if (data) setPhotos(data.data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [couple?.id]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const handlePhotoPress = useCallback(
    (photo: Photo, index: number) => {
      router.push(`/records/photos/${photo.id}` as any);
    },
    [router],
  );

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    if (!isSelecting) setIsSelecting(true);
  }, [isSelecting]);

  const handleUpload = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 10,
      quality: 0.8,
    });

    if (result.canceled || result.assets.length === 0) return;

    if (!couple?.id || !user?.id) return;
    setUploading(true);

    try {
      for (const asset of result.assets) {
        const response = await fetch(asset.uri);
        const blob = await response.blob();
        await uploadPhoto(couple.id, user.id, blob, {
          width: asset.width,
          height: asset.height,
        });
      }
      await loadPhotos();
    } catch {
      Alert.alert('Upload failed', 'Some photos could not be uploaded.');
    } finally {
      setUploading(false);
    }
  }, [couple?.id, user?.id, loadPhotos]);

  const cancelSelection = useCallback(() => {
    setIsSelecting(false);
    setSelectedIds(new Set());
  }, []);

  const headerComponent = (
    <View style={styles.statsRow}>
      <Text variant="bodySmall" color={colors.neutral.gray400}>
        {photos.length} photo{photos.length !== 1 ? 's' : ''}
      </Text>
      {isSelecting && (
        <Text variant="bodySmall" color={colors.accent.gold} weight="semiBold">
          {selectedIds.size} selected
        </Text>
      )}
    </View>
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <PressableScale
          onPress={() => (isSelecting ? cancelSelection() : router.back())}
          style={styles.backBtn}
          accessibilityLabel={isSelecting ? 'Cancel selection' : 'Go back'}
        >
          <Ionicons
            name={isSelecting ? 'close' : 'chevron-back'}
            size={22}
            color={colors.neutral.cream}
          />
        </PressableScale>
        <Text variant="h3" color={colors.neutral.cream}>
          {isSelecting ? 'Select Photos' : 'Photos'}
        </Text>
        <PressableScale
          onPress={isSelecting ? cancelSelection : () => setIsSelecting(true)}
          style={styles.selectBtn}
          accessibilityLabel={isSelecting ? 'Done' : 'Select photos'}
        >
          <Text variant="bodySmall" color={colors.accent.gold} weight="semiBold">
            {isSelecting ? 'Done' : 'Select'}
          </Text>
        </PressableScale>
      </View>

      {photos.length === 0 && !loading ? (
        <EmptyState
          icon={<Ionicons name="images-outline" size={48} color={colors.neutral.gray500} />}
          title="No photos yet"
          description="Start capturing your memories together"
          actionLabel="Upload Photos"
          onAction={handleUpload}
        />
      ) : (
        <PhotoGrid
          photos={photos}
          onPhotoPress={handlePhotoPress}
          isSelecting={isSelecting}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          loading={loading}
          ListHeaderComponent={headerComponent}
        />
      )}

      {!isSelecting && (
        <PressableScale
          onPress={handleUpload}
          style={styles.fab}
          disabled={uploading}
          accessibilityLabel="Upload photos"
        >
          <Ionicons
            name={uploading ? 'hourglass' : 'cloud-upload'}
            size={24}
            color={colors.neutral.white}
          />
        </PressableScale>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary.navyLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borders.radius.full,
    backgroundColor: `${colors.accent.gold}15`,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  fab: {
    position: 'absolute',
    bottom: spacing['2xl'],
    right: spacing.base,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent.gold,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.glow,
  },
});
