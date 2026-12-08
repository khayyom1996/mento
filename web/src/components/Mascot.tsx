"use client";
import { useId } from "react";

export default function Mascot({
  className = "",
  scene = false,
}: {
  className?: string;
  scene?: boolean;
}) {
  const id = useId().replaceAll(":", "");
  return (
    <svg
      className={className}
      viewBox={scene ? "0 0 440 320" : "100 25 240 270"}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}body`}
          x1="145"
          y1="100"
          x2="315"
          y2="255"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#DDFE86" />
          <stop offset="1" stopColor="#99D447" />
        </linearGradient>
        <linearGradient
          id={`${id}book`}
          x1="162"
          y1="200"
          x2="258"
          y2="270"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#7C9DFF" />
          <stop offset="1" stopColor="#4368E5" />
        </linearGradient>
        <filter id={`${id}shadow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      {scene && (
        <g className="scene-orbit">
          <circle
            cx="225"
            cy="158"
            r="127"
            stroke="white"
            strokeOpacity=".14"
          />
          <circle cx="225" cy="158" r="94" stroke="white" strokeOpacity=".09" />
          <path
            d="M61 256C111 229 128 79 381 64M76 71c92 142 147 155 304 137"
            stroke="white"
            strokeOpacity=".12"
            strokeDasharray="5 7"
          />
          <g transform="rotate(-13 84 101)">
            <rect x="52" y="69" width="64" height="64" rx="18" fill="#EDF3FF" />
            <text
              x="84"
              y="111"
              textAnchor="middle"
              fill="#4267D8"
              fontSize="35"
              fontWeight="600"
            >
              ÷
            </text>
          </g>
          <g transform="rotate(15 359 105)">
            <rect
              x="332"
              y="78"
              width="54"
              height="54"
              rx="15"
              fill="#C5F480"
            />
            <text
              x="359"
              y="114"
              textAnchor="middle"
              fill="#39523B"
              fontSize="25"
              fontWeight="700"
            >
              x²
            </text>
          </g>
          <g transform="rotate(-10 352 235)">
            <rect
              x="322"
              y="207"
              width="60"
              height="56"
              rx="16"
              fill="#AFCBFF"
            />
            <path d="m338 247 13-27 15 27Z" stroke="#4264B4" strokeWidth="3" />
          </g>
          <path d="m142 40 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill="#CBF384" />
          <path d="m299 47 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="white" />
          <circle cx="95" cy="215" r="4" fill="#AED1FF" />
          <circle cx="308" cy="275" r="4" fill="#C9F779" />
        </g>
      )}
      <ellipse
        cx="222"
        cy="283"
        rx="77"
        ry="12"
        fill={scene ? "#143CA1" : "#CFD9CB"}
        opacity=".4"
        filter={`url(#${id}shadow)`}
      />
      <g className="mascot-float">
        <path
          d="M185 91c-15-28-7-48 7-47 17 1 16 24 21 36m38 9c12-27 8-44-6-45-16-1-18 22-21 36"
          fill="#C5F17B"
        />
        <path
          d="M156 150c-9-57 29-74 65-74 49 0 76 30 69 75l-5 54c-3 42-31 66-67 66-40 0-71-25-69-65Z"
          fill={`url(#${id}body)`}
        />
        <ellipse cx="220" cy="166" rx="64" ry="56" fill="#EDFFBE" />
        <g className="mascot-eyes">
          <ellipse cx="193" cy="151" rx="9" ry="13" fill="#20393D" />
          <ellipse cx="245" cy="151" rx="9" ry="13" fill="#20393D" />
          <circle cx="196" cy="147" r="3" fill="white" />
          <circle cx="248" cy="147" r="3" fill="white" />
        </g>
        <ellipse
          cx="177"
          cy="174"
          rx="10"
          ry="6"
          fill="#F7AB88"
          opacity=".75"
        />
        <ellipse
          cx="262"
          cy="174"
          rx="10"
          ry="6"
          fill="#F7AB88"
          opacity=".75"
        />
        <path
          d="M208 172q12 17 24 0"
          stroke="#20393D"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M166 245c-8 10-12 24 1 28 14 3 27-5 29-15m48-1c3 16 16 20 28 15 12-5 2-21-7-25"
          fill="#B4E76C"
        />
        <path
          d="m172 199 48 11 47-11v57l-47 12-48-12Z"
          fill={`url(#${id}book)`}
        />
        <path d="m220 211 1 54" stroke="#BDD0FF" strokeWidth="3" />
        <path
          d="m184 218 23 6m-23 5 23 6m26-11 21-5m-21 16 21-5"
          stroke="#C9DAFF"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M151 185c-21 1-21 35-1 41 14 4 28-6 25-16-2-6-13-5-18-8m132-17c20 2 20 34 1 41-15 5-28-6-25-16 2-6 13-5 18-8"
          fill="#C4EF7D"
        />
      </g>
    </svg>
  );
}
