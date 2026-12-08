import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Display, Palette, Radius, Spacing } from '@/constants/theme';
import { openWeb, shareText } from '@/data/links';
import { usePrefs } from '@/data/prefs';
import { useData } from '@/data/store';
import { agoLabel } from '@/data/time';
import { useRealNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

import { Icon } from './ui/icon';
import { Button, Card } from './ui/primitives';
import { AppText } from './ui/text';

export const arxivPdfUrl = (id: string) => `https://arxiv.org/pdf/${id}`;
export const arxivAbsUrl = (id: string) => `https://arxiv.org/abs/${id}`;

/** "Read the paper" card shown under the abstract when an arXiv preprint exists. */
export function ArxivCard({ paperId }: { paperId: string }) {
  const router = useRouter();
  const { arxiv } = useData();
  const match = arxiv[paperId];
  if (!match) return null;
  return (
    <View style={styles.arxiv}>
      <LinearGradient
        colors={['#B31B1B', '#7A1010']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.arxivTop}>
        <View style={styles.pdfIcon}>
          <Icon name="doc" size={22} color="#B31B1B" />
          <AppText variant="overline" tint="#B31B1B" style={{ fontSize: 8.5, lineHeight: 10, marginTop: -2 }}>
            PDF
          </AppText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="overline" tint="rgba(255,255,255,0.8)">
            Read the paper
          </AppText>
          <AppText variant="subheading" tint="#fff">
            arXiv:{match.id}
          </AppText>
          <AppText variant="caption" tint="rgba(255,255,255,0.8)">
            Preprint version — may differ from the CDC proceedings.
          </AppText>
        </View>
      </View>
      <View style={styles.arxivActions}>
        <Button
          label="Open PDF"
          icon="doc"
          variant="filled"
          color="#FFFFFF"
          labelColor="#9E1616"
          style={{ flexGrow: 1 }}
          onPress={() => router.push({ pathname: '/pdf/[id]', params: { id: match.id, paper: paperId } })}
        />
        <Button
          label="arXiv page"
          icon="external"
          color="#FFFFFF"
          style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}
          onPress={() => openWeb(arxivAbsUrl(match.id))}
        />
      </View>
    </View>
  );
}

/** Personal notes for a paper; saved on device as you type. */
export function PaperNotes({ paperId }: { paperId: string }) {
  const theme = useTheme();
  const prefs = usePrefs();
  const realNow = useRealNow(30_000);
  const saved = prefs.notes[paperId];
  const [text, setText] = useState(saved?.text ?? '');
  const [focused, setFocused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(text);
  const { setNote } = prefs;

  // Flush a pending save when leaving the screen.
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        setNote(paperId, latest.current);
      }
    },
    [paperId, setNote],
  );

  const onChange = (value: string) => {
    setText(value);
    latest.current = value;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => prefs.setNote(paperId, value), 300);
  };

  return (
    <Card style={[styles.notes, focused && { borderColor: `${Palette.mango}AA` }]}>
      <View style={styles.notesHeader}>
        <View style={[styles.noteIcon, { backgroundColor: `${Palette.mango}24` }]}>
          <Icon name="pencil" size={15} color="#C27C0E" />
        </View>
        <AppText variant="overline" tint="#C27C0E" style={{ flex: 1 }}>
          My notes
        </AppText>
        {saved && (
          <AppText variant="caption" color="textTertiary">
            Saved {agoLabel(new Date(saved.updatedAt).toISOString(), realNow)}
          </AppText>
        )}
      </View>
      <TextInput
        value={text}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          if (timer.current) clearTimeout(timer.current);
          timer.current = null;
          prefs.setNote(paperId, text);
        }}
        multiline
        placeholder="Questions for the speaker, ideas, people to follow up with…"
        placeholderTextColor={theme.textTertiary}
        style={[styles.notesInput, { color: theme.text }]}
        textAlignVertical="top"
        scrollEnabled={false}
      />
      <AppText variant="caption" color="textTertiary">
        Private to this phone. Find all your notes in My CDC.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  arxiv: { borderRadius: Radius.xl, overflow: 'hidden', padding: Spacing.three, gap: 14, boxShadow: '0 10px 24px rgba(122,16,16,0.25)' },
  arxivTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pdfIcon: {
    width: 46,
    height: 56,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopRightRadius: 16,
  },
  arxivActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  notes: { gap: 10 },
  notesHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  noteIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  notesSectionHead: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two, marginTop: Spacing.two },
  notesInput: { minHeight: 84, fontSize: 16, lineHeight: 23, fontFamily: Display.body, padding: 0 },
});

/** All papers with notes, newest first, with a one-tap export of everything. */
export function NotesSection() {
  const router = useRouter();
  const prefs = usePrefs();
  const { idx } = useData();
  const realNow = useRealNow(60_000);
  const entries = Object.entries(prefs.notes)
    .map(([id, n]) => ({ paper: idx.paperById.get(id), ...n }))
    .filter((e) => e.paper)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  if (entries.length === 0) return null;

  const exportAll = () => {
    const body = entries
      .map(({ paper, text }) => {
        const s = idx.sessionById.get(paper!.s);
        const day = s ? idx.dayById.get(s.day) : undefined;
        return `${paper!.code} — ${paper!.title}\n${day?.name ?? ''} ${paper!.start ?? ''} · ${s?.room ?? ''}\n${text.trim()}`;
      })
      .join('\n\n———\n\n');
    shareText(`My CDC 2026 notes\n\n${body}`);
  };

  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.notesSectionHead}>
        <View style={{ flex: 1 }}>
          <AppText variant="overline" tint="#C27C0E">
            {entries.length} paper{entries.length === 1 ? '' : 's'}
          </AppText>
          <AppText variant="heading">My notes</AppText>
        </View>
        <Button label="Share all" icon="share" color="#C27C0E" onPress={exportAll} />
      </View>
      {entries.map(({ paper, text, updatedAt }) => (
        <Card
          key={paper!.id}
          onPress={() => router.push({ pathname: '/paper/[id]', params: { id: paper!.id } })}
          style={{ gap: 6, borderLeftWidth: 3, borderLeftColor: Palette.mango }}>
          <AppText variant="caption" color="textTertiary">
            {paper!.code} · edited {agoLabel(new Date(updatedAt).toISOString(), realNow)}
          </AppText>
          <AppText variant="callout" style={{ fontWeight: '600' }} numberOfLines={2}>
            {paper!.title}
          </AppText>
          <AppText variant="callout" color="textSecondary" numberOfLines={3} style={{ fontFamily: Display.body }}>
            {text.trim()}
          </AppText>
        </Card>
      ))}
    </View>
  );
}
