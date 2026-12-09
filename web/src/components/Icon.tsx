import type { CSSProperties } from "react";

const paths: Record<string, string> = {
  mushroom: "M3 13a9 9 0 0 1 18 0H3Zm6 0-1 8h8l-1-8M7 9h.01M12 6h.01M16 10h.01",
  filter: "M3 4h18l-7 8v8l-4-2v-6Z",
  heart: "M12 21 3 12C-4 3 8-2 12 6 16-2 28 3 21 12l-9 9Z",
  lock: "M6 10h12v11H6ZM8 10V6a4 4 0 0 1 8 0v4m-4 5v2",
  plus: "M12 5v14M5 12h14",
  send: "m3 3 18 9-18 9 4-9-4-9Zm4 9h14",
  upload: "M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5",
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8",
  volume: "M4 9h4l5-5v16l-5-5H4Zm13-2a7 7 0 0 1 0 10m2-13a11 11 0 0 1 0 16",
  moon: "M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1m-3 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  leaf: "M20 3C6 2 1 10 6 16s15 2 14-13ZM5 21l9-11",
  sprout:
    "M12 22V12M12 15C3 15 2 8 3 5c7 0 10 3 9 10Zm0-4c0-6 4-9 9-9 0 5-3 9-9 9Z",
  coin: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-13 0 4-5 4 5-4 5-4-5Z",
  star: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z",
  rocket:
    "M9 15C9 7 13 3 21 3c0 8-4 12-12 12Zm0-7H5l-3 6h7m7 1v4l-6 3v-7m-6 3-2 4 4-2m10-11h.01",
  graduate: "m2 8 10-5 10 5-10 5-10-5Zm4 3v6c4 3 8 3 12 0v-6m4-3v8",
  orbit:
    "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM3 19c-3-3 1-8 6-12s10-5 12-2-1 8-6 12-10 5-12 2Zm0-14c3-3 8 1 12 6s5 10 2 12",
  bag: "M5 7h14l2 14H3ZM8 8V6a4 4 0 0 1 8 0v2",
  flag: "M4 22V3c6-4 10 4 16 0v11c-6 4-10-4-16 0",
  edit: "m4 16 12-12 4 4L8 20H4ZM14 6l4 4",
  bulb: "M9 18h6m-6 3h6M8 14a7 7 0 1 1 8 0l-1 3H9l-1-3Z",
  flask: "M9 3h6m-5 0v7L4 20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1l-6-10V3M7 15h10",
  pizza:
    "M3 21 9 3c6 1 10 5 12 12L3 21ZM8 6c5 1 9 5 11 10m-9-4h.01m4 3h.01m-6 3h.01",
  scales: "M12 3v18m-5 0h10M4 7h16M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7Z",
  palette:
    "M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h5c5 0 2-10-6-10ZM7 8h.01M12 6h.01M17 8h.01M6 13h.01",
  crown: "m3 6 4 4 5-7 5 7 4-4-2 13H5L3 6Zm2 9h14",
  flower:
    "M12 8c-7-10-10 0-4 3-10 3-3 10 2 5 0 10 9 5 5 0 8 6 12-3 3-5 7-7-3-12-6-3Zm3 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  cap: "M4 14V9a8 8 0 0 1 16 0v5H4Zm0 0-3 4c7 2 15 2 22-2l-3-2M12 2v12",
  hat: "M6 17V4h12v13M2 17h20v4H2Zm4-4h12",
  shield: "M12 2 3 6v6c0 5 5 9 9 11 4-2 9-6 9-11V6l-9-4Zm-5 10 3 3 7-7",
  wand: "m3 21 12-12 3 3L6 24m7-13 3 3M18 2v4m-2-2h4M4 5v4m-2-2h4M20 17v4m-2-2h4",
  kazakhstan:
    "M3 5h18v14H3Zm12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 8v8m3 0q4 3 8 0",
  hand: "M8 12V5a2 2 0 0 1 4 0v7-9a2 2 0 0 1 4 0v9-6a2 2 0 0 1 4 0v9c0 4-3 7-7 7-3 0-5-1-7-4l-4-5a2 2 0 0 1 3-3l3 3",
  pin: "m8 3 8 0-1 6 4 4H5l4-4-1-6Zm4 10v9",
  file: "M5 2h9l5 5v15H5ZM14 2v6h5M8 12h8m-8 4h6",
  copy: "M8 8h13v13H8ZM16 8V3H3v13h5",

  home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z",
  book: "M12 5v16M12 5C8 2 4 3 2 4v15c4-2 7-1 10 2 3-3 6-4 10-2V4c-2-1-6-2-10 1Z",
  chat: "M21 11a9 9 0 0 1-9 9H3l2-5a9 9 0 1 1 16-4ZM8 10h8M8 14h5",
  tree: "m12 2-6 8h3l-5 7h6v5h4v-5h6l-5-7h3Z",
  trophy:
    "M8 3h8v7a4 4 0 0 1-8 0ZM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 2v5m-5 2h10m-8-2h6",
  gift: "M3 9h18v4H3ZM5 13v8h14v-8M12 9v12M12 9H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  chevron: "m9 5 7 7-7 7",
  down: "m6 9 6 6 6-6",
  search: "M21 21l-5-5m2-6a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  spark:
    "m12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7ZM20 2v4m-2-2h4",
  bolt: "m13 2-9 12h7l-1 8L21 9h-8Z",
  clock: "M12 8v5l3 2m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  flame:
    "M12 2c1 6 7 7 7 13a7 7 0 0 1-14 0c0-3 2-6 4-8 0 4 2 5 3 5 2-3 2-6 0-10Z",
  check: "m5 12 4 4L19 6",
  close: "m6 6 12 12M6 18 18 6",
  menu: "M4 6h16M4 12h16M4 18h16",
  user: "M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2m12-15a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  headphones:
    "M3 14v-3a9 9 0 0 1 18 0v3M3 12h4v8H4a1 1 0 0 1-1-1Zm18 0h-4v8h3a1 1 0 0 0 1-1Z",
  play: "m8 4 12 8-12 8Z",
  pause: "M8 5v14M16 5v14",
  refresh: "M20 8a9 9 0 0 0-16-2L2 9m0-6v6h6m-4 7a9 9 0 0 0 16 2l2-3m0 6v-6h-6",
  info: "M12 11v6m0-10v.01m9 5a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  logout: "M9 3H4v18h5m5-14 5 5-5 5m-6-5h13",
  target: "M12 8a4 4 0 1 0 4 4m5 0a9 9 0 1 1-9-9m0 9 9-9m-5 0h5v5",
  camera: "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Zm8 9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
  phone: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z",
  phoneOff: "M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07M2 2l20 20M6.26 6.26A19.79 19.79 0 0 0 2 4.11a2 2 0 0 1 2-2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91",
  stop: "M6 6h12v12H6Z",
  volumeOff: "M4 9h4l5-5v16l-5-5H4Zm12 1 6 6m0-6-6 6",
};
export default function Icon({
  name,
  size = 20,
  className = "",
  style,
}: {
  name: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <path d={paths[name] || paths.spark} />
    </svg>
  );
}
