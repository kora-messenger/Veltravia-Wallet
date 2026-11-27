/**
 * Veltravia Wallet — browser tabs screen (Trust parity, Ijezie 27 Nov 2026).
 *
 * Opens from the bottom-left tab counter on Discover and from the counter in the
 * in-app browser. Trust's layout, measured from the 461×1024 capture (1 dp =
 * 1.28 px):
 *   - header capsule, 14 dp side margins: X left, a two-segment pill centred
 *     (open tabs | favourites), 3-dot right
 *   - empty state: illustration ~120 dp tall starting ~121 dp down, title at
 *     ~203 dp, subtitle under it
 *   - a round "+" button centred at the bottom, ~23 dp above the gesture bar
 *
 * The empty illustration is the robot the Activity screen uses for "No activity
 * yet" (`no-activity-robot.png`, light + dark), not the flying saucer: same
 * wallet, same voice for "nothing here yet".
 *
 * The 3-dot is genuinely disabled while no tab is open — dimmed, not pressable,
 * announced as disabled — and turns on as soon as one exists.
 */
import React, { useCallback, useState } from 'react';
import {
  Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { CloseIcon, MoreIcon, HeartIcon, PlusIcon } from '../components/icons';
import {
  closeAllTabs, closeTab, hostOf, openInBrowser, useBrowserState,
} from '../services/browserState';

/** Two stacked rounded squares — "open tabs". Drawn here: it exists nowhere else. */
const StackIcon = ({ size = 20, color = '#000' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={8} y={3} width={13} height={13} rx={3.2} stroke={color} strokeWidth={1.8} />
    <Rect x={3} y={8} width={13} height={13} rx={3.2} stroke={color} strokeWidth={1.8} />
  </Svg>
);

type Segment = 'tabs' | 'favorites';

export default function BrowserTabsScreen() {
  const { theme } = useTheme();
  const dark = theme.mode === 'dark';
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { tabs, favorites } = useBrowserState();
  const { width } = useWindowDimensions();

  const [segment, setSegment] = useState<Segment>('tabs');
  const [menuOpen, setMenuOpen] = useState(false);

  const hasTabs = tabs.length > 0;
  const close = useCallback(() => navigation.goBack(), [navigation]);

  // Two cards per row, 16 dp gutters, matching the 14 dp header margin closely
  // enough that the grid reads as the same sheet.
  const cardW = Math.floor((width - 16 * 2 - 12) / 2);

  const openTabNow = (url: string) => openInBrowser(url);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      {/* ---- header capsule ---- */}
      <View style={[styles.header, { backgroundColor: dark ? theme.surfaceAlt : '#ECECEE' }]}>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close tabs"
          hitSlop={10}
          style={styles.sideBtn}
        >
          <CloseIcon size={20} color={theme.ink} />
        </Pressable>

        <View style={[styles.segment, { backgroundColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.55)' }]}>
          {(['tabs', 'favorites'] as Segment[]).map((s) => {
            const on = segment === s;
            return (
              <Pressable
                key={s}
                onPress={() => setSegment(s)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={s === 'tabs' ? 'Open tabs' : 'Favourite sites'}
                style={[
                  styles.segmentBtn,
                  on && { backgroundColor: dark ? theme.surface : '#FFFFFF' },
                ]}
              >
                {s === 'tabs' ? (
                  <StackIcon size={18} color={on ? theme.ink : theme.inkMuted} />
                ) : (
                  <HeartIcon size={18} color={on ? theme.ink : theme.inkMuted} filled={on} />
                )}
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => setMenuOpen(true)}
          disabled={!hasTabs}
          accessibilityRole="button"
          accessibilityLabel="Tab options"
          accessibilityState={{ disabled: !hasTabs }}
          hitSlop={10}
          style={styles.sideBtn}
        >
          <MoreIcon size={20} color={hasTabs ? theme.ink : theme.inkMuted} />
        </Pressable>
      </View>

      {segment === 'favorites' ? (
        favorites.length === 0 ? (
          <View style={styles.empty}>
            <Image
              source={dark ? require('../assets/no-activity-robot-dark.png') : require('../assets/no-activity-robot.png')}
              style={styles.art}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
            <Text style={[styles.title, { color: theme.ink }]}>No favorites yet</Text>
            <Text style={[styles.sub, { color: theme.inkMuted }]}>Tap the heart in the browser to save a site</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.list}>
            {favorites.map((host) => (
              <Pressable
                key={host}
                onPress={() => openTabNow(host)}
                accessibilityRole="button"
                accessibilityLabel={`Open favourite ${host}`}
                style={({ pressed }) => [
                  styles.favRow,
                  { backgroundColor: dark ? theme.surfaceAlt : '#F5F5F7', opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <View style={[styles.favDot, { backgroundColor: theme.brand }]}>
                  <Text style={styles.favInitial}>{host.slice(0, 1).toUpperCase()}</Text>
                </View>
                <Text style={[styles.favHost, { color: theme.ink }]} numberOfLines={1}>{host}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )
      ) : !hasTabs ? (
        <View style={styles.empty}>
          <Image
            source={dark ? require('../assets/no-activity-robot-dark.png') : require('../assets/no-activity-robot.png')}
            style={styles.art}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <Text style={[styles.title, { color: theme.ink }]}>No tabs</Text>
          <Text style={[styles.sub, { color: theme.inkMuted }]}>Your open tabs will appear here</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.grid}>
          {tabs.map((t) => (
            <View
              key={t.id}
              style={[styles.card, { width: cardW, backgroundColor: dark ? theme.surfaceAlt : '#F5F5F7' }]}
            >
              <Pressable
                onPress={() => navigation.navigate('Browser', { tabId: t.id, url: t.url })}
                accessibilityRole="button"
                accessibilityLabel={`Open tab ${hostOf(t.url)}`}
                style={styles.cardBody}
              >
                <View style={[styles.cardFavicon, { backgroundColor: theme.brand }]}>
                  <Text style={styles.cardInitial}>{hostOf(t.url).slice(0, 1).toUpperCase()}</Text>
                </View>
                <Text style={[styles.cardTitle, { color: theme.ink }]} numberOfLines={1}>
                  {t.title || hostOf(t.url)}
                </Text>
                <Text style={[styles.cardHost, { color: theme.inkMuted }]} numberOfLines={1}>
                  {hostOf(t.url)}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => closeTab(t.id)}
                accessibilityRole="button"
                accessibilityLabel={`Close tab ${hostOf(t.url)}`}
                hitSlop={8}
                style={styles.cardClose}
              >
                <CloseIcon size={16} color={theme.inkMuted} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}

      {/* ---- new tab ---- */}
      <Pressable
        onPress={() => navigation.navigate('Browser')}
        accessibilityRole="button"
        accessibilityLabel="New tab"
        style={({ pressed }) => [
          styles.newTab,
          {
            bottom: insets.bottom + 23,
            backgroundColor: dark ? theme.surfaceAlt : '#F5F5F7',
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <PlusIcon size={22} color={theme.ink} />
      </Pressable>

      {/* ---- the 3-dot menu: a small anchored popover, as in Trust's capture ----
          Measured from the 461×1024 screenshot: card x 158..440 (220 dp wide),
          y 103..174 (55 dp tall) — a full capsule at radius 27.5 dp — sitting
          9 dp under the header capsule with a 16 dp right margin. One row,
          "Close all tabs", 25 dp from the left edge. */}
      {menuOpen && (
        <>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss menu"
          />
          <View
            style={[
              styles.menu,
              {
                backgroundColor: dark ? theme.surfaceAlt : '#FFFFFF',
                shadowColor: '#000000',
              },
            ]}
          >
            <Pressable
              onPress={() => { closeAllTabs(); setMenuOpen(false); }}
              accessibilityRole="button"
              accessibilityLabel="Close all tabs"
              style={({ pressed }) => [styles.menuRow, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text style={[styles.menuText, { color: theme.ink }]}>Close all tabs</Text>
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // 14 dp side margins, 34 dp tall (measured 18..442 px across on a 461 px capture).
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 14,
    marginTop: 8,
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 6,
  },
  sideBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 2, gap: 2 },
  segmentBtn: { width: 46, height: 26, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 60 },
  art: { width: 128, height: 128, marginBottom: 18 },
  title: { fontSize: 20, lineHeight: 27, fontFamily: 'Inter-700', fontWeight: '700', textAlign: 'center' },
  sub: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter-500', marginTop: 8, textAlign: 'center' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 16, paddingBottom: 120 },
  card: { height: 128, borderRadius: 14, padding: 12, justifyContent: 'flex-end' },
  cardBody: { flex: 1, justifyContent: 'flex-end' },
  cardFavicon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  cardInitial: { color: '#FFFFFF', fontSize: 14, fontFamily: 'Inter-700', fontWeight: '700' },
  cardTitle: { fontSize: 14, fontFamily: 'Inter-600', fontWeight: '600' },
  cardHost: { fontSize: 12, fontFamily: 'Inter-500', marginTop: 2 },
  cardClose: { position: 'absolute', top: 8, right: 8, width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },

  list: { padding: 16, gap: 10 },
  favRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 56, borderRadius: 14, paddingHorizontal: 14 },
  favDot: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  favInitial: { color: '#FFFFFF', fontSize: 14, fontFamily: 'Inter-700', fontWeight: '700' },
  favHost: { fontSize: 15, fontFamily: 'Inter-600', fontWeight: '600', flex: 1 },

  newTab: {
    position: 'absolute',
    alignSelf: 'center',
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Popover, measured off Trust's capture (1 dp = 1.28 px).
  menu: {
    position: 'absolute',
    top: 51,          // header: 8 marginTop + 34 height, + 9 gap
    right: 16,
    width: 220,
    height: 55,
    borderRadius: 27.5,
    justifyContent: 'center',
    zIndex: 30,
    elevation: 8,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  menuRow: { flex: 1, justifyContent: 'center', paddingLeft: 25 },
  menuText: { fontSize: 15, fontFamily: 'Inter-600', fontWeight: '600' },
});
