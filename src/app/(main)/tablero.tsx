import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { CompanyAvatar, FollowUpTag } from '@/components/application-card';
import { Icon } from '@/components/icon';
import { Chip, Muted, PageHeader, Row, useIsDesktop } from '@/components/ui';
import { BOARD_COLUMNS, STATUS } from '@/constants/catalog';
import { Colors, Fonts, Radius, shadow, Space } from '@/constants/theme';
import { useStore } from '@/store/useStore';
import type { Application, Status } from '@/types';

const COL_WIDTH = 272;
const COL_GAP = 12;
const STEP = COL_WIDTH + COL_GAP;

/**
 * Web tooltip. react-native-web drops a `title` prop, so set the attribute on
 * the rendered DOM node instead (no-op on iOS/Android).
 */
const webTitle = (title: string) =>
  Platform.OS === 'web'
    ? { ref: (node: unknown) => (node as { setAttribute?: (k: string, v: string) => void } | null)?.setAttribute?.('title', title) }
    : {};

export default function Board() {
  const apps = useStore((s) => s.applications);
  const setStatus = useStore((s) => s.setStatus);
  const desktop = useIsDesktop();

  const move = (a: Application, dir: -1 | 1) => {
    const next = BOARD_COLUMNS[BOARD_COLUMNS.indexOf(a.status) + dir];
    if (next) setStatus(a.id, next);
  };

  const itemsFor = (s: Status) =>
    apps.filter((a) => a.status === s || (s === 'oferta' && a.status === 'aceptada') || (s === 'rechazada' && a.status === 'retirada'));

  return desktop ? (
    <DesktopBoard itemsFor={itemsFor} move={move} />
  ) : (
    <MobileBoard itemsFor={itemsFor} move={move} />
  );
}

type BoardProps = { itemsFor: (s: Status) => Application[]; move: (a: Application, dir: -1 | 1) => void };

/* ------------------------------------------------------------------ */
/* Desktop: horizontal scroll with snap, edge shadows and arrows       */
/* ------------------------------------------------------------------ */

function DesktopBoard({ itemsFor, move }: BoardProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const [x, setX] = useState(0);
  const [viewW, setViewW] = useState(0);
  const [contentW, setContentW] = useState(0);
  const canLeft = x > 4;
  const canRight = x + viewW < contentW - 4;

  const scrollBy = (dir: -1 | 1) => {
    const target = Math.max(0, Math.round(x / STEP + dir) * STEP);
    ref.current?.scrollTo({ x: target, animated: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg, padding: Space.xxl, gap: Space.lg }}>
      <PageHeader
        title="Tablero"
        subtitle="Vista tipo pipeline. Usá las flechas de cada tarjeta para moverla de etapa."
        right={
          <Row>
            <ScrollArrow dir={-1} disabled={!canLeft} onPress={() => scrollBy(-1)} />
            <ScrollArrow dir={1} disabled={!canRight} onPress={() => scrollBy(1)} />
          </Row>
        }
      />
      <View style={{ flex: 1 }} onLayout={(e: LayoutChangeEvent) => setViewW(e.nativeEvent.layout.width)}>
        <ScrollView
          ref={ref}
          horizontal
          snapToInterval={STEP}
          decelerationRate="fast"
          onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => setX(e.nativeEvent.contentOffset.x)}
          onContentSizeChange={(w) => setContentW(w)}
          scrollEventThrottle={32}
          contentContainerStyle={{ gap: COL_GAP, paddingBottom: 12 }}
          style={[{ flex: 1 }, Platform.OS === 'web' && ({ scrollSnapType: 'x mandatory' } as object)]}>
          {BOARD_COLUMNS.map((s) => (
            <ScrollView
              key={s}
              style={[{ width: COL_WIDTH }, Platform.OS === 'web' && ({ scrollSnapAlign: 'start' } as object)]}
              contentContainerStyle={{ paddingBottom: 24 }}>
              <Column status={s} items={itemsFor(s)} move={move} />
            </ScrollView>
          ))}
        </ScrollView>
        {canLeft && <EdgeShadow side="left" />}
        {canRight && <EdgeShadow side="right" />}
      </View>
    </View>
  );
}

function EdgeShadow({ side }: { side: 'left' | 'right' }) {
  const web =
    Platform.OS === 'web'
      ? ({
          backgroundImage: `linear-gradient(to ${side === 'left' ? 'right' : 'left'}, rgba(45,34,53,0.16), rgba(246,243,239,0))`,
        } as object)
      : { backgroundColor: 'rgba(45,34,53,0.06)' };
  return <View pointerEvents="none" style={[styles.edge, side === 'left' ? { left: 0 } : { right: 0 }, web]} />;
}

function ScrollArrow({ dir, disabled, onPress }: { dir: -1 | 1; disabled: boolean; onPress: () => void }) {
  const label = dir < 0 ? 'Ver etapas anteriores' : 'Ver más etapas';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...webTitle(label)}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.scrollArrow, disabled && { opacity: 0.35 }, pressed && { opacity: 0.7 }]}>
      <Icon name={dir < 0 ? 'chevron-back' : 'chevron-forward'} size={20} color={Colors.primary} />
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Mobile: one column per screen, swipe between them                   */
/* ------------------------------------------------------------------ */

