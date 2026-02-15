import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Text } from '@components/ui';
import { PressableScale } from '@components/animated';

interface SelectedPhoto {
  uri: string;
  width: number;
  height: number;
  fileSize?: number;
}

interface PhotoUploadProps {
  photos: SelectedPhoto[];
  onPhotosChange: (photos: SelectedPhoto[]) => void;
  maxPhotos?: number;
  uploading?: boolean;
}

export function PhotoUpload({
  photos,
  onPhotosChange,
  maxPhotos = 5,
  uploading = false,
}: PhotoUploadProps) {
  const canAddMore = photos.length < maxPhotos;

  const pickPhotos = useCallback(async () => {
    const remaining = maxPhotos - photos.length;
    if (remaining <= 0) return;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission needed',
        'Please allow access to your photos to attach them to your diary.',
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
      exif: false,
    });

    if (!result.canceled && result.assets.length > 0) {
      const newPhotos: SelectedPhoto[] = result.assets.map((asset) => ({
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        fileSize: asset.fileSize ?? undefined,
      }));
      onPhotosChange([...photos, ...newPhotos]);
    }
  }, [photos, onPhotosChange, maxPhotos]);

  const removePhoto = useCallback(
    (index: number) => {
      const updated = [...photos];
      updated.splice(index, 1);
      onPhotosChange(updated);
    },
    [photos, onPhotosChange],
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text variant="label" color={colors.neutral.gray300}>
          PHOTOS
        </Text>
        <Text variant="caption" color={colors.neutral.gray500}>
          {photos.length}/{maxPhotos}
        </Text>
      </View>

      <View style={styles.grid}>
        {photos.map((photo, idx) => (
          <View key={photo.uri + idx} style={styles.photoWrapper}>
            <Image
              source={{ uri: photo.uri }}
              style={styles.photoThumb}
              contentFit="cover"
              transition={200}
            />
            {uploading ? (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="small" color={colors.accent.gold} />
              </View>
            ) : (
              <PressableScale
                onPress={() => removePhoto(idx)}
                style={styles.removeBtn}
                accessibilityLabel={`Remove photo ${idx + 1}`}
              >
                <Ionicons name="close" size={14} color={colors.neutral.cream} />
              </PressableScale>
            )}
          </View>
        ))}

        {canAddMore && (
          <PressableScale
            onPress={pickPhotos}
            style={styles.addButton}
            accessibilityLabel="Add photo"
            accessibilityHint={`Add up to ${maxPhotos - photos.length} more photos`}
          >
            <Ionicons name="camera-outline" size={24} color={colors.accent.gold} />
            <Text variant="caption" color={colors.neutral.gray400}>
              Add
            </Text>
          </PressableScale>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  photoWrapper: {
    width: 80,
    height: 80,
    borderRadius: borders.radius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  removeBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: 80,
    height: 80,
    borderRadius: borders.radius.md,
    borderWidth: borders.width.base,
    borderColor: colors.neutral.gray600,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary.navyMedium,
    gap: spacing.xs,
  },
});
