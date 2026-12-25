/**
 * Which of a soul's skills a message asks for.
 *
 * A word counts only when it stands alone: "help" is not "lp", "therapy" is
 * not "apy" and "historically" is not "call". When several fit, the first one
 * in the message decides: "rebalance my portfolio" is about rebalancing.
 */
const WORDS: Record<string, string[]> = {
  check_portfolio: ["portfolio", "portfolios", "balance", "balances", "holdings", "how am i doing"],
  content_creation: ["tweet", "tweets", "write", "writing", "promote", "content", "thread", "threads"],
  conviction_score: ["conviction", "confidence", "how sure"],
  image_generation: ["image", "images", "picture", "pictures", "generate art"],
  music_generation: ["music", "song", "songs", "a beat", "beats", "audio"],
  prediction_log: ["predict", "predicted", "prediction", "predictions", "forecast", "forecasts", "call", "calls"],
  video_production: ["video", "videos", "promo", "promos", "cinematic"],
  farm_yield: ["farm", "farms", "farming", "yield", "yields", "liquidity", "lp", "lps"],
  compound_strategy: ["compound", "compounding", "auto-compound", "apy", "harvest", "harvesting"],
  risk_assessment: ["risk", "risks", "risky", "downside", "worst case", "is this safe", "is it safe"],
  whale_tracker: ["whale", "whales", "smart money"],
  entry_signal: ["entry", "entries", "should i buy", "time to buy", "buy signal"],
  exit_strategy: ["exit", "exits", "exiting", "sell", "selling", "take profit", "take profits", "stop loss"],
  rebalance_check: ["rebalance", "rebalancing", "allocation", "allocations"],
  market_analysis: ["market", "markets", "analysis", "trending"],
  ape_checklist: ["ape", "aping"],
};

/** Where these words stand in the text, or -1. "copy_trade" also finds "copy trade". */
function placeOf(words: string, text: string): number {
  const spaced = words.split(/[ _-]/).join("[ _-]+");
  return text.search(new RegExp(`(?<![a-z0-9])${spaced}(?![a-z0-9])`));
}

/**
 * @param message what the user wrote
 * @param skills  the names of the skills this soul has
 * @param named   the skill the model filled in, if it did
 * @returns the name of the skill, or "" when none fits
 */
export function pickSkill(message: string, skills: string[], named?: unknown): string {
  const asked = String(named ?? "").trim().toLowerCase().replace(/[ -]+/g, "_");
  if (skills.includes(asked)) return asked;

  const text = message.toLowerCase();
  const first = (pairs: Array<[skill: string, words: string]>): string => {
    let best = "", from = Infinity;
    for (const [skill, words] of pairs) {
      const place = placeOf(words, text);
      if (place >= 0 && place < from) [best, from] = [skill, place];
    }
    return best;
  };
  // A skill's own name ("position sizing") says more than any one word
  return first(skills.map((s) => [s, s])) || first(skills.flatMap((s) => (WORDS[s] ?? []).map((w): [string, string] => [s, w])));
}
