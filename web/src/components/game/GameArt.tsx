import Icon from "@/components/Icon";

export const ART_KEYS: Record<string, string> = {
  "🦊": "fox",
  "🐰": "rabbit",
  "🦉": "owl",
  "🐱": "cat",
  "🐼": "panda",
  "🐧": "penguin",
  "🦄": "unicorn",
  "🐢": "turtle",
  "🦌": "deer",
  "🐿️": "squirrel",
  "🦔": "hedgehog",
  "🦜": "parrot",
  "🦋": "butterfly",
  "🌲": "tree",
  "🍄": "mushroom",
  "🌻": "flower",
  "🐝": "bee",
  "🦸": "shield",
  "🧑‍🚀": "rocket",
  "🧙": "wand",
  "🐯": "tiger",
  "🦁": "lion",
  "🐺": "wolf",
  "🦖": "dino",
  "🐲": "dragon",
  "🧢": "cap",
  "🌸": "flower",
  "⭐": "star",
  "🎩": "hat",
  "🎓": "graduate",
  "👑": "crown",
  "🎁": "gift",
  "🏆": "trophy",
  "🔥": "flame",
  "🪙": "coin",
  "💰": "coin",
  "🌟": "star",
  "✨": "spark",
  "💫": "spark",
  "🎉": "spark",
  "🎊": "spark",
  "🥳": "star",
  "📚": "book",
  "📗": "book",
  "🧠": "bulb",
  "⚡": "bolt",
  "💥": "spark",
  "🌈": "orbit",
  "🛍️": "bag",
  "🌱": "sprout",
  "🔒": "lock",
  "🍕": "pizza",
  "⚖️": "scales",
  "🧪": "flask",
  "🔬": "flask",
  "💬": "chat",
  "💡": "bulb",
  "🗺️": "flag",
  "🎯": "target",
  "✅": "check",
  "✏️": "edit",
  "🎤": "mic",
  "🔊": "volume",
  "🎨": "palette",
  "🚀": "rocket",
  "🏅": "trophy",
  "👋": "hand",
  "✌️": "hand",
  "👇": "down",
  "🤔": "bulb",
  "😎": "star",
  "😄": "spark",
  "🙂": "spark",
  "😴": "moon",
  "🏝️": "tree",
  "⛵": "flag",
  "🌫️": "moon",
  "🇰🇿": "kazakhstan",
};
const ANIMALS = new Set([
  "fox",
  "rabbit",
  "owl",
  "cat",
  "panda",
  "penguin",
  "unicorn",
  "turtle",
  "deer",
  "squirrel",
  "hedgehog",
  "parrot",
  "butterfly",
  "bee",
  "tiger",
  "lion",
  "wolf",
  "dino",
  "dragon",
]);
export function AnimalArt({
  kind,
  size = 80,
  className = "",
}: {
  kind: string;
  size?: number;
  className?: string;
}) {
  kind = ART_KEYS[kind] ?? kind;
  const colors: Record<string, [string, string, string]> = {
    fox: ["#EEA56E", "#F9C996", "#FFF2DE"],
    rabbit: ["#DCCEEB", "#EFE7F6", "#FFF8FB"],
    owl: ["#A9BDA0", "#D1DFC1", "#F6F5D9"],
    cat: ["#C8AFDC", "#E5D3F0", "#FBF4FE"],
    panda: ["#7C9195", "#F1F1E5", "#FFFDF2"],
    penguin: ["#7895B8", "#9CB5D0", "#FCF4DD"],
    unicorn: ["#D3C0E9", "#EADCF5", "#FFF5FC"],
    turtle: ["#82B18B", "#B7D7A4", "#EBF2C8"],
    deer: ["#C6A077", "#E4C39B", "#FFF0D6"],
    squirrel: ["#B98C6D", "#DAB490", "#F7E2C3"],
    hedgehog: ["#A98D79", "#D0AF91", "#F8E5C9"],
    parrot: ["#7EB9A6", "#B5D9A6", "#F8F0C6"],
    tiger: ["#DCA064", "#F0C786", "#FFF1CF"],
    lion: ["#BF905C", "#E9C27F", "#FCE8BC"],
    wolf: ["#8EABBC", "#C4D5DC", "#F0F6EF"],
    dino: ["#86B59B", "#BCD7AA", "#EFF3CF"],
    dragon: ["#93A6CD", "#C2CEEA", "#F3E8ED"],
    bee: ["#E2B95A", "#F6D883", "#FFF5D1"],
    butterfly: ["#B6A0D8", "#D1C2ED", "#F7ECFF"],
  };
  const [dark, body, light] = colors[kind] ?? colors.fox;
  const longEars = kind === "rabbit";
  const pointed = ["fox", "cat", "wolf", "tiger", "unicorn"].includes(kind);
  return (
    <svg
      width={size}
      height={size}
      className={`animal-art ${className}`}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="50" cy="89" rx="29" ry="5" fill={dark} opacity=".15" />
      {kind === "squirrel" && (
        <path d="M72 76C105 48 92 16 77 28c-14 11 8 28-11 37" fill={dark} />
      )}
      {kind === "hedgehog" && (
        <path
          d="m15 65-4-17 12 1-3-18 15 5 4-18 12 11 14-11 3 18 16-4-3 18 10 2-7 20Z"
          fill={dark}
        />
      )}
      {kind === "lion" && (
        <path
          d="M16 34 28 19 43 22 55 15 68 23 83 28 83 45 91 57 82 72 66 74 50 83 35 76 19 76 14 60 8 48Z"
          fill={dark}
        />
      )}
      {kind === "butterfly" && (
        <>
          <path
            d="M48 49C4-13-4 57 36 62 2 72 29 110 48 68M52 49c44-62 52 8 12 13 34 10 7 48-12 6"
            fill={body}
          />
          <path
            d="M45 49C20 14 12 42 37 51m18-2c25-35 33-7 8 2"
            stroke={dark}
            strokeWidth="9"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === "bee" && (
        <>
          <ellipse
            cx="29"
            cy="46"
            rx="17"
            ry="23"
            transform="rotate(-35 29 46)"
            fill="#D8EDF2"
          />
          <ellipse
            cx="71"
            cy="46"
            rx="17"
            ry="23"
            transform="rotate(35 71 46)"
            fill="#D8EDF2"
          />
        </>
      )}
      {kind === "deer" && (
        <g stroke={dark} strokeWidth="4" strokeLinecap="round">
          <path d="M33 31 25 12m3 8-9-2m8 0 3-10m37 23 8-19m-3 8 9-2m-8 0L70 8" />
        </g>
      )}
      {longEars ? (
        <>
          <ellipse
            cx="36"
            cy="25"
            rx="10"
            ry="23"
            transform="rotate(-12 36 25)"
            fill={body}
          />
          <ellipse
            cx="64"
            cy="25"
            rx="10"
            ry="23"
            transform="rotate(12 64 25)"
            fill={body}
          />
          <path
            d="m35 12 3 22m27-22-3 22"
            stroke="#D9AEC5"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      ) : pointed ? (
        <>
          <path d="m24 42-5-31 25 17m32 14 5-31-25 17" fill={dark} />
          <path d="m27 30-2-10 9 10m39 0 2-10-9 10" fill="#F0B9AC" />
        </>
      ) : (
        ![
          "owl",
          "penguin",
          "turtle",
          "parrot",
          "butterfly",
          "bee",
          "dino",
          "dragon",
          "deer",
        ].includes(kind) && (
          <>
            <circle cx="25" cy="32" r="13" fill={dark} />
            <circle cx="75" cy="32" r="13" fill={dark} />
          </>
        )
      )}
      {["dino", "dragon"].includes(kind) && (
        <path d="m34 31 3-15 10 9 9-14 5 16 13-5 1 15" fill={dark} />
      )}
      {kind === "unicorn" && (
        <path
          d="m44 29 6-25 8 25"
          fill="#E8BF66"
          stroke="#F7DEA5"
          strokeWidth="2"
        />
      )}
      <ellipse
        cx="50"
        cy="68"
        rx={kind === "butterfly" ? 10 : 26}
        ry="23"
        fill={body}
      />
      {kind === "turtle" && (
        <ellipse
          cx="50"
          cy="68"
          rx="27"
          ry="22"
          fill={dark}
          stroke={light}
          strokeWidth="3"
        />
      )}
      <ellipse
        cx="50"
        cy="73"
        rx={kind === "butterfly" ? 5 : 16}
        ry="13"
        fill={light}
        opacity=".9"
      />
      {kind === "bee" && (
        <path d="M27 63h46M28 76h44" stroke="#927B50" strokeWidth="5" />
      )}
      <path
        d="M20 49c0-20 12-27 30-27s30 7 30 27c0 20-12 29-30 29S20 69 20 49Z"
        fill={kind === "panda" ? light : body}
      />
      {kind === "fox" || kind === "wolf" ? (
        <path
          d="M23 44c10 0 18 7 27 19 9-12 17-19 27-19 3 23-12 31-27 31S20 67 23 44Z"
          fill={light}
        />
      ) : (
        <ellipse cx="50" cy="57" rx="25" ry="18" fill={light} />
      )}
      {kind === "owl" && (
        <>
          <circle cx="37" cy="47" r="16" fill={light} />
          <circle cx="63" cy="47" r="16" fill={light} />
          <path d="m21 31 2-14 16 11m40 3-2-14-16 11" fill={dark} />
        </>
      )}
      {kind === "panda" && (
        <>
          <ellipse
            cx="36"
            cy="48"
            rx="11"
            ry="14"
            transform="rotate(25 36 48)"
            fill={dark}
          />
          <ellipse
            cx="64"
            cy="48"
            rx="11"
            ry="14"
            transform="rotate(-25 64 48)"
            fill={dark}
          />
        </>
      )}
      <g className="creature-eyes">
        <ellipse cx="37" cy="49" rx="3.5" ry="5" fill="#354B50" />
        <ellipse cx="63" cy="49" rx="3.5" ry="5" fill="#354B50" />
        <circle cx="38" cy="47.5" r="1.2" fill="white" />
        <circle cx="64" cy="47.5" r="1.2" fill="white" />
      </g>
      <ellipse cx="29" cy="58" rx="5" ry="3" fill="#E7AFA2" opacity=".65" />
      <ellipse cx="71" cy="58" rx="5" ry="3" fill="#E7AFA2" opacity=".65" />
      {["owl", "penguin", "parrot"].includes(kind) ? (
        <path d="m45 57 5 7 5-7" fill="#DCAD65" />
      ) : (
        <>
          <path d="M47 57h6l-3 4-3-4Z" fill="#52655E" />
          <path
            d="M44 63q6 6 12 0"
            stroke="#52655E"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === "tiger" && (
        <g stroke={dark} strokeWidth="3" strokeLinecap="round">
          <path d="m45 27 1 7m9-7-1 7m-32 7 7 3m-7 5 7 1m49-9-7 3m7 5-7 1" />
        </g>
      )}
      {kind === "cat" && (
        <path
          d="m19 56 12 3m-12 3 12-1m50-5-12 3m12 3-12-1"
          stroke={dark}
          strokeWidth="1.5"
        />
      )}
      <ellipse cx="34" cy="85" rx="11" ry="5" fill={dark} />
      <ellipse cx="66" cy="85" rx="11" ry="5" fill={dark} />
    </svg>
  );
}
export function GameArt({
  name,
  size = 32,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const kind = ART_KEYS[name] ?? name;
  if (ANIMALS.has(kind))
    return <AnimalArt kind={kind} size={size} className={className} />;
  return (
    <span
      className={`game-art ${className}`}
      style={{ width: size, height: size }}
    >
      <Icon name={kind} size={size * 0.7} />
    </span>
  );
}
export function BadgeArt({
  icon = "star",
  tone = "yellow",
  size = 96,
  locked = false,
}: {
  icon?: string;
  tone?: string;
  size?: number;
  locked?: boolean;
}) {
  const palette: Record<string, string[]> = {
    yellow: ["#F6E7B4", "#E9C16C", "#B68E3D"],
    mint: ["#E0EED7", "#ABC894", "#60855C"],
    blue: ["#DCE7FE", "#A5BDED", "#5779BE"],
    lilac: ["#EAE1F5", "#C2ACDF", "#9374B5"],
    peach: ["#F9E3D2", "#E9B899", "#C18B68"],
    pink: ["#F5DFE8", "#DFAEC3", "#B57894"],
  };
  const [light, mid, dark] = palette[tone] ?? palette.yellow;
  return (
    <svg
      className={`badge-art ${locked ? "badge-muted" : ""}`}
      width={size}
      height={size}
      viewBox="0 0 100 110"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m27 63-5 38 17-9 11 10 6-31m-5-1 10 32 11-10 17 4-12-35"
        fill={mid}
      />
      <path
        d="m31 67-4 26 11-6 9 8 4-23m6 0 7 22 8-7 11 3-9-23"
        stroke={light}
        strokeWidth="2"
      />
      <path
        d="m50 6 13 6 14 1 8 12 8 11-2 14 1 14-10 10-9 11-14 1-13 4-12-8-14-4-5-13-7-12 4-14 2-14 12-7 11-8Z"
        fill={mid}
      />
      <circle
        cx="50"
        cy="47"
        r="33"
        fill={light}
        stroke="white"
        strokeWidth="3"
      />
      <circle cx="50" cy="47" r="27" stroke={mid} strokeDasharray="2 4" />
      <g transform="translate(31 28)" color={dark}>
        <Icon name={icon} size={38} />
      </g>
      <path d="m79 10 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill={mid} />
    </svg>
  );
}
