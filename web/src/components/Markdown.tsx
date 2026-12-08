"use client";

import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import EmojiText from "./EmojiText";

function illustratedText(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === "string") return <EmojiText>{child}</EmojiText>;
    if (isValidElement<{ children?: ReactNode; className?: string }>(child)) {
      if (
        child.type === "code" ||
        child.type === "math" ||
        child.props.className?.includes("katex")
      ) {
        return child;
      }
      if (child.props.children) {
        return cloneElement(child, {}, illustratedText(child.props.children));
      }
    }
    return child;
  });
}

/** Нормализует LaTeX-разделители \( ... \) и \[ ... \] от LLM в формат $...$ / $$...$$ для remark-math. */
function normalizeMath(src: string): string {
  return src
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `\n$$\n${expr.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr.trim()}$`);
}

export default function Markdown({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
        rehypePlugins={[rehypeKatex]}
        components={{
          a: (props) => <a {...props} target="_blank" rel="noreferrer" />,
          p: ({ children }) => <p>{illustratedText(children)}</p>,
          li: ({ children }) => <li>{illustratedText(children)}</li>,
          h1: ({ children }) => <h1>{illustratedText(children)}</h1>,
          h2: ({ children }) => <h2>{illustratedText(children)}</h2>,
          h3: ({ children }) => <h3>{illustratedText(children)}</h3>,
          td: ({ children }) => <td>{illustratedText(children)}</td>,
          th: ({ children }) => <th>{illustratedText(children)}</th>,
        }}
      >
        {normalizeMath(children)}
      </ReactMarkdown>
    </div>
  );
}