function MobileBoard({ itemsFor, move }: BoardProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const chipsRef = useRef<ScrollViewInstance>(null);
  const [pageW, setPageW] = useState(0);
  const [page, setPage] = useState(1); // start on "Postulada"

  const goTo = (i: number, animated = true) => {
    setPage(i);
    ref.current?.scrollTo({ x: i * pageW, animated });
  };

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!pageW) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / pageW);
    if (i !== page) setPage(i);
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <View style={{ padding: Space.lg, paddingBottom: Space.sm, gap: Space.md }}>
        <PageHeader title="Tablero" subtitle="Deslizá para cambiar de etapa." />
        <ScrollView ref={chipsRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {BOARD_COLUMNS.map((s, i) => (
            <Chip
              key={s}
              label={`${STATUS[s].label} · ${itemsFor(s).length}`}
              selected={page === i}
              color={STATUS[s].color}
              bg={STATUS[s].bg}
              onPress={() => goTo(i)}
            />
          ))}
        </ScrollView>
      </View>
      <View
        style={{ flex: 1 }}
        onLayout={(e: LayoutChangeEvent) => {
          const w = e.nativeEvent.layout.width;
          if (w !== pageW) {
            setPageW(w);
            requestAnimationFrame(() => ref.current?.scrollTo({ x: page * w, animated: false }));
          }
        }}>
        {pageW > 0 && (
          <ScrollView
            ref={ref}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onEnd}
            onScroll={Platform.OS === 'web' ? onEnd : undefined}
            scrollEventThrottle={64}
            style={[{ flex: 1 }, Platform.OS === 'web' && ({ scrollSnapType: 'x mandatory' } as object)]}>
            {BOARD_COLUMNS.map((s) => (
              <ScrollView
                key={s}
                style={[{ width: pageW }, Platform.OS === 'web' && ({ scrollSnapAlign: 'start' } as object)]}
                contentContainerStyle={{ paddingHorizontal: Space.lg, paddingBottom: 120 }}>
                <Column status={s} items={itemsFor(s)} move={move} />
              </ScrollView>
            ))}
          </ScrollView>
        )}
      </View>
      <View style={styles.dots}>
        {BOARD_COLUMNS.map((s, i) => (
          <View key={s} style={[styles.dot, { backgroundColor: i === page ? Colors.primary : Colors.border }]} />
        ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Column + card                                                       */
/* ------------------------------------------------------------------ */

function Column({ status: s, items, move }: { status: Status; items: Application[]; move: BoardProps['move'] }) {
  return (
    <View style={styles.column}>
      <Row style={styles.colHeader}>
        <View style={[styles.colDot, { backgroundColor: STATUS[s].color }]} />
        <Text style={styles.colTitle}>{STATUS[s].label}</Text>
        <Text style={styles.colCount}>{items.length}</Text>
      </Row>
      <View style={{ gap: 8 }}>
        {items.length === 0 && <Muted style={{ fontSize: 12, textAlign: 'center', paddingVertical: 12 }}>Vacío</Muted>}
        {items.map((a) => {
          const idx = BOARD_COLUMNS.indexOf(a.status);
          return (
            <Pressable
              key={a.id}
              onPress={() => router.push({ pathname: '/postulacion/[id]', params: { id: a.id } })}
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.item, hovered && { borderColor: Colors.lilacBorder }]}>
              <Row style={{ gap: 8, alignItems: 'flex-start' }}>
                <CompanyAvatar name={a.company} size={28} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemRole} numberOfLines={2}>
                    {a.role}
                  </Text>
                  <Text style={styles.itemCompany} numberOfLines={1}>
                    {a.company}
                  </Text>
                </View>
              </Row>
              {!STATUS[a.status].closed && a.status !== 'rechazada' ? <FollowUpTag date={a.nextFollowUp} /> : null}
              <Row style={{ justifyContent: 'space-between' }}>
                <MoveBtn dir={-1} disabled={idx <= 0} onPress={() => move(a, -1)} />
                {a.status !== s ? <Muted style={{ fontSize: 11 }}>{STATUS[a.status].label}</Muted> : null}
                <MoveBtn dir={1} disabled={idx < 0 || idx >= BOARD_COLUMNS.length - 1} onPress={() => move(a, 1)} />
              </Row>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function MoveBtn({ dir, onPress, disabled }: { dir: -1 | 1; onPress: () => void; disabled?: boolean }) {
  const label = dir < 0 ? 'Mover a la etapa anterior' : 'Mover a la siguiente etapa';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...webTitle(label)}
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [styles.move, disabled && { opacity: 0.25 }, pressed && { opacity: 0.6 }]}>
      <Icon name={dir < 0 ? 'chevron-back' : 'chevron-forward'} size={16} color={Colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  column: { backgroundColor: Colors.surfaceAlt, borderRadius: Radius.lg, padding: 10, gap: 10 },
  colHeader: { paddingHorizontal: 4, gap: 8 },
  colDot: { width: 8, height: 8, borderRadius: 4 },
  colTitle: { flex: 1, fontFamily: Fonts.bodyBold, fontSize: 13, color: Colors.text },
  colCount: { fontFamily: Fonts.bodySemi, fontSize: 12, color: Colors.textMuted },
  item: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 10, gap: 8, borderWidth: 1, borderColor: Colors.border, ...shadow },
  itemRole: { fontFamily: Fonts.bodySemi, fontSize: 13, color: Colors.text },
  itemCompany: { fontFamily: Fonts.body, fontSize: 12, color: Colors.textMuted },
  move: { padding: 6, borderRadius: Radius.sm, backgroundColor: Colors.surfaceAlt },
  scrollArrow: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  edge: { position: 'absolute', top: 0, bottom: 0, width: 36 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: 8, backgroundColor: Colors.bg },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
