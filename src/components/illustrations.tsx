import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { Palette } from '@/constants/theme';

export type ArtName = 'hibiscus' | 'turtle' | 'island';

/** Hibiscus bloom: five gradient petals around a golden stamen. */
function Hibiscus({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <RadialGradient id="petal" cx="50%" cy="85%" r="90%">
          <Stop offset="0" stopColor="#B8204F" />
          <Stop offset="0.35" stopColor={Palette.hibiscus} />
          <Stop offset="1" stopColor="#FF8A8A" />
        </RadialGradient>
      </Defs>
      <Path d="M18 92 C 30 70, 48 74, 58 66 C 46 86, 34 92, 18 92 Z" fill={Palette.palm} opacity={0.9} />
      <Path d="M100 30 C 92 48, 76 50, 66 56 C 74 38, 86 32, 100 30 Z" fill={Palette.palm} opacity={0.75} />
      <G>
        {[0, 72, 144, 216, 288].map((a) => (
          <Ellipse key={a} cx="60" cy="38" rx="17" ry="23" fill="url(#petal)" transform={`rotate(${a} 60 60)`} />
        ))}
      </G>
      <Circle cx="60" cy="60" r="7" fill="#8E1238" opacity={0.6} />
      <Path d="M60 60 C 66 50, 72 42, 80 34" stroke={Palette.sunGold} strokeWidth={3} strokeLinecap="round" fill="none" />
      {[
        [80, 34],
        [84, 30],
        [77, 29],
        [83, 37],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={2.4} fill={Palette.mango} />
      ))}
    </Svg>
  );
}

/** Green sea turtle (honu) gliding. */
function Turtle({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <LinearGradient id="shell" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#4FB585" />
          <Stop offset="1" stopColor={Palette.palm} />
        </LinearGradient>
      </Defs>
      <Path d="M20 96 C 40 88, 58 100, 80 92 S 106 90, 112 94" stroke={Palette.turquoise} strokeWidth={3} fill="none" opacity={0.6} strokeLinecap="round" />
      <Ellipse cx="34" cy="44" rx="16" ry="7" fill="#6BC59A" transform="rotate(-35 34 44)" />
      <Ellipse cx="86" cy="44" rx="16" ry="7" fill="#6BC59A" transform="rotate(35 86 44)" />
      <Ellipse cx="42" cy="82" rx="11" ry="5" fill="#6BC59A" transform="rotate(30 42 82)" />
      <Ellipse cx="78" cy="82" rx="11" ry="5" fill="#6BC59A" transform="rotate(-30 78 82)" />
      <Circle cx="60" cy="27" r="9" fill="#6BC59A" />
      <Circle cx="56" cy="25" r="1.6" fill={Palette.deepOcean} />
      <Circle cx="64" cy="25" r="1.6" fill={Palette.deepOcean} />
      <Ellipse cx="60" cy="62" rx="27" ry="31" fill="url(#shell)" />
      <Path
        d="M60 40 L72 50 L68 66 L52 66 L48 50 Z M60 40 L60 33 M72 50 L84 46 M68 66 L78 78 M52 66 L42 78 M48 50 L36 46 M60 82 L60 92 M52 66 L60 82 L68 66"
        stroke="#C8EBD6"
        strokeWidth={2}
        fill="none"
        strokeLinejoin="round"
        opacity={0.7}
      />
    </Svg>
  );
}

/** Tiny island with a palm tree under the sun. */
function Island({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Circle cx="86" cy="34" r="16" fill={Palette.mango} />
      <Path d="M8 92 C 30 84, 46 98, 64 90 S 100 84, 112 90 L112 104 L8 104 Z" fill={Palette.turquoise} opacity={0.5} />
      <Path d="M26 92 C 40 72, 80 72, 94 92 Z" fill="#F2D59B" />
      <Path d="M58 82 C 56 66, 52 52, 44 40" stroke="#8C6239" strokeWidth={5} fill="none" strokeLinecap="round" />
      {[
        'M44 40 C 34 34, 22 36, 16 44 C 26 40, 36 40, 44 40 Z',
        'M44 40 C 40 28, 30 22, 20 22 C 30 28, 38 34, 44 40 Z',
        'M44 40 C 50 28, 62 24, 72 28 C 62 30, 52 34, 44 40 Z',
        'M44 40 C 56 36, 68 40, 74 50 C 64 44, 54 42, 44 40 Z',
      ].map((d) => (
        <Path key={d} d={d} fill={Palette.palm} />
      ))}
      <Path d="M8 104 C 30 96, 50 110, 70 102 S 104 98, 112 104" stroke={Palette.lagoon} strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function Illustration({ name, size = 120 }: { name: ArtName; size?: number }) {
  if (name === 'hibiscus') return <Hibiscus size={size} />;
  if (name === 'turtle') return <Turtle size={size} />;
  return <Island size={size} />;
}
