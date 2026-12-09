import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { arxivAbsUrl, arxivPdfUrl } from '@/components/paper-extras';
import { Icon } from '@/components/ui/icon';
import { Button, EmptyState } from '@/components/ui/primitives';
import { AppText } from '@/components/ui/text';
import { openWeb, shareText } from '@/data/links';
import { useData } from '@/data/store';
import { useTheme } from '@/hooks/use-theme';

/** In-app PDF reader for an arXiv preprint (iOS renders PDFs natively in the web view). */
export default function PdfScreen() {
  const { id, paper } = useLocalSearchParams<{ id: string; paper?: string }>();
  const theme = useTheme();
  const { idx } = useData();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const title = paper ? idx.paperById.get(paper)?.title : undefined;
  const url = arxivPdfUrl(id);

  const header = (
    <Stack.Screen
      options={{
        title: `arXiv:${id}`,
        headerTransparent: false,
        headerStyle: { backgroundColor: theme.background },
        headerRight: () => (
          <View style={styles.headerButtons}>
            <Pressable
              hitSlop={10}
              accessibilityLabel="Share paper"
              onPress={() => shareText(title ? `${title} (preprint)` : `arXiv:${id}`, arxivAbsUrl(id))}>
              <Icon name="share" size={20} color={theme.tint} />
            </Pressable>
            <Pressable hitSlop={10} accessibilityLabel="Open in browser" onPress={() => openWeb(url)}>
              <Icon name="external" size={20} color={theme.tint} />
            </Pressable>
          </View>
        ),
      }}
    />
  );

  // Only iOS web views can display PDFs; elsewhere hand off to the browser's PDF viewer.
  if (Platform.OS !== 'ios') {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        {header}
        <EmptyState icon="doc" title="Open the PDF" body={title ?? `arXiv:${id}`}>
          <Button label="Open PDF" icon="doc" variant="filled" onPress={() => openWeb(url)} />
        </EmptyState>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {header}
      {failed ? (
        <EmptyState icon="warning" title="Couldn’t load the PDF" body="Check your connection, or open it in the browser.">
          <Button label="Open in browser" icon="external" variant="filled" onPress={() => openWeb(url)} />
        </EmptyState>
      ) : (
        <WebView
          source={{ uri: url }}
          style={{ flex: 1, backgroundColor: theme.background }}
          onLoadEnd={() => setLoading(false)}
          onError={() => setFailed(true)}
          onHttpError={() => setFailed(true)}
          allowsInlineMediaPlayback={false}
          decelerationRate="normal"
        />
      )}
      {loading && !failed && (
        <View style={[StyleSheet.absoluteFill, styles.loading, { backgroundColor: theme.background }]} pointerEvents="none">
          <ActivityIndicator color={theme.tint} />
          <AppText variant="callout" color="textSecondary">
            Loading the preprint from arXiv…
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerButtons: { flexDirection: 'row', gap: 18, paddingHorizontal: 4 },
  loading: { alignItems: 'center', justifyContent: 'center', gap: 10 },
});
