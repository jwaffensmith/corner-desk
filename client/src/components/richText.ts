import type { ThemeUIStyleObject } from "theme-ui";

export const richText: ThemeUIStyleObject = {
  overflowWrap: "anywhere",
  "& :where(p, ul, ol, blockquote, pre, h1, h2, h3, h4, h5, h6)": { m: 0 },
  "& > * + *, & li > * + *": { mt: 2 },
  "& :where(ul, ol)": { pl: 4 },
  "& ul": { listStyleType: "disc" },
  "& ol": { listStyleType: "decimal" },
  "& :where(h1, h2, h3, h4, h5, h6)": { fontSize: "inherit", fontWeight: "bold" },
  "& blockquote": { borderLeft: "3px solid", borderColor: "border", pl: 3, color: "secondary" },
  "& code": { fontFamily: "monospace", fontSize: "0.9em", bg: "muted", px: 1, borderRadius: "sm" },
  "& pre": { bg: "muted", p: 2, borderRadius: "sm", overflowX: "auto", "& code": { p: 0 } },
  "& a": { color: "accent" },
};
