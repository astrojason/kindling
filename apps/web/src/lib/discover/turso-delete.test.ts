// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@libsql/client";
import { ArticleNotFoundError, CategoryNotFoundError, deleteArticle, removeArticleCategory } from "./turso";

const execute = vi.fn();
const batch = vi.fn();
vi.mock("@libsql/client", () => ({ createClient: vi.fn(() => ({ execute, batch })) }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(createClient).mockReturnValue({ execute, batch } as never);
  vi.stubEnv("TURSO_DATABASE_URL", "libsql://example.turso.io");
  execute.mockResolvedValue({ rows: [{ count: 1 }], rowsAffected: 0 });
  batch.mockResolvedValue([]);
});

describe("deleteArticle", () => {
  it("refuses an article that is not the owner's, deleting nothing", async () => {
    execute.mockResolvedValue({ rows: [{ count: 0 }] });
    await expect(deleteArticle("uid-1", 7)).rejects.toBeInstanceOf(ArticleNotFoundError);
    expect(execute.mock.calls[0][0].args).toEqual([7, "uid-1"]);
    expect(batch).not.toHaveBeenCalled();
  });

  it("deletes the article and every row that refers to it in one transaction, as the articles app does", async () => {
    await deleteArticle("uid-1", 7);
    const [statements, mode] = batch.mock.calls[0];
    expect(mode).toBe("write");
    const sqls = statements.map((s: { sql: string }) => s.sql);
    for (const table of ["processing_queue", "user_dashboard", "user_article_read", "user_article_category_article", "article_note", "meal_plan_entry"]) {
      expect(sqls).toContain(`DELETE FROM ${table} WHERE article_id = ?`);
    }
    expect(sqls.at(-1)).toBe("DELETE FROM article WHERE id = ? AND created_by_uid = ?");
    expect(statements.at(-1).args).toEqual([7, "uid-1"]);
  });
});

describe("removeArticleCategory", () => {
  it("refuses an article that is not the owner's", async () => {
    execute.mockResolvedValueOnce({ rows: [{ count: 0 }] });
    await expect(removeArticleCategory("uid-1", 7, "Cooking")).rejects.toBeInstanceOf(ArticleNotFoundError);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("refuses a category the owner does not have", async () => {
    execute.mockResolvedValueOnce({ rows: [{ count: 1 }] }).mockResolvedValueOnce({ rows: [] });
    await expect(removeArticleCategory("uid-1", 7, "Cooking")).rejects.toBeInstanceOf(CategoryNotFoundError);
    expect(execute.mock.calls[1][0].args).toEqual(["Cooking", "uid-1"]);
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("takes just that category off just that article, keeping both", async () => {
    execute.mockResolvedValueOnce({ rows: [{ count: 1 }] }).mockResolvedValueOnce({ rows: [{ id: 12 }] }).mockResolvedValueOnce({ rows: [], rowsAffected: 1 });
    await removeArticleCategory("uid-1", 7, "Cooking");
    expect(execute.mock.calls[2][0]).toEqual({ sql: "DELETE FROM user_article_category_article WHERE article_id = ? AND user_article_category_id = ? AND created_by_uid = ?", args: [7, 12, "uid-1"] });
    expect(execute).toHaveBeenCalledTimes(3);
  });

  it("says so when the article was not in that category", async () => {
    execute.mockResolvedValueOnce({ rows: [{ count: 1 }] }).mockResolvedValueOnce({ rows: [{ id: 12 }] }).mockResolvedValueOnce({ rows: [], rowsAffected: 0 });
    await expect(removeArticleCategory("uid-1", 7, "Cooking")).rejects.toThrow('Article 7 is not in the category "Cooking".');
  });
});
