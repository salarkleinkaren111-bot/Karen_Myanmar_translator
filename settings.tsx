import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from '@/components/AppIcon';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { getOpenAIKey, saveOpenAIKey, clearOpenAIKey } from '@/services/apiKeyStore';
import { getDictionarySize } from '@/services/translator';
import Toast, { ToastType } from '@/components/Toast';

interface ToastState {
  message: string;
  type: ToastType;
  key: number;
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [keyInput, setKeyInput] = useState('');
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type, key: Date.now() });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  // Load the stored key on mount
  useEffect(() => {
    getOpenAIKey()
      .then((k) => setSavedKey(k))
      .finally(() => setIsLoading(false));
  }, []);

  const handleSave = useCallback(async () => {
    const trimmed = keyInput.trim();
    if (!trimmed) {
      showToast('API key နုၬဆံၭ', 'error');
      return;
    }
    if (!trimmed.startsWith('sk-')) {
      showToast('API key နီၪ စၭထဲၩ့လၧ "sk-" အဂးလီၫ', 'error');
      return;
    }
    setIsSaving(true);
    try {
      await saveOpenAIKey(trimmed);
      setSavedKey(trimmed);
      setKeyInput('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('API key အီၪက့ၪထၬယူၭ', 'success');
    } catch {
      showToast('API key အီၪက့ၪန့ဘၪအ့ၬ', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [keyInput, showToast]);

  const handleRemove = useCallback(() => {
    const doRemove = async () => {
      await clearOpenAIKey();
      setSavedKey(null);
      setKeyInput('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('API key ထုၭထၪ့ယူၭ', 'info');
    };

    if (Platform.OS === 'web') {
      doRemove();
    } else {
      Alert.alert(
        'API key ထုၭထၪ့',
        'App မိအီၪထဲၩ့လၧ လံၬဆၧချဲၩ့အီၪဒၪအဖၧၩ့. မၩထဲၩ့ဧၪ?',
        [
          { text: 'မၩလၩ့', style: 'cancel' },
          { text: 'ထုၭထၪ့', style: 'destructive', onPress: doRemove },
        ],
      );
    }
  }, [showToast]);

  const maskedKey = savedKey
    ? `${savedKey.slice(0, 7)}${'•'.repeat(20)}${savedKey.slice(-4)}`
    : null;

  const topPad    = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>ဆၧဎိၭဒီၪ</Text>
          <Text style={styles.headerSub}>OpenAI API အဆၧဎိၭဒီၪ</Text>
        </View>
        <View style={styles.headerIcon}>
          <AppIcon name="settings-outline" size={22} color={colors.primary} />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 110 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* How it works */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <AppIcon name="layers-outline" size={18} color={colors.primary} style={styles.infoIcon} />
            <View style={styles.infoTextWrap}>
              <Text style={styles.infoTitle}>ဆၧကွ့ၭကျိၭထဲၩ့ အဖၧၩ့ ၂ မံၩ့</Text>
              <Text style={styles.infoBody}>
                ဆၧကွ့ၭကျိၭထဲၩ့ကိၭဖၧၩ့နီၪ ယိလံၬဆၧချဲၩ့လၧ device ဖၧၩ့အခၪ့ထံၭ (ဖျဲၪ, offline, {getDictionarySize().toLocaleString()} ဆၧချဲၩ့). အ့ၪဒၪန့လံၬအယၪအ့ၬ ဒဲ API key အီၪက့ၪထၬ, app မိကွ့ၭကျိၭထဲၩ့လၧ{' '}
                <Text style={styles.infoEmphasis}>GPT-4o-mini</Text> အဂး.
              </Text>
            </View>
          </View>
        </View>

        {/* Current status */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ဆၧအီၪအဆၧၫ့</Text>
          <View style={styles.statusCard}>
            {isLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : savedKey ? (
              <>
                <View style={styles.statusRow}>
                  <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
                  <Text style={styles.statusText}>API key အီၪက့ၪထၬယူၭ</Text>
                </View>
                <Text style={styles.maskedKey}>{maskedKey}</Text>
                <TouchableOpacity style={styles.removeBtn} onPress={handleRemove}>
                  <AppIcon name="trash-outline" size={15} color={colors.destructive} />
                  <Text style={styles.removeBtnText}>ထုၭထၪ့ key</Text>
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: colors.mutedForeground }]} />
                <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
                  API key အီၪအ့ၬ — လံၬဆၧချဲၩ့အီၪဒၪအဖၧၩ့
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Enter / update key */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{savedKey ? 'အၪ့လဲၩထဲၩ့ API key' : 'ဒုၭနုၬ API key'}</Text>
          <View style={styles.inputCard}>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.keyInput}
                contextMenuHidden
                placeholder="sk-proj-..."
                placeholderTextColor={colors.mutedForeground}
                value={keyInput}
                onChangeText={setKeyInput}
                secureTextEntry={!showKey}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />
              <Pressable onPress={() => setShowKey((v) => !v)} style={styles.eyeBtn}>
                <AppIcon
                  name={showKey ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.mutedForeground}
                />
              </Pressable>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, (!keyInput.trim() || isSaving) && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={!keyInput.trim() || isSaving}
            activeOpacity={0.82}
          >
            {isSaving ? (
              <ActivityIndicator color={colors.primaryForeground} size="small" />
            ) : (
              <AppIcon name="checkmark-circle-outline" size={18} color={colors.primaryForeground} />
            )}
            <Text style={styles.saveBtnText}>{isSaving ? 'အီၪက့ၪထၬယူၭ…' : 'အီၪက့ၪ API key'}</Text>
          </TouchableOpacity>
        </View>

        {/* How to get a key */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>မၩန့ API key ဘဲၫၥ့ၪလဲၪ</Text>
          <View style={styles.guideCard}>
            {[
              { step: '1', text: 'လဲၩလၧ platform.openai.com' },
              { step: '2', text: 'နုၬထဲၩ့န account မံၩ့အီၪထၪ့' },
              { step: '3', text: 'အီၪဖျီၪAPI Keys Secert key အ၁ၧၫ့မံၩ့' },
              { step: '4', text: 'ကွ့ၭဆဲၫထဲၩ့ key ဒဲနုၬထဲၩ့လၧထၭ' },
            ].map(({ step, text }) => (
              <View key={step} style={styles.guideRow}>
                <View style={styles.stepBubble}>
                  <Text style={styles.stepNum}>{step}</Text>
                </View>
                <Text style={styles.guideText}>{text}</Text>
              </View>
            ))}

            <TouchableOpacity
              style={styles.openLinkBtn}
              onPress={() => Linking.openURL('https://platform.openai.com/api-keys')}
            >
              <AppIcon name="open-outline" size={14} color={colors.primary} />
              <Text style={styles.openLinkText}>အီၪဖျီၪ OpenAI API Keys လး</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Privacy note */}
        <View style={styles.privacyCard}>
          <AppIcon name="lock-closed-outline" size={14} color={colors.mutedForeground} />
          <Text style={styles.privacyText}>
            န key နီၪ အီၪဝ့ၫလၧ device ယီၩအဖၧၩ့ဒၪ, encrypted local storage အဖၧၩ့. အ့ၪကွ့ၭကျိၭထဲၩ့လၧ AI နီၪ, key နီၪလဲၩထဲၩ့လၧ OpenAI API ဒၪ.
          </Text>
        </View>
      </ScrollView>

      {toast && <Toast key={toast.key} message={toast.message} type={toast.type} />}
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
    headerSub: {
      fontSize: 11,
      color: colors.mutedForeground,
      marginTop: 1,
    },
    headerIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.muted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scroll: { flex: 1 },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 20,
      gap: 16,
    },
    // Info card
    infoCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
    },
    infoRow: {
      flexDirection: 'row',
      gap: 12,
    },
    infoIcon: { marginTop: 2 },
    infoTextWrap: { flex: 1 },
    infoTitle: {
      fontSize: 14,
      color: colors.foreground,
      marginBottom: 4,
    },
    infoBody: {
      fontSize: 13,
      color: colors.mutedForeground,
      lineHeight: 20,
    },
    infoEmphasis: {
      color: colors.foreground,
    },
    // Sections
    section: { gap: 8 },
    sectionLabel: {
      fontSize: 11,
      color: colors.mutedForeground,
      paddingHorizontal: 4,
    },
    // Status
    statusCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 10,
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    statusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    statusText: {
      fontSize: 14,
      color: colors.foreground,
    },
    maskedKey: {
      fontSize: 13,
      color: colors.mutedForeground,
    },
    removeBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'flex-start',
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.destructive,
    },
    removeBtnText: {
      fontSize: 13,
      color: colors.destructive,
    },
    // Input
    inputCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    keyInput: {
      flex: 1,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 15,
      color: colors.foreground,
    },
    eyeBtn: {
      paddingHorizontal: 14,
      paddingVertical: 14,
    },
    saveBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.primary,
      paddingVertical: 15,
      borderRadius: colors.radius,
    },
    saveBtnDisabled: { opacity: 0.5 },
    saveBtnText: {
      fontSize: 15,
      color: colors.primaryForeground,
    },
    // Guide
    guideCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 14,
    },
    guideRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    stepBubble: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepNum: {
      fontSize: 12,
      color: colors.primaryForeground,
    },
    guideText: {
      fontSize: 14,
      color: colors.foreground,
      flex: 1,
    },
    openLinkBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'flex-start',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.primary,
      marginTop: 2,
    },
    openLinkText: {
      fontSize: 13,
      color: colors.primary,
    },
    // Privacy
    privacyCard: {
      flexDirection: 'row',
      gap: 8,
      alignItems: 'flex-start',
      backgroundColor: colors.muted,
      borderRadius: colors.radius,
      padding: 14,
    },
    privacyText: {
      flex: 1,
      fontSize: 12,
      color: colors.mutedForeground,
      lineHeight: 18,
    },
  });
}
