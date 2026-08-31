import { useState } from "react";
import { Box, Typography, Chip, TextField, Collapse } from "@mui/material";
import ChevronRightBorderFilledIcon from "@/assets/icons/ChevronRightBorderFilled.svg";
import { EMAIL_TOKENS, EMAIL_TOKEN_CATEGORY_ORDER } from "./emailEditorTokens";

interface EmailTokensPanelProps {
  onInsertToken: (tokenKey: string, sampleValue: string) => void;
}

export default function EmailTokensPanel({ onInsertToken }: EmailTokensPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ Pipeline: true });

  const filteredTokens = EMAIL_TOKENS.filter(
    (t) =>
      t.key.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.label.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const categories = EMAIL_TOKEN_CATEGORY_ORDER.filter((cat) =>
    filteredTokens.some((t) => t.category === cat),
  );

  const toggleCategory = (category: string) => {
    setExpanded((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  return (
    <Box
      data-testid="email-tokens-panel__root"
      sx={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}
    >
      <Box sx={{ p: "var(--spacing-8)" }}>
        <TextField
          placeholder="Search for Merge Tokens"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          size="small"
          fullWidth
          data-testid="email-tokens-panel__search-input"
          sx={{
            "& .MuiOutlinedInput-root": {
              fontFamily: "var(--font-family)",
              fontSize: "var(--font-size-5)",
              height: "var(--spacing-32)",
              backgroundColor: "var(--background-paper-main)",
              borderRadius: "var(--border-radius-98)",
              "& fieldset": { borderColor: "var(--border-neutral-soft)" },
              "&:hover fieldset": { borderColor: "var(--border-neutral-soft)" },
              "&.Mui-focused fieldset": { borderColor: "var(--border-primary-soft)" },
            },
            "& .MuiInputBase-input::placeholder": {
              color: "var(--text-primary-soft)",
              opacity: 1,
            },
          }}
        />
      </Box>
      <Box sx={{ flex: 1, overflow: "auto", px: "var(--spacing-4)", pb: "var(--spacing-72)" }}>
        {categories.length === 0 ? (
          <Box sx={{ p: "var(--spacing-12)", textAlign: "center" }}>
            <Typography
              className="font-style-9"
              sx={{ color: "var(--text-neutral-main)" }}
              data-testid="email-tokens-panel__empty-message"
            >
              No tokens match your search.
            </Typography>
          </Box>
        ) : (
          categories.map((category) => {
            const categoryTokens = filteredTokens.filter((t) => t.category === category);
            return (
              <Box key={category} sx={{ mb: "var(--spacing-2)" }}>
                <Box
                  onClick={() => toggleCategory(category)}
                  data-testid={`email-tokens-panel__category-${category.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    cursor: "pointer",
                    py: "var(--spacing-4)",
                    px: "var(--spacing-4)",
                    borderRadius: "var(--border-radius-8)",
                    "&:hover": { backgroundColor: "var(--action-primary-hovered)" },
                  }}
                >
                  <Box
                    sx={{
                      mr: "var(--spacing-4)",
                      display: "flex",
                      alignItems: "center",
                      transform: expanded[category] ? "rotate(90deg)" : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                    }}
                  >
                    <Box
                      component="span"
                      sx={{
                        display: "inline-block",
                        width: "var(--spacing-16)",
                        height: "var(--spacing-16)",
                        backgroundColor: "var(--icon-neutral-hard)",
                        mask: `url("${ChevronRightBorderFilledIcon}") no-repeat center`,
                        maskSize: "contain",
                        WebkitMask: `url("${ChevronRightBorderFilledIcon}") no-repeat center`,
                        WebkitMaskSize: "contain",
                        flexShrink: 0,
                      }}
                    />
                  </Box>
                  <Typography
                    className="font-style-10"
                    sx={{ color: "var(--text-neutral-hard)" }}
                  >
                    {category}
                  </Typography>
                </Box>

                <Collapse in={!!expanded[category]} timeout="auto">
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: "var(--spacing-4)",
                      pl: "var(--spacing-12)",
                      pr: "var(--spacing-4)",
                      py: "var(--spacing-2)",
                    }}
                  >
                    {categoryTokens.map((token) => (
                      <Chip
                        key={token.key}
                        label={`[[${token.key}]]`}
                        onClick={() => onInsertToken(token.key, token.sample)}
                        data-testid={`email-tokens-panel__token-${token.key}`}
                        className="font-style-8"
                        sx={{
                          justifyContent: "flex-start",
                          height: "auto",
                          py: "var(--spacing-4)",
                          px: "var(--spacing-8)",
                          color: "var(--text-primary-hard)",
                          backgroundColor: "var(--background-paper-main)",
                          border: "var(--stroke-1) solid var(--border-neutral-soft)",
                          borderRadius: "var(--border-radius-24)",
                          cursor: "pointer",
                          "&:hover": {
                            backgroundColor: "var(--action-primary-hovered)",
                            borderColor: "var(--border-primary-subtle)",
                          },
                          "& .MuiChip-label": {
                            padding: 0,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            maxWidth: "200px",
                          },
                        }}
                      />
                    ))}
                  </Box>
                </Collapse>
              </Box>
            );
          })
        )}
      </Box>
    </Box>
  );
}
