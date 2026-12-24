import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import type { DiscoverArticle } from "@random-knowledge/shared/discover";
import type { CreateNoteInput } from "@random-knowledge/shared/notes";
import { useArticleCard } from "@random-knowledge/shared/use-article-card";
import { requestJson } from "../../lib/api";
import { createNote, incrementNotesStats } from "../../lib/notes-firestore";
import { radius, useTheme } from "../../lib/theme";
import { ErrorBox } from "../ErrorBox";
import { NoteForm } from "../notes/NoteForm";
import { ArticleActions } from "./ArticleActions";
import { ArticleCategories } from "./ArticleCategories";
import { ArticleDetails } from "./ArticleDetails";

const platform = { requestJson, createNote, incrementNotesStats };

interface Props {
  article: DiscoverArticle;
  uid: string;
  getToken: () => Promise<string>;
  onDone: (articleId: number) => void;
  onSaved: (noteId: string, notice: string) => void;
  onOpenArticle: () => void;
  onDeleted: (articleId: number, notice: string) => void;
  onCategoryRemoved: (articleId: number, category: string, notice: string) => void;
}

const isWebLink = (url: string) => /^https?:\/\//i.test(url);

function confirmDelete(title: string, onConfirm: () => void) {
  Alert.alert("Delete this article?", `“${title}” will be permanently deleted from your articles library (articles.astrojason.com), with its read history, categories and notes there. This cannot be undone.`, [
    { text: "Cancel", style: "cancel" },
    { text: "Delete article", style: "destructive", onPress: onConfirm },
  ]);
}

/**
 * One suggested article (see useArticleCard). The article opens in the browser only after its read date and text are
 * in, because iOS may pause the app mid-request once Safari is in front. Mirrors the web's ArticleCard, which has the tests.
 */
export function ArticleCard({ article, uid, getToken, onDone, onSaved, onOpenArticle, onDeleted, onCategoryRemoved }: Props) {
  const theme = useTheme();
  const card = useArticleCard(platform, { article, uid, getToken });

  async function openArticle() {
    onOpenArticle();
    try {
      await Linking.openURL(article.url);
    } catch (err) {
      card.openFailed(err);
    }
  }

  async function makeNote() {
    if ((await card.prepareNote()) && isWebLink(article.url)) await openArticle();
  }

  async function markAsRead() {
    if (await card.markAsRead()) onDone(article.id);
  }

  async function deleteArticle() {
    if (await card.remove()) onDeleted(article.id, `Deleted “${article.title}” from your articles library.`);
  }

  async function save(input: CreateNoteInput) {
    const { id, notice } = await card.save(input);
    onDone(article.id);
    onSaved(id, notice);
  }

  return (
    <View style={[styles.card, { borderColor: theme.border }]}>
      <Text style={{ color: theme.fgStrong, fontSize: 15, fontWeight: "800", textDecorationLine: "underline" }} onPress={() => isWebLink(article.url) && void openArticle()}>
        {article.title}
      </Text>
      {article.readingTime > 0 && <Text style={{ color: theme.fgMuted, fontSize: 12, marginTop: 2 }}>{article.readingTime} min</Text>}
      <ArticleCategories articleId={article.id} title={article.title} categories={card.categories} getToken={getToken} onRemoved={(category, notice) => {
        card.removeCategory(category);
        onCategoryRemoved(article.id, category, notice);
      }} />
      <ArticleDetails summary={article.summary} keywords={article.keywords} />
      {card.error && <ErrorBox message={card.error} />}
      {card.stage === "writing" ? (
        <View style={[styles.review, { borderColor: theme.border }]}>
          <NoteForm initial={{ title: article.title, source_url: article.url, what_it_said: card.text ?? "" }} submitLabel="Save note" onSubmit={save} onCancel={card.closeForm} />
        </View>
      ) : (
        <ArticleActions
          stage={card.stage}
          working={card.working}
          onMakeNote={() => void makeNote()}
          onMarkRead={() => void markAsRead()}
          onSkip={() => onDone(article.id)}
          onDelete={() => confirmDelete(article.title, () => void deleteArticle())}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.sm, padding: 14, marginBottom: 12 },
  review: { borderTopWidth: 1, marginTop: 14, paddingTop: 14 },
});
