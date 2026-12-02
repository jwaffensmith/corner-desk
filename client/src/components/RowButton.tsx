import type { ReactNode } from "react";
import { Box, Text } from "theme-ui";

interface Props {
  title: ReactNode;
  meta?: ReactNode;
  dimmed?: boolean;
  struck?: boolean;
  onClick: () => void;
}

export function RowButton({ title, meta, dimmed, struck, onClick }: Props) {
  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={(e) => { if (!(e.target as HTMLElement).closest("a")) onClick(); }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        onClick();
      }}
      sx={{
        flex: 1, minWidth: 0, textAlign: "left", p: 1, borderRadius: "sm", cursor: "pointer",
        "&:hover": { bg: "muted" },
        "&:focus-visible": { outline: "2px solid", outlineColor: "accent" },
      }}
    >
      <Box
        sx={{
          whiteSpace: "pre-wrap", overflowWrap: "anywhere",
          color: dimmed ? "secondary" : "text", textDecoration: struck ? "line-through" : "none",
        }}
      >
        {title}
      </Box>
      {meta && <Text as="div" variant="meta">{meta}</Text>}
    </Box>
  );
}
