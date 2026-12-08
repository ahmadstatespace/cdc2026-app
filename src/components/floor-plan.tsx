import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { AppText } from '@/components/ui/text';
import { Palette } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import type { Plan, PlanId, PlanShape, PoiKind } from '@/data/venue-maps';

const FONT = 'System';

function usePlanColors() {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  return {
    theme,
    dark,
    floor: dark ? '#0E2B33' : '#F3ECE1',
    floorStroke: dark ? 'rgba(207,243,238,0.20)' : 'rgba(11,60,73,0.20)',
    room: dark ? '#123F48' : '#FFFFFF',
    roomStroke: dark ? 'rgba(60,201,193,0.55)' : 'rgba(18,161,156,0.55)',
    idle: dark ? 'rgba(255,255,255,0.03)' : 'rgba(11,60,73,0.03)',
    idleStroke: dark ? 'rgba(207,243,238,0.18)' : 'rgba(11,60,73,0.18)',
    lounge: dark ? 'rgba(255,178,56,0.13)' : 'rgba(255,178,56,0.20)',
    lobby: dark ? 'rgba(255,255,255,0.05)' : 'rgba(11,60,73,0.05)',
    outdoor: dark ? 'rgba(46,139,94,0.25)' : 'rgba(46,139,94,0.18)',
    booth: dark ? 'rgba(255,178,56,0.22)' : '#FFF1D6',
    boothStroke: dark ? 'rgba(255,178,56,0.55)' : 'rgba(217,138,11,0.55)',
    reg: dark ? 'rgba(226,70,109,0.28)' : '#FCE0E7',
    regStroke: dark ? 'rgba(255,111,142,0.6)' : 'rgba(226,70,109,0.6)',
    selected: Palette.coral,
    selectedStroke: '#D9452F',
    // Resort map
    land: dark ? '#0C252B' : '#EFE7D7',
    ocean: dark ? '#0A4558' : '#93D5EA',
    lagoon: dark ? '#0D555B' : '#A4E4DB',
    beach: dark ? '#3D3829' : '#F7E4BC',
    lawn: dark ? '#1C4A33' : '#C3E5B4',
    pool: dark ? '#1C7E92' : '#62C9E2',
    road: dark ? 'rgba(255,255,255,0.10)' : '#FFFFFF',
    building: dark ? '#173840' : '#DED2BB',
    buildingCdc: dark ? '#14565A' : '#BFE7E2',
  };
}

type Colors = ReturnType<typeof usePlanColors>;

/** Pick a font size so every line fits inside w × h. */
function fit(lines: string[], w: number, h: number, max = 13, min = 6.5) {
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const size = Math.min(max, (w - 6) / (longest * 0.58), (h - 4) / (lines.length * 1.18));
  return Math.max(min, size);
}

function Label({
  lines,
  cx,
  cy,
  size,
  color,
  weight = '600',
  vertical,
  boldFirst,
}: {
  lines: string[];
  cx: number;
  cy: number;
  size: number;
  color: string;
  weight?: '400' | '500' | '600' | '700';
  vertical?: boolean;
  boldFirst?: boolean;
}) {
  const lh = size * 1.15;
  const top = cy - ((lines.length - 1) * lh) / 2 + size * 0.36;
  return (
    <G transform={vertical ? `rotate(-90 ${cx} ${cy})` : undefined}>
      {lines.map((l, i) => (
        <SvgText
          key={i}
          x={cx}
          y={top + i * lh}
          fontSize={size}
          fontFamily={FONT}
          fontWeight={boldFirst && i === 0 ? '700' : weight}
          fill={color}
          textAnchor="middle">
          {l}
        </SvgText>
      ))}
    </G>
  );
}

