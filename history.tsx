import React, { useCallback, useMemo } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import AppIcon from '@/components/AppIcon';
import { useColors } from '@/hooks/useColors';
import { useTranslationHistory, HistoryItem } from '@/context/TranslationContext';

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return 'ခဲၫ့ခဲၫ့ယီၩ';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} မံၫနံၩ လၧခဲၫ့`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} နၩ လၧခဲၫ့`;
  const days = Math.floor(hours / 24);
  return `${days} နံၩ လၧခဲၫ့`;
}

interface HistoryCardProps {
  item: HistoryItem;
  onDelete: (id: string) => void;
  colors: ReturnType<typeof import('@/hooks/useColors').useColors>;
}

function HistoryCard({ item, onDelete, colors }: HistoryCardProps) {
  const sourceLabel = item.direction === 'myanmar-to-karen' ? 'ပယၩ့' : 'ဖျိၩ့';
  const targetLabel = item.direction === 'myanmar-to-karen' ? 'ဖျိၩ့' : 'ပယၩ့';

  const styles = useMemo(() => cardStyles(colors), [colors]);

  return (
    <View style={styles.card}>
      {/* Meta row */}
      <View style={styles.metaRow}>
        <View style={styles.dirBadge}>
          <Text style={styles.dirBadgeText}>
            {sourceLabel} → {targetLabel}
          </Text>
        </View>
        {item.source === 'api' ? (
          <View style={[styles.sourceBadge, styles.sourceBadgeAI]}>
            <AppIcon name="sparkles" size={10} color={colors.accent} />
            <Text style={[styles.sourceBadgeText, { color: colors.accent }]}>AI</Text>
          </View>
        ) : item.source === 'partial' ? (
          <View style={styles.sourceBadge}>
            <AppIcon name="git-merge-outline" size={10} color={colors.primary} />
            <Text style={styles.sourceBadgeText}>လံၬဆၧချဲၩ့ + AI</Text>
          </View>
        ) : (
          <View style={styles.sourceBadge}>
            <AppIcon name="book" size={10} color={colors.primary} />
            <Text style={styles.sourceBadgeText}>လံၬဆၧချဲၩ့</Text>
          </View>
        )}
        <Text style={styles.timeText}>{timeAgo(item.timestamp)}</Text>
        <TouchableOpacity
          onPress={() => onDelete(item.id)}
          style={styles.deleteBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <AppIcon name="trash-outline" size={15} color={colors.destructive} />
        </TouchableOpacity>
      </View>

      {/* Source text */}
      <View style={styles.textBlock}>
        <Text style={styles.langLabel}>{sourceLabel}</Text>
        <Text style={styles.sourceText} numberOfLines={3} selectable={false}>
          {item.sourceText}
        </Text>
      </View>

      <View style={styles.divider} />

      {/* Translation */}
      <View style={styles.textBlock}>
        <Text style={styles.langLabel}>{targetLabel}</Text>
        <Text style={styles.translationText} numberOfLines={3} selectable={false}>
          {item.translatedText}
        </Text>
      </View>
    </View>
  );
}

function cardStyles(colors: ReturnType<typeof import('@/hooks/useColors').useColors>) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      marginBottom: 10,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 10,
    },
    dirBadge: {
      backgroundColor: colors.muted,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 20,
    },
    dirBadgeText: {
      fontSize: 11,
      color: colors.mutedForeground,
    },
    sourceBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      backgroundColor: colors.muted,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sourceBadgeAI: {
      borderColor: colors.accent,
      backgroundColor: colors.muted,
    },
    sourceBadgeText: {
      fontSize: 10,
      color: colors.primary,
    },
    timeText: {
      fontSize: 11,
      color: colors.mutedForeground,
      flex: 1,
      textAlign: 'right',
    },
    deleteBtn: {
      padding: 2,
    },
    textBlock: {
      gap: 3,
    },
    langLabel: {
      fontSize: 10,
      color: colors.mutedForeground,
    },
    sourceText: {
      fontSize: 15,
      // No fontFamily — system font supports Myanmar/Karen script
      color: colors.foreground,
      lineHeight: 24,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 10,
    },
    translationHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    copyBtn: {
      padding: 2,
    },
    translationText: {
      fontSize: 15,
      // No fontFamily — system font supports Myanmar/Karen script
      color: colors.foreground,
      lineHeight: 24,
    },
  });
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { history, deleteHistoryItem, clearHistory, isHistoryLoaded } =
    useTranslationHistory();

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const handleDelete = useCallback(
    (id: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      deleteHistoryItem(id);
    },
    [deleteHistoryItem]
  );

  const handleClearAll = useCallback(() => {
    Alert.alert('ဖးဖီၩ့', 'မိထုၭထၪ့ဖးဖီၩ့ထီးလူၬဧၪ?', [
      { text: 'မၩလၩ့', style: 'cancel' },
      {
        text: 'ထုၭထၪ့ထီးလူၬ',
        style: 'destructive',
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          clearHistory();
        },
      },
    ]);
  }, [clearHistory]);

  const styles = useMemo(() => makeStyles(colors), [colors]);

  const renderItem = useCallback(
    ({ item }: { item: HistoryItem }) => (
      <HistoryCard item={item} onDelete={handleDelete} colors={colors} />
    ),
    [handleDelete, colors]
  );

  const keyExtractor = useCallback((item: HistoryItem) => item.id, []);

  return (
    <View style={[styles.root, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ဖးဖီၩ့</Text>
        {history.length > 0 && (
          <TouchableOpacity onPress={handleClearAll} style={styles.clearAllBtn}>
            <AppIcon name="trash-outline" size={14} color={colors.destructive} />
            <Text style={styles.clearAllText}>ထုၭထၪ့ထီးလူၬ</Text>
          </TouchableOpacity>
        )}
      </View>

      {!isHistoryLoaded ? null : history.length === 0 ? (
        <View style={styles.emptyState}>
          <AppIcon name="time-outline" size={52} color={colors.border} />
          <Text style={styles.emptyTitle}>ဖးဖီၩ့အီၪအ့ၬ</Text>
          <Text style={styles.emptySubtitle}>
            နဆၧကွ့ၭကျိၭထဲၩ့အဖးဖီၩ့ မိဖျီၪထၪ့လၧယီၩ.
          </Text>
        </View>
      ) : (
        <FlatList
          data={history}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: bottomPad + 110 },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={history.length > 0}
        />
      )}

    </View>
  );
}

function makeStyles(colors: ReturnType<typeof import('@/hooks/useColors').useColors>) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.card,
    },
    headerTitle: {
      fontSize: 22,
      color: colors.foreground,
    },
    clearAllBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.destructive,
    },
    clearAllText: {
      fontSize: 13,
      color: colors.destructive,
    },
    listContent: {
      padding: 16,
    },
    emptyState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      paddingHorizontal: 40,
    },
    emptyTitle: {
      fontSize: 18,
      color: colors.foreground,
    },
    emptySubtitle: {
      fontSize: 14,
      color: colors.mutedForeground,
      textAlign: 'center',
      lineHeight: 22,
    },
  });
}
