/** Лексический поиск по фрагментам учебника с полной Unicode-поддержкой русского, казахского и таджикского. */

const STOP_WORDS = new Set([
  // ru
  "что", "как", "это", "или", "для", "при", "под", "над", "без", "про", "вот", "тут", "там",
  "мне", "меня", "тебя", "если", "когда", "надо", "нужно", "помоги", "понять", "объясни", "задача", "понял", "поняла",
  // kk
  "бұл", "үшін", "және", "мен", "сен", "қалай", "неге", "көмектес", "түсінбедім",
  // tg
  "чӣ", "чи", "ин", "ё", "барои", "дар", "аз", "бо", "ман", "ту", "чӣтавр", "чаро", "кӯмак", "нафаҳмидам", "фаҳмон",
]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w)),
  );
}

export function buildRetrievalQuery(topicName: string, recentUserMessages: string[]): string {
  const tail = recentUserMessages.slice(-3).join(" ");
  return `${topicName} ${tail}`.trim();
}

export function retrieveChunks(chunks: string[], query: string, topN = 3): string[] {
  if (!chunks.length) return [];
  const qTokens = tokenize(query);
  if (qTokens.size === 0) return [];

  const scored = chunks.map((chunk, i) => {
    const cTokens = tokenize(chunk);
    let overlap = 0;
    for (const t of qTokens) {
      if (cTokens.has(t)) {
        overlap += 1;
      } else if (t.length >= 5) {
        const stem = t.slice(0, Math.min(t.length - 1, 6));
        for (const ct of cTokens) {
          if (ct.startsWith(stem)) {
            overlap += 0.6;
            break;
          }
        }
      }
    }
    return { i, score: cTokens.size ? overlap / Math.sqrt(cTokens.size) : 0 };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored
    .filter((s) => s.score > 0)
    .slice(0, topN)
    .map((s) => chunks[s.i]);
}