function PoiGlyph({ kind, x, y, r = 7 }: { kind: PoiKind; x: number; y: number; r?: number }) {
  const k = r / 7;
  const bg = {
    elevator: Palette.reef,
    escalator: Palette.reef,
    restroom: '#6B7F86',
    coffee: '#B07A3B',
    registration: Palette.hibiscus,
  }[kind];
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={bg} stroke="#fff" strokeWidth={1.2 * k} />
      {kind === 'elevator' && (
        <Path
          d={`M${x - 3 * k} ${y - 0.9 * k} L${x} ${y - 4.2 * k} L${x + 3 * k} ${y - 0.9 * k} Z M${x - 3 * k} ${y + 0.9 * k} L${x} ${y + 4.2 * k} L${x + 3 * k} ${y + 0.9 * k} Z`}
          fill="#fff"
        />
      )}
      {kind === 'escalator' && (
        <Path
          d={`M${x - 4.2 * k} ${y + 3 * k} L${x - 1.6 * k} ${y + 3 * k} L${x + 1.6 * k} ${y - 3 * k} L${x + 4.2 * k} ${y - 3 * k}`}
          stroke="#fff"
          strokeWidth={1.7 * k}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
      {kind === 'restroom' && (
        <SvgText x={x} y={y + 2.2 * k} fontSize={6.2 * k} fontWeight="700" fontFamily={FONT} fill="#fff" textAnchor="middle">
          WC
        </SvgText>
      )}
      {kind === 'coffee' && (
        <G>
          <Rect x={x - 3.6 * k} y={y - 2 * k} width={5.4 * k} height={4.6 * k} rx={1.2 * k} fill="#fff" />
          <Path
            d={`M${x + 1.8 * k} ${y - 1.1 * k} a ${1.7 * k} ${1.7 * k} 0 0 1 0 ${3.2 * k}`}
            stroke="#fff"
            strokeWidth={1.2 * k}
            fill="none"
          />
        </G>
      )}
      {kind === 'registration' && (
        <G>
          <Rect x={x - 3.6 * k} y={y - 2.6 * k} width={7.2 * k} height={5.2 * k} rx={1.2 * k} fill="#fff" />
          <Circle cx={x - 1.4 * k} cy={y} r={1.1 * k} fill={Palette.hibiscus} />
          <Path d={`M${x + 0.6 * k} ${y - 0.8 * k} H${x + 2.4 * k} M${x + 0.6 * k} ${y + 0.9 * k} H${x + 2.4 * k}`} stroke={Palette.hibiscus} strokeWidth={0.9 * k} />
        </G>
      )}
    </G>
  );
}

function Palm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G opacity={0.9}>
      <Path d={`M${x} ${y} C ${x + 1 * s} ${y - 8 * s}, ${x + 3 * s} ${y - 14 * s}, ${x + 2 * s} ${y - 20 * s}`} stroke="#8A6A3E" strokeWidth={1.8 * s} fill="none" />
      {[-60, -20, 20, 60, 100, 140].map((a) => (
        <Path
          key={a}
          d={`M${x + 2 * s} ${y - 20 * s} q ${5 * s} ${-3 * s} ${10 * s} ${1 * s}`}
          stroke={Palette.palm}
          strokeWidth={2.2 * s}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(${a} ${x + 2 * s} ${y - 20 * s})`}
        />
      ))}
    </G>
  );
}

function Waves({ c }: { c: Colors }) {
  const stroke = c.dark ? 'rgba(207,243,238,0.25)' : 'rgba(255,255,255,0.8)';
  return (
    <G>
      {[
        [250, 556],
        [312, 534],
        [322, 584],
        [262, 590],
      ].map(([x, y]) => (
        <Path key={`${x}-${y}`} d={`M${x} ${y} q 5 -4 10 0 t 10 0`} stroke={stroke} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      ))}
    </G>
  );
}

export type FloorPlanProps = {
  plan: Plan;
  /** Rooms to light up (the room you're looking for). */
  highlight?: readonly string[];
  /** Rooms CDC uses; others are drawn faintly. Omit to draw every room normally. */
  usedIds?: ReadonlySet<string>;
  /** Rooms with a session on right now. */
  liveIds?: ReadonlySet<string>;
  onPressShape?: (id: string) => void;
  onPressLink?: (plan: PlanId) => void;
  /** Show only a horizontal band of the plan (plan units). */
  crop?: { y: number; h: number };
  style?: StyleProp<ViewStyle>;
};

/** A band of `plan` about `ratio` × its width tall, centered on the given rooms. */
export function focusCrop(plan: Plan, ids: readonly string[], ratio = 0.72): { y: number; h: number } | undefined {
  const h = plan.width * ratio;
  if (h >= plan.height) return undefined;
  const boxes = plan.shapes.flatMap((s) => ('id' in s && 'w' in s && ids.includes(s.id) ? [s] : []));
  if (!boxes.length) return undefined;
  const top = Math.min(...boxes.map((b) => b.y));
  const bottom = Math.max(...boxes.map((b) => b.y + b.h));
  const y = Math.max(0, Math.min(plan.height - h, (top + bottom) / 2 - h / 2));
  return { y, h };
}

export function FloorPlan({ plan, highlight = [], usedIds, liveIds, onPressShape, onPressLink, crop, style }: FloorPlanProps) {
  const c = usePlanColors();
  const hl = new Set(highlight);
  const press = (id: string) => (onPressShape ? () => onPressShape(id) : undefined);

  const renderShape = (s: PlanShape, i: number) => {
    switch (s.t) {
      case 'scenery': {
        if (s.kind === 'road')
          return <Path key={i} d={s.d} stroke={c.road} strokeWidth={9} strokeLinecap="round" fill="none" />;
        const fill = { ocean: c.ocean, lagoon: c.lagoon, beach: c.beach, lawn: c.lawn, pool: c.pool, garden: c.lawn }[s.kind];
        return <Path key={i} d={s.d} fill={fill} />;
      }
      case 'space': {
        const fill = s.tone === 'lounge' ? c.lounge : s.tone === 'outdoor' ? c.outdoor : c.lobby;
        const on = hl.has(s.id);
        const lines = s.label;
        const size = s.vertical ? fit(lines, s.h, s.w, 11) : fit(lines, s.w, s.h, 11);
        return (
          <G key={i} onPress={press(s.id)}>
            <Rect
              x={s.x}
              y={s.y}
              width={s.w}
              height={s.h}
              rx={6}
              fill={on ? c.selected : fill}
              stroke={on ? c.selectedStroke : 'none'}
              strokeWidth={on ? 1.5 : 0}
            />
            <Label
              lines={lines}
              cx={s.x + s.w / 2}
              cy={s.y + s.h / 2}
              size={size}
              color={on ? '#fff' : c.theme.textSecondary}
              weight="500"
              vertical={s.vertical}
            />
          </G>
        );
      }
      case 'room': {
        const on = hl.has(s.id);
        const used = !usedIds || usedIds.has(s.id);
        const size = fit(s.label, s.w, s.h, s.label.length === 1 && s.label[0].length <= 2 ? 15 : 12.5);
        return (
          <G key={i} onPress={press(s.id)}>
            <Rect
              x={s.x + 1}
              y={s.y + 1}
              width={s.w - 2}
              height={s.h - 2}
              rx={5}
              fill={on ? c.selected : used ? c.room : c.idle}
              stroke={on ? c.selectedStroke : used ? c.roomStroke : c.idleStroke}
              strokeWidth={on ? 1.6 : 1}
              strokeDasharray={!on && !used ? '3 3' : undefined}
            />
            <Label
              lines={s.label}
              cx={s.x + s.w / 2}
              cy={s.y + s.h / 2}
              size={size}
              color={on ? '#fff' : used ? c.theme.text : c.theme.textTertiary}
              weight={used || on ? '600' : '500'}
            />
            {liveIds?.has(s.id) && <Circle cx={s.x + s.w - 6} cy={s.y + 6} r={3.2} fill={on ? '#fff' : c.theme.live} />}
          </G>
        );
      }
      case 'booth': {
        const reg = s.tone === 'registration';
        return (
          <G key={i}>
            <Rect x={s.x} y={s.y} width={s.w} height={s.h} rx={5} fill={reg ? c.reg : c.booth} stroke={reg ? c.regStroke : c.boothStroke} strokeWidth={1} />
            <Label
              lines={s.label}
              cx={s.x + s.w / 2}
              cy={s.y + s.h / 2}
              size={fit(s.label, s.w, s.h, 10.5)}
              color={c.theme.text}
              weight="500"
              boldFirst={s.label.length > 1}
            />
          </G>
        );
      }
      case 'building': {
        const on = hl.has(s.id);
        const cdc = !!s.pin;
        const lines = s.label;
        const size = s.vertical ? fit(lines, s.h, s.w, 10) : fit(lines, s.w, s.h, cdc ? 11.5 : 9.5);
        return (
          <G key={i} onPress={s.to || cdc ? press(s.id) : undefined}>
            <Rect
              x={s.x}
              y={s.y}
              width={s.w}
              height={s.h}
              rx={8}
              fill={on ? c.selected : s.id === 'lawn' ? 'transparent' : cdc ? c.buildingCdc : c.building}
              stroke={on ? c.selectedStroke : cdc ? Palette.lagoon : 'none'}
              strokeWidth={on ? 1.8 : cdc ? 1.3 : 0}
              strokeDasharray={s.id === 'lawn' && !on ? '4 3' : undefined}
            />
            <Label
              lines={lines}
              cx={s.x + s.w / 2}
              cy={s.y + s.h / 2 + (s.pin ? 4 : 0)}
              size={size}
              color={on ? '#fff' : cdc ? c.theme.text : c.theme.textSecondary}
              weight={cdc ? '600' : '500'}
              vertical={s.vertical}
            />
            {s.pin && (
              <G>
                <Circle cx={s.x + 11} cy={s.y + 11} r={8.5} fill={on ? '#fff' : Palette.coral} />
                <SvgText
                  x={s.x + 11}
                  y={s.y + 14.2}
                  fontSize={10}
                  fontWeight="700"
                  fontFamily={FONT}
                  fill={on ? Palette.coral : '#fff'}
                  textAnchor="middle">
                  {String(s.pin)}
                </SvgText>
              </G>
            )}
          </G>
        );
      }
      case 'poi':
        return <PoiGlyph key={i} kind={s.kind} x={s.x} y={s.y} />;
      case 'caption':
        return (
          <Label
            key={i}
            lines={s.text}
            cx={s.x}
            cy={s.y}
            size={s.size ?? 11}
            color={s.muted ? c.theme.textTertiary : c.theme.textSecondary}
            weight={s.muted ? '500' : '700'}
            vertical={s.vertical}
          />
        );
      case 'link':
        return (
          <G key={i} onPress={s.to && onPressLink ? () => onPressLink(s.to!) : undefined}>
            <SvgText x={s.x} y={s.y + 3.5} fontSize={9.5} fontWeight="600" fontFamily={FONT} fill={c.theme.tint} textAnchor="middle">
              {`↑ ${s.text}`}
            </SvgText>
          </G>
        );
    }
  };

  const isResort = plan.id === 'resort';
  return (
    <View style={[{ width: '100%', aspectRatio: plan.width / (crop?.h ?? plan.height) }, style]}>
      <Svg width="100%" height="100%" viewBox={`0 ${crop?.y ?? 0} ${plan.width} ${crop?.h ?? plan.height}`}>
        {isResort && <Rect x={0} y={0} width={plan.width} height={plan.height} fill={c.land} />}
        {plan.outline && <Path d={plan.outline} fill={c.floor} stroke={c.floorStroke} strokeWidth={1.2} strokeLinejoin="round" />}
        {plan.shapes.filter((s) => s.t === 'scenery').map(renderShape)}
        {isResort && (
          <G>
            <Waves c={c} />
            <Palm x={214} y={548} s={0.9} />
            <Palm x={346} y={470} s={0.8} />
            <Palm x={30} y={462} s={0.75} />
            <Palm x={136} y={360} s={0.7} />
          </G>
        )}
        {plan.shapes.filter((s) => s.t !== 'scenery').map(renderShape)}
      </Svg>
    </View>
  );
}

const POI_LABEL: Record<PoiKind, string> = {
  elevator: 'Elevators',
  escalator: 'Escalator',
  restroom: 'Restrooms',
  coffee: 'Coffee',
  registration: 'Registration',
};

/** Key for the small markers that appear on a plan. */
export function PoiLegend({ plan }: { plan: Plan }) {
  const kinds = [...new Set(plan.shapes.flatMap((s) => (s.t === 'poi' ? [s.kind] : [])))];
  if (!kinds.length) return null;
  return (
    <View style={styles.legend}>
      {kinds.map((k) => (
        <View key={k} style={styles.legendItem}>
          <Svg width={16} height={16} viewBox="0 0 16 16">
            <PoiGlyph kind={k} x={8} y={8} r={7} />
          </Svg>
          <AppText variant="caption" color="textSecondary">
            {POI_LABEL[k]}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
