import { type AnyZBSearch, create, getByID, load, search } from "zbsearch";

import { searchIndexUrl } from "./shared";

// 検索語としては意味を持たず、ほぼすべての文に一致してしまう助詞
const particles = new Set(["の", "を", "に", "は", "が", "で", "と", "も", "へ", "や"]);

type SearchResult = {
    id: string;
    url: string;
    type: "page" | "heading" | "text";
    content: string;
    breadcrumbs?: string[];
    table?: string;
};

type SearchOptions = { threshold?: number; tolerance?: number };

async function fetchDB(from: string): Promise<AnyZBSearch> {
    const res = await fetch(from);
    if (!res.ok) {
        throw new Error(
            `failed to fetch exported search indexes from ${from}, make sure the search database is exported and available for client.`,
        );
    }
    const data = await res.json();
    const db = create({ schema: { _: "string" } });
    load(db, data);
    return db;
}

// 条件の違う検索を並べてもインデックスの読み込みは 1 回で済む
let dbPromise: Promise<AnyZBSearch> | undefined;

function getDB() {
    dbPromise ??= fetchDB(searchIndexUrl);
    return dbPromise;
}

// 上から順に試し、最初に見つかった結果を使う
const optionsList: SearchOptions[] = [
    // すべての語を含むもの
    { threshold: 0 },
    // いずれかの語を含むもの (「ページを追加したい」のような文での検索)
    {},
    // 1 文字違いまで許すもの (basepath → BASE_PATH)。短い日本語の語では無関係な語にも一致するため、最後に試す
    { threshold: 0, tolerance: 1 },
];

async function searchIndex(query: string, options: SearchOptions): Promise<SearchResult[]> {
    const db = await getDB();
    const result = await search(db, {
        term: query,
        limit: 60,
        mode: "fulltext",
        ...options,
        properties: ["content"],
        groupBy: { properties: ["page_id"], maxResult: 8 },
    });
    const list: SearchResult[] = [];
    for (const item of result.groups ?? []) {
        if (list.length >= 60) break;
        const pageId = item.values[0];
        const page = getByID(db, String(pageId));
        if (!page) continue;
        list.push({
            id: String(pageId),
            type: "page",
            content: page.content,
            breadcrumbs: page.breadcrumbs,
            url: page.url,
        });
        for (const hit of item.result) {
            if (list.length >= 60) break;
            if (hit.document.type === "page") continue;
            list.push({
                id: String(hit.document.id),
                content: hit.document.content,
                breadcrumbs: hit.document.breadcrumbs,
                type: hit.document.type,
                url: hit.document.url,
                table: hit.document.table,
            });
        }
    }
    return list;
}

/**
 * 検索語から助詞を取り除き、空白区切りにする (開発サーバーの起動 → 開発サーバー 起動)
 *
 * 助詞だけの検索語や、Intl.Segmenter のないブラウザでは、入力をそのまま返す
 */
export function toKeywords(query: string): string {
    if (typeof Intl.Segmenter !== "function") return query;

    const segments = new Intl.Segmenter("ja", { granularity: "word" }).segment(query);
    const keywords = Array.from(segments, ({ segment }) => (particles.has(segment) ? " " : segment))
        .join("")
        .trim();
    return keywords || query;
}

/** 厳しい条件から順に検索し、最初に見つかった結果を返す */
export async function searchDocs(query: string) {
    const keywords = toKeywords(query);
    for (const options of optionsList) {
        const results = await searchIndex(keywords, options);
        if (results.length > 0) return results;
    }
    return [];
}
