import { Fragment, type ReactNode } from "react";
import { ART_KEYS, GameArt } from "./game/GameArt";
// Legacy stored emoji values stay compatible with the API, but are drawn as SVG.
const emojiPattern =
  /(\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu;
export default function EmojiText({
  children,
}: {
  children: string;
}): ReactNode {
  return children.split(emojiPattern).map((part, i) => {
    if (!part) return null;
    if (/[©®™]/.test(part)) return <Fragment key={i}>{part}</Fragment>;
    if (
      ART_KEYS[part] ||
      /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(part)
    )
      return (
        <GameArt
          key={i}
          name={ART_KEYS[part] ?? "spark"}
          size={20}
          className="inline-art"
        />
      );
    return <Fragment key={i}>{part}</Fragment>;
  });
}
