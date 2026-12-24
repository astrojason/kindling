import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { DiscoverArticle } from "@random-knowledge/shared/discover";
import { useExploreTime } from "../../hooks/useExploreTime";
import { requestJson } from "../../lib/api";
import { radius, useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { LoadingView } from "../LoadingView";
import { Button, LinkText } from "../ui";
import { ArticleCard } from "./ArticleCard";

type Feed = { articles: DiscoverArticle[]; categories: string[] };

type Filters = { search: string; category: string };

/** The feed for the current filters; while a changed filter is loading there is no result. */
function useFeed(uid: string, getToken: () => Promise<string>, { search, category }: Filters) {
  const [categories, setCategories] = useState<string[]>([]);
  const [result, setResult] = useState<{ key: string; feed?: Feed; error?: string } | null>(null);

  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (category) params.set("category", category);
  const query = params.toString();
  const key = `${uid}?${query}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const feed = (await requestJson(`/api/discover/feed${query ? `?${query}` : ""}`, await getToken())) as Feed;
        if (cancelled) return;
        setCategories(feed.categories);
        setResult({ key, feed });
      } catch (err) {
        console.error("Failed to load the Discover feed", err);
        if (!cancelled) setResult({ key, error: err instanceof Error ? err.message : String(err) });
      }
    })();
    return () => {
      cancelled = true;
    };
    // The token getter is stable for a signed-in user; the feed reloads when the filters change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { categories, current: result?.key === key ? result : null };
}

/** Unread articles from the user's library that match their keywords, with search and category filters. Time here counts toward today's learning time. `onBack` adds a link back to Notes. */
export function DiscoverFeed({ uid, getToken, onBack, onSaved }: { uid: string; getToken: () => Promise<string>; onBack?: () => void; onSaved: (noteId: string, notice: string) => void }) {
  const theme = useTheme();
  const [filters, setFilters] = useState<Filters>({ search: "", category: "" });
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const articleOpened = useExploreTime(uid);
  const { categories, current } = useFeed(uid, getToken, filters);

  const hide = (id: number) => setRemoved((prev) => new Set(prev).add(id));
  const articles = current?.feed?.articles.filter((a) => !removed.has(a.id));

  return (
    <View>
      {onBack && <LinkText title="← Notes" onPress={onBack} />}
      <Text style={{ color: theme.fgStrong, fontSize: 24, fontWeight: "800", marginTop: onBack ? 12 : 0 }}>Your articles</Text>
      <Text style={{ color: theme.fgMuted, fontSize: 12, marginBottom: 14 }}>Unread articles that match your keywords.</Text>

      <SearchBox onSearch={(search) => setFilters((f) => ({ ...f, search }))} />
      <CategoryChips categories={categories} selected={filters.category} onSelect={(category) => setFilters((f) => ({ ...f, category }))} />

      <FeedStatus loading={!current} error={current?.error} empty={articles?.length === 0} />
      {notice && <Text accessibilityRole="alert" style={[styles.notice, { color: theme.fg, backgroundColor: theme.accentSoft }]}>{notice}</Text>}
      {articles?.map((article) => (
        <ArticleCard key={article.id} article={article} uid={uid} getToken={getToken} onOpenArticle={articleOpened} onDone={hide} onSaved={onSaved}
          onDeleted={(id, text) => { hide(id); setNotice(text); }}
          onCategoryRemoved={(id, removedCategory, text) => {
            // Off the category being shown, the article no longer belongs in this list.
            if (removedCategory === filters.category) hide(id);
            setNotice(text);
          }} />
      ))}
    </View>
  );
}

function SearchBox({ onSearch }: { onSearch: (search: string) => void }) {
  const theme = useTheme();
  const [search, setSearch] = useState("");
  const apply = () => onSearch(search.trim());
  return (
    <>
      <TextInput
        accessibilityLabel="Search articles"
        value={search}
        onChangeText={setSearch}
        onSubmitEditing={apply}
        returnKeyType="search"
        placeholder="Search…"
        placeholderTextColor={theme.fgMuted}
        autoCapitalize="none"
        style={[styles.search, { color: theme.fg, borderColor: theme.border, backgroundColor: theme.bg }]}
      />
      <View style={{ marginBottom: 10 }}><Button title="Search" variant="secondary" onPress={apply} /></View>
    </>
  );
}

function CategoryChips({ categories, selected, onSelect }: { categories: string[]; selected: string; onSelect: (category: string) => void }) {
  const theme = useTheme();
  if (categories.length === 0) return null;
  return (
    <View style={styles.chips}>
      {["", ...categories].map((c) => {
        const active = selected === c;
        return (
          <Pressable key={c || "all"} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => onSelect(c)} style={[styles.chip, { backgroundColor: active ? theme.accent : "transparent", borderColor: active ? theme.accent : theme.border }]}>
            <Text style={{ color: active ? theme.accentFg : theme.fgMuted, fontSize: 12, fontWeight: "700" }}>{c || "All categories"}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function FeedStatus({ loading, error, empty }: { loading: boolean; error: string | undefined; empty: boolean }) {
  const theme = useTheme();
  if (loading) return <LoadingView text="Finding articles" />;
  if (error) return <ErrorBox message={error} />;
  if (!empty) return null;
  return <Text style={{ color: theme.fgMuted, textAlign: "center", paddingVertical: 24 }}>No unread articles match your keywords right now.</Text>;
}

const styles = StyleSheet.create({
  search: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, marginBottom: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  notice: { borderRadius: radius.sm, padding: 10, fontSize: 13, marginBottom: 12, overflow: "hidden" },
});
