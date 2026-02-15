import React, { useCallback } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
  Dimensions,
  ListRenderItemInfo,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { colors } from '@theme/colors';
import { spacing } from '@theme/spacing';
import { borders } from '@theme/borders';
import { Text } from '@components/ui';
import { Skeleton } from '@components/ui';
import type { Photo } from '@lib/types/records';

const NUM_COLUMNS = 3;
const SCREEN_WIDTH = Dimensions.get('window').width;
const GAP = 2;
const ITEM_SIZE = (SCREEN_WIDTH - GAP * (NUM_COLUMNS + 1)) / NUM_COLUMNS;

interface PhotoGridProps {
  photos: Photo[];
  onPhotoPress: (photo: Photo, index: number) => void;
  isSelecting?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
  loading?: boolean;
  onEndReached?: () => void;
  ListHeaderComponent?: React.ReactElement;
}

interface PhotoSection {
  type: 'header' | 'photo';
  key: string;
  label?: string;
  photo?: Photo;
  photoIndex?: number;
}

function flattenWithHeaders(photos: Photo[]): PhotoSection[] {
  const items: PhotoSection[] = [];
  let lastMonth = '';

  photos.forEach((photo, idx) => {
    const month = format(new Date(photo.created_at), 'MMMM yyyy');
    if (month !== lastMonth) {
      items.push({ type: 'header', key: `header-${month}`, label: month });
      lastMonth = month;
    }
    items.push({ type: 'photo', key: photo.id, photo, photoIndex: idx });
  });

  return items;
}

function PhotoItem({
  photo,
  index,
  onPress,
  isSelecting,
  isSelected,
  onToggleSelect,
}: {
  photo: Photo;
  index: number;
  onPress: () => void;
  isSelecting: boolean;
  isSelected: boolean;
  onToggleSelect?: () => void;
}) {
  const handlePress = useCallback(() => {
    if (isSelecting && onToggleSelect) {
      onToggleSelect();
    } else {
      onPress();
    }
  }, [isSelecting, onToggleSelect, onPress]);

  const handleLongPress = useCallback(() => {
    if (onToggleSelect) onToggleSelect();
  }, [onToggleSelect]);

  return (
    <Pressable
      onPress={handlePress}
      onLongPress={handleLongPress}
      style={styles.photoItem}
      accessibilityRole="image"
      accessibilityLabel={photo.caption || `Photo ${index + 1}`}
    >
      <Image
        source={{ uri: photo.thumbnail_url || photo.url }}
        style={styles.photoImage}
        contentFit="cover"
        transition={200}
        recyclingKey={photo.id}
      />
      {isSelecting && (
        <View style={styles.selectOverlay}>
          <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
            {isSelected && (
              <Ionicons name="checkmark" size={14} color={colors.neutral.white} />
            )}
          </View>
        </View>
      )}
    </Pressable>
  );
}

function LoadingSkeleton() {
  return (
    <View style={styles.skeletonGrid}>
      {Array.from({ length: 9 }).map((_, i) => (
        <Skeleton
          key={i}
          variant="rectangular"
          width={ITEM_SIZE}
          height={ITEM_SIZE}
          borderRadius={0}
        />
      ))}
    </View>
  );
}

export function PhotoGrid({
  photos,
  onPhotoPress,
  isSelecting = false,
  selectedIds = new Set(),
  onToggleSelect,
  loading = false,
  onEndReached,
  ListHeaderComponent,
}: PhotoGridProps) {
  if (loading && photos.length === 0) {
    return (
      <View>
        {ListHeaderComponent}
        <LoadingSkeleton />
      </View>
    );
  }

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Photo>) => (
      <PhotoItem
        photo={item}
        index={index}
        onPress={() => onPhotoPress(item, index)}
        isSelecting={isSelecting}
        isSelected={selectedIds.has(item.id)}
        onToggleSelect={onToggleSelect ? () => onToggleSelect(item.id) : undefined}
      />
    ),
    [onPhotoPress, isSelecting, selectedIds, onToggleSelect],
  );

  const keyExtractor = useCallback((item: Photo) => item.id, []);

  return (
    <FlatList
      data={photos}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      numColumns={NUM_COLUMNS}
      contentContainerStyle={styles.listContent}
      columnWrapperStyle={styles.columnWrapper}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={ListHeaderComponent}
      showsVerticalScrollIndicator={false}
      removeClippedSubviews
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: spacing['4xl'],
  },
  columnWrapper: {
    gap: GAP,
    marginBottom: GAP,
  },
  photoItem: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  selectOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    padding: spacing.sm,
    alignItems: 'flex-end',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.neutral.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.accent.gold,
    borderColor: colors.accent.gold,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    padding: GAP,
  },
  sectionHeader: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary.navy,
  },
});
