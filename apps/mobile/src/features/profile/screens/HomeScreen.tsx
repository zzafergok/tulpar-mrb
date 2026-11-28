import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Header } from '@/components/layout/Header';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { useEntitlement } from '@/core/purchases/use-entitlement';

const HIGHLIGHTS = [
  {
    id: '1',
    title: 'Fastify 5 + Prisma Multi-DB',
    description: 'PostgreSQL default with portable MySQL, SQLite, MSSQL & MongoDB schemas.',
  },
  {
    id: '2',
    title: '@tulpar/contracts + API Client',
    description: 'Single-source Zod contracts shared across Fastify routes and mobile client.',
  },
  {
    id: '3',
    title: 'WebSocket + Redis Pub/Sub',
    description: 'Realtime updates invalidating and patching TanStack Query caches.',
  },
];

export function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const entitlement = useEntitlement();

  return (
    <Screen scroll={false}>
      <Header title={t('home.welcome')} subtitle={t('home.subtitle')} />

      <Card>
        <Text variant="caption" muted>
          {entitlement.data.isActive ? t('home.proBadge') : t('home.freeBadge')}
        </Text>
        <Button label={t('home.openPaywall')} onPress={() => router.push('/paywall')} />
      </Card>

      <View style={styles.listContainer}>
        <FlashList
          data={HIGHLIGHTS}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Card style={styles.itemCard}>
              <Text variant="heading">{item.title}</Text>
              <Text variant="body" muted>
                {item.description}
              </Text>
            </Card>
          )}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  listContainer: { flex: 1 },
  itemCard: { marginBottom: theme.spacing.md },
}));
