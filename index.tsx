import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import AppIcon from '@/components/AppIcon';
import { useColors } from '@/hooks/useColors';
import { useTranslationHistory } from '@/context/TranslationContext';
import {
  initDictionary,
  translate,
  getDictionarySize,
  searchDictionary,
  scanForScams,
} from '@/services/translator';
import type {
  TranslationDirection,
  TranslationResult,
  SearchResult,
  ScamScanResult,
} from '@/services/translator';
import Toast, { ToastType } from '@/components/Toast';

interface ToastState { message: string; type: ToastType; key: number }

// ─── Neon glow helper ────────────────────────────────────────────────────────
function glowStyle(color: string, radius = 10) {
  return Platform.select({
    ios: {
      shadowColor: color,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.9,
      shadowRadius: radius,
    },
    android: { elevation: 8 },
    default: {},
  });
}

// ─── Scam Risk Badge ─────────────────────────────────────────────────────────
const RISK_META = {
  low:    { color: '#00FFB3', label: 'ဆၧဘၪထံၭဘၪနဲၪ့အီၪအ့ၬ', icon: 'shield-checkmark' as const },
  medium: { color: '#FFD700', label: 'ယိထွ့ၫဆံၭ', icon: 'warning' as const },
  high:   { color: '#FF3366', label: 'ဆၧဘၪထံၭဘၪနဲၪ့အၪ', icon: 'alert-circle' as const },
};

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function TranslateScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addToHistory } = useTranslationHistory();

  const [direction, setDirection]     = useState<TranslationDirection>('myanmar-to-karen');
  const [sourceText, setSourceText]   = useState('');
  const [result, setResult]           = useState<TranslationResult | null>(null);
  const [isLoading, setIsLoading]     = useState(false);
  const [dictionaryReady, setDictionaryReady] = useState(getDictionarySize() > 0);
  const [toast, setToast]             = useState<ToastState | null>(null);

  // Search
  const [searchQuery, setSearchQuery]         = useState('');
  const [searchResults, setSearchResults]     = useState<SearchResult[]>([]);
  const [searchFocused, setSearchFocused]     = useState(false);

  // Scam scan
  const [scamResult, setScamResult]           = useState<ScamScanResult | null>(null);
  const [scamModalVisible, setScamModalVisible] = useState(false);

  // Live translate
  const [liveTranslate, setLiveTranslate]     = useState(false);
  const liveDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let mounted = true;
    initDictionary()
      .then(() => {
        if (mounted) setDictionaryReady(true);
      })
      .catch(() => {
        // The root layout shows the explicit dictionary loading error state.
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Animations
  const swapRotation   = useSharedValue(0);
  const outputOpacity  = useSharedValue(0);
  const outputTransY   = useSharedValue(24);
  const btnPulse       = useSharedValue(1);
  const glowPulse      = useSharedValue(0.6);

  // Subtle glow pulse on translate button
  useEffect(() => {
    glowPulse.value = withRepeat(
      withSequence(withTiming(1, { duration: 1400 }), withTiming(0.5, { duration: 1400 })),
      -1,
      true,
    );
  }, [glowPulse]);

  const swapAnimStyle   = useAnimatedStyle(() => ({
    transform: [{ rotate: `${swapRotation.value}deg` }],
  }));
  const outputAnimStyle = useAnimatedStyle(() => ({
    opacity: outputOpacity.value,
    transform: [{ translateY: outputTransY.value }],
  }));
  const btnGlowStyle    = useAnimatedStyle(() => ({
    opacity: glowPulse.value,
  }));
  const btnScaleStyle   = useAnimatedStyle(() => ({
    transform: [{ scale: btnPulse.value }],
  }));

  // ── Helpers ──────────────────────────────────────────────────────────────
  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type, key: Date.now() });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const sourceLang   = direction === 'myanmar-to-karen' ? 'ပယၩ့' : 'ဖျိၩ့';
  const targetLang   = direction === 'myanmar-to-karen' ? 'ဖျိၩ့' : 'ပယၩ့';
  const sourceLangEn = direction === 'myanmar-to-karen' ? 'ပယၩ့အလံၬ' : 'ဖျိၩ့အလံၬ';
  const targetLangEn = direction === 'myanmar-to-karen' ? 'ဖျိၩ့' : 'ပယၩ့';

  // ── Search ───────────────────────────────────────────────────────────────
  const handleSearchChange = useCallback((q: string) => {
    setSearchQuery(q);
    if (q.trim().length > 0) {
      setSearchResults(searchDictionary(q, direction, 8));
    } else {
      setSearchResults([]);
    }
  }, [direction]);

  const handleSearchSelect = useCallback((item: SearchResult) => {
    setSourceText(direction === 'myanmar-to-karen' ? item.myanmar : item.karen);
    setSearchQuery('');
    setSearchResults([]);
    setSearchFocused(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [direction]);

  // ── Swap ─────────────────────────────────────────────────────────────────
  const handleSwap = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    swapRotation.value = withTiming(swapRotation.value + 180, { duration: 350 });
    setDirection(prev => prev === 'myanmar-to-karen' ? 'karen-to-myanmar' : 'myanmar-to-karen');
    if (result?.text) {
      setSourceText(result.text);
      setResult(null);
      outputOpacity.value = withTiming(0, { duration: 150 });
    }
    setSearchResults([]);
    setSearchQuery('');
  }, [result, swapRotation, outputOpacity]);

  // ── Clear ────────────────────────────────────────────────────────────────
  const handleClear = useCallback(() => {
    setSourceText('');
    setResult(null);
    setScamResult(null);
    outputOpacity.value = withTiming(0, { duration: 200 });
  }, [outputOpacity]);

  // ── Paste ────────────────────────────────────────────────────────────────
  const handlePaste = useCallback(async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text?.trim()) {
        setSourceText(text.trim());
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        showToast('Clipboard ဖၧၩ့ လံၬအယၪအီၪအ့ၬ', 'info');
      }
    } catch {
      showToast('Clipboard လဲၩထဲၩ့န့ဘၪအ့ၬ', 'error');
    }
  }, [showToast]);

  // ── Core translate ────────────────────────────────────────────────────────
  const runTranslate = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setIsLoading(true);
    outputOpacity.value = withTiming(0, { duration: 150 });
    outputTransY.value  = 24;
    btnPulse.value = withSequence(
      withTiming(0.96, { duration: 100 }),
      withTiming(1,    { duration: 100 }),
    );
    try {
      const r = await translate(trimmed, direction);
      setResult(r);
      outputOpacity.value = withTiming(1, { duration: 350 });
      outputTransY.value  = withSpring(0, { damping: 18, stiffness: 180 });
      if (r.source === 'not_found') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        addToHistory({ sourceText: trimmed, translatedText: r.text, direction, source: r.source });
      }
    } catch (err) {
      showToast('ကွ့ၭကျိၭထဲၩ့မၩန့ဘၪအ့ၬ. ယိထဲၩ့ API key ဒဲဆၧဆဲၫ့ထဲၩ့အ့ၫ့တၫနဲၭဆံၭ.', 'error');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  }, [direction, addToHistory, showToast, outputOpacity, outputTransY, btnPulse]);

  const handleTranslate = useCallback(() => {
    if (!sourceText.trim()) {
      showToast('နုၬလံၬအယၪလၧနမိကွ့ၭကျိၭထဲၩ့ဆံၭ', 'error');
      return;
    }
    if (overLimit) {
      showToast(`လံၬအယၪအၪနဲၪ့ ${WORD_LIMIT.toLocaleString()} လံၬ. ထုၭလၩ့နးဆံၭ.`, 'error');
      return;
    }
    runTranslate(sourceText);
  }, [sourceText, runTranslate, showToast]);

  // ── Live Translate ────────────────────────────────────────────────────────
  const handleToggleLive = useCallback(() => {
    setLiveTranslate(prev => {
      const next = !prev;
      showToast(next ? 'ကွ့ၭကျိၭထဲၩ့ခၫ့ဖျိၫ့ယူၭ' : 'ကွ့ၭကျိၭထဲၩ့ပံၭထၪ့ယူၭ', 'info');
      return next;
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [showToast]);

  useEffect(() => {
    if (!liveTranslate || !sourceText.trim()) return;
    if (liveDebounce.current) clearTimeout(liveDebounce.current);
    liveDebounce.current = setTimeout(() => runTranslate(sourceText), 900);
    return () => { if (liveDebounce.current) clearTimeout(liveDebounce.current); };
  }, [sourceText, liveTranslate, runTranslate]);

  // ── Scam Scan ─────────────────────────────────────────────────────────────
  const handleScamScan = useCallback(() => {
    if (!sourceText.trim()) {
      showToast('နုၬလံၬအယၪအခၪ့ထံၭဆံၭ', 'info');
      return;
    }
    const r = scanForScams(sourceText);
    setScamResult(r);
    setScamModalVisible(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [sourceText, showToast]);

  // ── Upload File ───────────────────────────────────────────────────────────
  const handleUploadFile = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showToast('ဒုၭအီၪအခွင့်အရေး လၧ Gallery အဂးဆံၭ', 'error');
        return;
      }
      const pick = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        quality: 0.9,
        allowsEditing: false,
      });
      if (!pick.canceled && pick.assets.length > 0) {
        showToast('ဂီၩ့ဎိၭထၬဂီၩ့. OCR အီၪအ့ၬလဖၧၫ့; ကွ့ၭလံၬအယၪလၧလၩ့ဆၫ့ဆံၭ.', 'info');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {
      showToast('အီၪဖျီၪ Gallery န့ဘၪအ့ၬ', 'error');
    }
  }, [showToast]);

  const topPad    = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;
  const hasSource  = sourceText.trim().length > 0;
  const wordCount  = sourceText.trim() === '' ? 0 : sourceText.trim().split(/\s+/).length;
  const WORD_LIMIT = 5000;
  const overLimit  = wordCount > WORD_LIMIT;
  const styles     = useMemo(() => makeStyles(colors), [colors]);
  const showDropdown = searchFocused && searchResults.length > 0;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={[styles.root, { paddingTop: topPad }]}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>ကွ့ၭကျိၭထဲၩ့</Text>
          <Text style={styles.headerSub}>ပယၩ့ ဒဲ ဖျိၩ့ ကွ့ၭကျိၭထဲၩ့</Text>
        </View>
        <View style={[styles.headerBadge, glowStyle(colors.glowMint, 8)]}>
          <AppIcon name="book-outline" size={11} color={colors.accent} />
          <Text style={styles.headerBadgeText}>
            {dictionaryReady ? getDictionarySize().toLocaleString() : '…'} ဆၧချဲၩ့
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 120 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Search bar ─────────────────────────────────────────────── */}
        <View style={[styles.searchBar, searchFocused && styles.searchBarFocused,
                      searchFocused ? glowStyle(colors.glowCyan, 12) : {}]}>
          <AppIcon name="search" size={16} color={searchFocused ? colors.primary : colors.mutedForeground} />
          <TextInput
            style={styles.searchInput}
            contextMenuHidden
            placeholder="ယိဎွါလၨဆၧချဲၩ့..."
            placeholderTextColor={colors.mutedForeground}
            value={searchQuery}
            onChangeText={handleSearchChange}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => { setSearchQuery(''); setSearchResults([]); }}>
              <AppIcon name="close-circle" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

        {/* ── Search dropdown ─────────────────────────────────────────── */}
        {showDropdown && (
          <View style={[styles.searchDropdown, glowStyle(colors.glowCyan, 8)]}>
            {searchResults.map((item, i) => (
              <Pressable
                key={i}
                style={({ pressed }) => [styles.searchItem, pressed && styles.searchItemPressed]}
                onPress={() => handleSearchSelect(item)}
              >
                <Text style={styles.searchItemMm} numberOfLines={1}>
                  {direction === 'myanmar-to-karen' ? item.myanmar : item.karen}
                </Text>
                <AppIcon name="arrow-forward" size={12} color={colors.mutedForeground} />
                <Text style={styles.searchItemKr} numberOfLines={1}>
                  {direction === 'myanmar-to-karen' ? item.karen : item.myanmar}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* ── Language bar ────────────────────────────────────────────── */}
        <View style={styles.langBar}>
          <View style={[styles.langPill, glowStyle(colors.glowCyan, 6)]}>
            <Text style={styles.langScript}>{sourceLang}</Text>
            <Text style={styles.langEn}>{sourceLangEn}</Text>
          </View>

          <Pressable onPress={handleSwap} style={[styles.swapBtn, glowStyle(colors.glowCyan, 14)]}>
            <Animated.View style={swapAnimStyle}>
              <LinearGradient
                colors={[colors.glowCyan, colors.glowPink]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.swapGradient}
              >
                <AppIcon name="swap-horizontal" size={22} color="#fff" />
              </LinearGradient>
            </Animated.View>
          </Pressable>

          <View style={[styles.langPill, glowStyle(colors.glowPink, 6)]}>
            <Text style={styles.langScript}>{targetLang}</Text>
            <Text style={styles.langEn}>{targetLangEn}</Text>
          </View>
        </View>

        {/* ── Input card ──────────────────────────────────────────────── */}
        <View style={[styles.inputCard, glowStyle(overLimit ? colors.glowPink : colors.glowCyan, 6),
          overLimit && styles.inputCardOver]}>
          {/* Scam Scan badge — top-right corner of card */}
          <Pressable
            style={[styles.scamScanBadge, glowStyle(colors.glowMint, 8)]}
            onPress={handleScamScan}
          >
            <AppIcon name="shield-checkmark-outline" size={13} color={colors.accent} />
            <Text style={styles.scamScanText}>ယိဎွါဆၧလံဆၧလီၫ</Text>
          </Pressable>

          <TextInput
            style={styles.textInput}
            contextMenuHidden
            placeholder={`နုၬ ${sourceLangEn} လံၬအယၪ...`}
            placeholderTextColor={colors.mutedForeground}
            value={sourceText}
            onChangeText={setSourceText}
            multiline
            textAlignVertical="top"
          />

          {sourceText.length > 0 && (
            <Text style={[styles.charCount, overLimit && styles.charCountOver]}>
              {wordCount.toLocaleString()} / {WORD_LIMIT.toLocaleString()} လံၬအယၪ
            </Text>
          )}

          {/* Paste button — bottom-right */}
          <View style={styles.pasteRow}>
            <View style={{ flex: 1 }} />
            <Pressable
              style={[styles.pasteBtn, glowStyle(colors.glowCyan, 6)]}
              onPress={handlePaste}
            >
              <AppIcon name="clipboard-outline" size={13} color={colors.primary} />
              <Text style={styles.pasteBtnText}>နုၬထဲၩ့</Text>
            </Pressable>
          </View>
        </View>

        {/* ── Action row ──────────────────────────────────────────────── */}
        <View style={styles.actionRow}>
          <Pressable
            style={({ pressed }) => [
              styles.actionChip,
              !hasSource && styles.actionChipDisabled,
              pressed && styles.actionChipPressed,
            ]}
            onPress={handleClear}
            disabled={!hasSource}
          >
            <AppIcon name="close-circle-outline" size={14}
              color={hasSource ? colors.secondary : colors.mutedForeground} />
            <Text style={[styles.actionChipText, !hasSource && { color: colors.mutedForeground }]}>
              ထုၭထၪ့
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionChip,
              liveTranslate && styles.actionChipActive,
              pressed && styles.actionChipPressed,
              liveTranslate ? glowStyle(colors.glowCyan, 8) : {},
            ]}
            onPress={handleToggleLive}
          >
            <AppIcon
              name={liveTranslate ? 'radio' : 'radio-outline'}
              size={14}
              color={liveTranslate ? colors.primary : colors.mutedForeground}
            />
            <Text style={[styles.actionChipText, liveTranslate && { color: colors.primary }]}>
              ကွ့ၭကျိၭထဲၩ့
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.actionChip, pressed && styles.actionChipPressed]}
            onPress={handleUploadFile}
          >
            <AppIcon name="cloud-upload-outline" size={14} color={colors.mutedForeground} />
            <Text style={styles.actionChipText}>ဒုၭနုၭလံၬဖဲၫ့</Text>
          </Pressable>
        </View>

        {/* ── Translate button ─────────────────────────────────────────── */}
        <Animated.View style={[btnScaleStyle]}>
          <TouchableOpacity
            onPress={handleTranslate}
            disabled={!hasSource || isLoading || overLimit}
            activeOpacity={0.85}
          >
            {/* Outer glow layer */}
            <Animated.View style={[styles.translateGlow, btnGlowStyle,
              (!hasSource || isLoading || overLimit) && { opacity: 0.2 },
              glowStyle(overLimit ? colors.glowPink : colors.glowCyan, 20)]} />

            <LinearGradient
              colors={
                overLimit
                  ? ['#FF2D78', '#7928CA', '#FF2D78']
                  : (!hasSource || isLoading)
                    ? ['#1A3050', '#1A2040', '#1A3050']
                    : ['#00D4FF', '#7928CA', '#FF2D78']
              }
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.translateBtn}
            >
              {isLoading ? (
                <>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={styles.translateBtnText}>ကွ့ၭကျိၭထဲၩ့ယူၭ…</Text>
                </>
              ) : overLimit ? (
                <>
                  <AppIcon name="warning-outline" size={18} color="#fff" />
                  <Text style={styles.translateBtnText}>လံၬအယၪအၪနၭ ({wordCount.toLocaleString()})</Text>
                </>
              ) : (
                <>
                  <Text style={styles.translateWave}>〜〜</Text>
                  <AppIcon name="translate" size={20} color="#fff" />
                  <Text style={styles.translateBtnText}>ကွ့ၭကျိၭထဲၩ့</Text>
                  <Text style={styles.translateWave}>〜〜</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* ── Output card ──────────────────────────────────────────────── */}
        {result && (
          <Animated.View
            style={[
              styles.outputCard,
              result.source === 'not_found' && styles.outputCardNotFound,
              result.source !== 'not_found' && glowStyle(colors.glowCyan, 8),
              outputAnimStyle,
            ]}
          >
            {result.source === 'not_found' ? (
              <View style={styles.notFoundContent}>
                <AppIcon name="search-outline" size={28} color={colors.mutedForeground} />
                <Text style={styles.notFoundTitle}>လံၬဆၧချဲၩ့ဖၧၩ့ ယိဎွါန့ဘၪအ့ၬ</Text>
                <Text style={styles.notFoundSub}>
                  ဒုၭနုၬ OpenAI API key လၧဆၧဎိၭဒီၪအဖၧၩ့, ဒဲမၩန့ AI အကူၩအဂး.
                </Text>
              </View>
            ) : (
              <>
                {/* ── Header row: source badge + validation status ── */}
                <View style={styles.outputHeader}>
                  <View style={styles.outputBadgeRow}>
                    {result.source === 'api' ? (
                      <View style={[styles.sourceBadge, styles.sourceBadgeAI]}>
                        <AppIcon name="sparkles" size={11} color={colors.accent} />
                        <Text style={[styles.sourceBadgeText, { color: colors.accent }]}>✨ AI</Text>
                      </View>
                    ) : result.source === 'partial' ? (
                      <View style={[styles.sourceBadge, styles.sourceBadgePartial]}>
                        <AppIcon name="git-merge-outline" size={11} color={colors.secondary} />
                        <Text style={[styles.sourceBadgeText, { color: colors.secondary }]}>📖+✨ လံၬဆၧချဲၩ့ + AI</Text>
                      </View>
                    ) : (
                      <View style={styles.sourceBadge}>
                        <AppIcon name="book" size={11} color={colors.primary} />
                        <Text style={styles.sourceBadgeText}>📖 လံၬဆၧချဲၩ့</Text>
                      </View>
                    )}
                    {result.validated && (
                      <View style={[styles.sourceBadge, styles.sourceBadgeValidated]}>
                        <AppIcon name="shield-checkmark-outline" size={11} color={colors.glowMint} />
                        <Text style={[styles.sourceBadgeText, { color: colors.glowMint }]}>✓ Reviewed</Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* ── Validation warnings (heuristic issues) ── */}
                {result.warnings.length > 0 && (
                  <View style={styles.warningBox}>
                    <View style={styles.warningHeader}>
                      <AppIcon name="warning-outline" size={13} color={colors.glowPink} />
                      <Text style={styles.warningTitle}>ဆၧယိစ့ၩရၫ့အဆၧနဲၪ</Text>
                    </View>
                    {result.warnings.map((w, i) => (
                      <Text key={i} style={styles.warningItem}>· {w}</Text>
                    ))}
                  </View>
                )}

                <Text style={styles.outputLangLabel}>{targetLangEn}</Text>
                <Text style={styles.outputText} selectable={false}>{result.text}</Text>
              </>
            )}
          </Animated.View>
        )}
      </ScrollView>

      {/* ── Scam Scan Modal ──────────────────────────────────────────────── */}
      <Modal
        visible={scamModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setScamModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setScamModalVisible(false)}>
          <Pressable style={[styles.modalCard, glowStyle(
            scamResult?.risk === 'high' ? colors.glowPink :
            scamResult?.risk === 'medium' ? '#FFD700' : colors.glowMint, 16
          )]}>
            <View style={styles.modalHeader}>
              <AppIcon
                name={RISK_META[scamResult?.risk ?? 'low'].icon}
                size={28}
                color={RISK_META[scamResult?.risk ?? 'low'].color}
              />
              <Text style={[styles.modalTitle, { color: RISK_META[scamResult?.risk ?? 'low'].color }]}>
                {RISK_META[scamResult?.risk ?? 'low'].label}
              </Text>
            </View>

            {scamResult?.flags && scamResult.flags.length > 0 ? (
              <>
                <Text style={styles.modalSub}>ဆၧအၪ့ယိၪအနဲၪ့ လၧၩ့ဘၪ:</Text>
                {scamResult.flags.map((flag, i) => (
                  <View key={i} style={styles.flagRow}>
                    <AppIcon name="alert-circle-outline" size={13} color="#FFD700" />
                    <Text style={styles.flagText}>{flag}</Text>
                  </View>
                ))}
                {scamResult.matchedTerms.length > 0 && (
                  <Text style={styles.matchedTerms}>
                    Matched text: {scamResult.matchedTerms.join(', ')}
                  </Text>
                )}
              </>
            ) : (
              <Text style={styles.modalSub}>လံၬအယၪဖၧၩ့ ဆၧလံဆၧလီၫအနဲၪ့ ဒၪန့အ့ၬ.</Text>
            )}
            <Text style={styles.scanDisclaimer}>
              This is a keyword-based warning, not proof that a message is safe or fraudulent.
            </Text>

            <Pressable style={[styles.modalClose, glowStyle(colors.glowCyan, 6)]}
              onPress={() => setScamModalVisible(false)}>
              <Text style={styles.modalCloseText}>ပံၭထၪ့</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {toast && <Toast key={toast.key} message={toast.message} type={toast.type} />}
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
function makeStyles(colors: ReturnType<typeof import('@/hooks/useColors').useColors>) {
  const C = colors as typeof colors & {
    glowCyan: string; glowPink: string; glowMint: string; secondary: string;
  };

  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: C.background,
    },

    // Header
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      backgroundColor: C.card,
    },
    headerTitle: {
      fontSize: 24,
      color: C.primary,
      fontWeight: '700',
    },
    headerSub: {
      fontSize: 11,
      color: C.mutedForeground,
      marginTop: 2,
    },
    headerBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      borderWidth: 1,
      borderColor: C.glowMint,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 20,
      backgroundColor: C.muted,
    },
    headerBadgeText: {
      fontSize: 11,
      fontWeight: '600',
      color: C.accent,
    },

    // Scroll
    scroll: { flex: 1 },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
      gap: 12,
    },

    // Search
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: C.card,
      borderRadius: C.radius,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 14,
      paddingVertical: 11,
    },
    searchBarFocused: {
      borderColor: C.primary,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: C.foreground,
      padding: 0,
    },
    searchDropdown: {
      backgroundColor: C.card,
      borderRadius: C.radius,
      borderWidth: 1,
      borderColor: C.primary,
      overflow: 'hidden',
      marginTop: -8,
    },
    searchItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 10,
      gap: 8,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    searchItemPressed: { backgroundColor: C.muted },
    searchItemMm: {
      flex: 1,
      fontSize: 13,
      color: C.foreground,
    },
    searchItemKr: {
      flex: 1,
      fontSize: 13,
      color: C.mutedForeground,
    },

    // Language bar
    langBar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: C.card,
      borderRadius: C.radius,
      borderWidth: 1,
      borderColor: C.border,
      overflow: 'visible',
    },
    langPill: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 16,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: C.radius,
      margin: 6,
      backgroundColor: C.muted,
    },
    langScript: {
      fontSize: 18,
      color: C.foreground,
      fontWeight: '600',
    },
    langEn: {
      fontSize: 11,
      color: C.mutedForeground,
      marginTop: 2,
    },
    swapBtn: {
      borderRadius: 28,
      overflow: 'hidden',
      marginHorizontal: 6,
    },
    swapGradient: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },

    // Input card
    inputCard: {
      backgroundColor: C.card,
      borderRadius: C.radius,
      borderWidth: 1,
      borderColor: C.border,
      overflow: 'hidden',
    },
    scamScanBadge: {
      position: 'absolute',
      top: 10,
      right: 10,
      zIndex: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: C.muted,
      borderWidth: 1,
      borderColor: C.glowMint,
      borderRadius: 20,
      paddingHorizontal: 9,
      paddingVertical: 5,
    },
    scamScanText: {
      fontSize: 11,
      fontWeight: '600',
      color: C.accent,
    },
    textInput: {
      minHeight: 220,
      maxHeight: 520,
      paddingTop: 16,
      paddingHorizontal: 16,
      paddingBottom: 8,
      paddingRight: 100, // space for Scam Scan badge
      fontSize: 16,
      fontFamily: Platform.OS === 'ios' ? undefined : 'sans-serif',
      color: C.foreground,
      includeFontPadding: Platform.OS === 'android' ? true : undefined,
      lineHeight: 32,
    },
    charCount: {
      fontSize: 11,
      color: C.mutedForeground,
      textAlign: 'right',
      paddingRight: 14,
      paddingBottom: 4,
    },
    charCountOver: {
      color: C.glowPink,
      fontWeight: '600',
    },
    inputCardOver: {
      borderColor: C.glowPink,
    },
    pasteRow: {
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: C.border,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    pasteBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: C.muted,
      borderWidth: 1,
      borderColor: C.primary,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    pasteBtnText: {
      fontSize: 13,
      fontWeight: '500',
      color: C.primary,
    },

    // Action row
    actionRow: {
      flexDirection: 'row',
      gap: 8,
    },
    actionChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: C.radius,
      paddingVertical: 10,
      paddingHorizontal: 4,
    },
    actionChipActive: {
      borderColor: C.primary,
      backgroundColor: C.muted,
    },
    actionChipDisabled: { opacity: 0.4 },
    actionChipPressed: { opacity: 0.7 },
    actionChipText: {
      fontSize: 11,
      fontWeight: '500',
      color: C.mutedForeground,
    },

    // Translate button
    translateGlow: {
      position: 'absolute',
      top: -4,
      left: -4,
      right: -4,
      bottom: -4,
      borderRadius: C.radius + 4,
      backgroundColor: 'transparent',
      borderWidth: 2,
      borderColor: C.primary,
    },
    translateBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 17,
      borderRadius: C.radius,
    },
    translateWave: {
      fontSize: 14,
      color: 'rgba(255,255,255,0.5)',
    },
    translateBtnText: {
      fontSize: 17,
      fontWeight: '700',
      color: '#fff',
    },

    // Output card
    outputCard: {
      backgroundColor: C.outputBg,
      borderRadius: C.radius,
      borderWidth: 1,
      borderColor: C.outputBorder,
      padding: 16,
      gap: 8,
    },
    outputCardNotFound: {
      backgroundColor: C.muted,
      borderColor: C.border,
    },
    notFoundContent: {
      alignItems: 'center' as const,
      paddingVertical: 16,
      gap: 6,
    },
    notFoundTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: C.foreground,
    },
    notFoundSub: {
      fontSize: 13,
      color: C.mutedForeground,
      textAlign: 'center' as const,
    },
    outputHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    outputBadgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flexShrink: 1,
      flexWrap: 'wrap' as const,
    },
    warningBox: {
      backgroundColor: 'rgba(255,45,120,0.08)',
      borderWidth: 1,
      borderColor: 'rgba(255,45,120,0.35)',
      borderRadius: 8,
      padding: 10,
      gap: 4,
    },
    warningHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginBottom: 2,
    },
    warningTitle: {
      fontSize: 11,
      fontWeight: '600' as const,
      color: C.glowPink,
    },
    warningItem: {
      fontSize: 11,
      color: C.mutedForeground,
      lineHeight: 17,
    },
    sourceBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: C.muted,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: C.primary,
    },
    sourceBadgeAI:        { borderColor: C.accent },
    sourceBadgePartial:   { borderColor: C.secondary },
    sourceBadgeValidated: { borderColor: C.glowMint },
    sourceBadgeText: {
      fontSize: 11,
      fontWeight: '500',
      color: C.primary,
    },
    copyBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: C.primary,
    },
    copyBtnText: {
      fontSize: 13,
      fontWeight: '500',
      color: C.primary,
    },
    outputLangLabel: {
      fontSize: 11,
      fontWeight: '500',
      color: C.mutedForeground,
    },
    outputText: {
      fontSize: 18,
      color: C.foreground,
      lineHeight: 30,
    },

    // Scam Modal
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.7)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    modalCard: {
      width: '100%',
      backgroundColor: '#0C1628',
      borderRadius: C.radius + 4,
      borderWidth: 1,
      borderColor: C.border,
      padding: 22,
      gap: 12,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '700',
    },
    modalSub: {
      fontSize: 13,
      color: C.mutedForeground,
    },
    matchedTerms: {
      fontSize: 12,
      color: C.foreground,
      lineHeight: 18,
    },
    scanDisclaimer: {
      fontSize: 11,
      color: C.mutedForeground,
      lineHeight: 16,
    },
    flagRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 3,
    },
    flagText: {
      fontSize: 13,
      color: C.foreground,
      flex: 1,
    },
    modalClose: {
      marginTop: 6,
      backgroundColor: C.muted,
      borderWidth: 1,
      borderColor: C.primary,
      borderRadius: C.radius,
      paddingVertical: 11,
      alignItems: 'center',
    },
    modalCloseText: {
      fontSize: 15,
      fontWeight: '600',
      color: C.primary,
    },
  });
}
