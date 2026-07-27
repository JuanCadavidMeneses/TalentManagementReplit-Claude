import { useState } from "react";
import {
  Box,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  Typography,
  Button,
} from "@mui/material";
import AIFilledIcon from "@/assets/icons/AIFilled.svg";
import CloseFilledIcon from "@/assets/icons/CloseFilled.svg";
import DeleteBorderFilledIcon from "@/assets/icons/DeleteBorderFilled.svg";
import AIRewriteBorderFilledIcon from "@/assets/icons/AIRewriteBorderFilled.svg";
import AIShortenTextEmoji from "@/assets/emojis/AIShortenTextEmoji.png";
import AIExpandTextEmoji from "@/assets/emojis/AIExpandTextEmoji.png";
import AIProfessionalTextEmoji from "@/assets/emojis/AIProfessionalTextEmoji.png";
import AICasualTextEmoji from "@/assets/emojis/AICasualTextEmoji.png";
import AIPersuasiveTextEmoji from "@/assets/emojis/AIPersuasiveTextEmoji.png";
import AIFriendlyTextEmoji from "@/assets/emojis/AIFriendlyTextEmoji.png";
import AITechnicalTextEmoji from "@/assets/emojis/AITechnicalTextEmoji.png";
import AIPolishForClarityTextEmoji from "@/assets/emojis/AIPolishForClarityTextEmoji.png";

const AI_EMOJI_MAP: Record<string, string> = {
  shorten: AIShortenTextEmoji,
  expand: AIExpandTextEmoji,
  professional: AIProfessionalTextEmoji,
  casual: AICasualTextEmoji,
  persuasive: AIPersuasiveTextEmoji,
  friendly: AIFriendlyTextEmoji,
  technical: AITechnicalTextEmoji,
  polish: AIPolishForClarityTextEmoji,
};

function replaceTextNodes(html: string, replacer: (text: string) => string): string {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const original = node.textContent || "";
      if (original.trim().length > 0) {
        node.textContent = replacer(original);
      }
    } else {
      node.childNodes.forEach(walk);
    }
  };
  walk(tmp);
  return tmp.innerHTML;
}

function extractPlainText(html: string): string {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return (tmp.textContent || "").trim();
}

function generateVariant(selectedHtml: string, style: string): string {
  const html = selectedHtml.trim();
  if (!html) return html;

  switch (style) {
    case "shorten": {
      const tmp = document.createElement("div");
      tmp.innerHTML = html;
      const blocks = Array.from(tmp.querySelectorAll("p, li, div, h1, h2, h3, h4, h5, h6"));
      if (blocks.length > 1) {
        const half = Math.max(1, Math.ceil(blocks.length / 2));
        blocks.slice(half).forEach((el) => el.remove());
        return tmp.innerHTML;
      }
      return html;
    }
    case "expand": {
      return `${html}<p style="margin-top:8px">It is important to note that the above applies to all relevant parties and should be observed at all times to ensure compliance, consistency, and operational alignment across the organization.</p>`;
    }
    case "professional": {
      return replaceTextNodes(html, (t) =>
        t
          .replace(/\bplease\b/gi, "kindly")
          .replace(/\bmust\b/gi, "are required to")
          .replace(/\bshould\b/gi, "are expected to")
          .replace(/\bneed to\b/gi, "are obligated to")
          .replace(/\bcan\b/gi, "may")
      );
    }
    case "casual": {
      return replaceTextNodes(html, (t) =>
        t
          .replace(/\bkindly\b/gi, "please")
          .replace(/\bare required to\b/gi, "need to")
          .replace(/\bare expected to\b/gi, "should")
          .replace(/\bare obligated to\b/gi, "need to")
          .replace(/\bpursuant to\b/gi, "based on")
          .replace(/\bhereby\b/gi, "")
          .replace(/\baforementioned\b/gi, "these")
      );
    }
    case "persuasive": {
      const plainFirst = extractPlainText(html).charAt(0).toLowerCase();
      const firstChar = extractPlainText(html).charAt(0);
      const opener = `<p><em>We believe this is essential for our collective success:</em></p>`;
      if (firstChar === firstChar.toUpperCase() && firstChar !== firstChar.toLowerCase()) {
        const lowered = replaceTextNodes(html, (t) => {
          const idx = t.search(/[A-Z]/);
          if (idx === 0) return t.charAt(0).toLowerCase() + t.slice(1);
          return t;
        });
        return `${opener}${lowered}`;
      }
      return `${opener}${html}`;
    }
    case "friendly": {
      return replaceTextNodes(html, (t) =>
        t
          .replace(/\bDear\b/g, "Hello")
          .replace(/\bSincerely\b/g, "Warm regards")
          .replace(/\bRespectfully\b/g, "Best")
      );
    }
    case "technical": {
      return replaceTextNodes(html, (t) =>
        t.replace(/([.!?])\s+/g, "$1 [Ref: applicable policy] ")
      );
    }
    case "polish":
    case "rephrase":
    default: {
      return html;
    }
  }
}

const AI_OPTIONS = [
  { id: "shorten", label: "Shorten" },
  { id: "expand", label: "Expand" },
  { id: "professional", label: "Professional" },
  { id: "casual", label: "Casual" },
  { id: "persuasive", label: "Persuasive" },
  { id: "friendly", label: "Friendly" },
  { id: "technical", label: "Technical" },
  { id: "polish", label: "Polish for clarity" },
];

interface GeneratedText {
  type: string;
  label: string;
  text: string;
}

interface AIButtonProps {
  disabled?: boolean;
  tooltipTitle?: string;
  onAccept: (text: string) => void;
  onOpen?: () => void;
  hasContent: boolean;
  selectedHtml?: string;
}

const getOptionLabel = (optionId: string): string => {
  const option = AI_OPTIONS.find((opt) => opt.id === optionId);
  return option?.label || optionId;
};

export function AIButton({
  disabled = false,
  tooltipTitle = "Rephrase with AI",
  onAccept,
  onOpen,
  hasContent,
  selectedHtml = "",
}: AIButtonProps) {
  const [modalAnchor, setModalAnchor] = useState<HTMLElement | null>(null);
  const [generatedTexts, setGeneratedTexts] = useState<GeneratedText[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [optionsMenuAnchor, setOptionsMenuAnchor] =
    useState<HTMLElement | null>(null);

  const hasSelection = selectedHtml.trim().length > 0;

  const handleButtonClick = (e: React.MouseEvent<HTMLElement>) => {
    if (!hasSelection) return;
    e.stopPropagation();
    onOpen?.();
    setModalAnchor(e.currentTarget);
    const variant = generateVariant(selectedHtml, "polish");
    setGeneratedTexts([
      {
        type: "polish",
        label: getOptionLabel("polish"),
        text: variant,
      },
    ]);
    setSelectedIndex(0);
  };

  const MAX_OPTIONS = 3;

  const handleOptionSelect = (optionKey: string) => {
    if (generatedTexts.length >= MAX_OPTIONS) {
      setOptionsMenuAnchor(null);
      return;
    }
    const variant = generateVariant(selectedHtml, optionKey);
    if (variant) {
      setGeneratedTexts((prev) => [
        ...prev,
        {
          type: optionKey,
          label: getOptionLabel(optionKey),
          text: variant,
        },
      ]);
      setSelectedIndex(generatedTexts.length);
    }
    setOptionsMenuAnchor(null);
  };

  const handleRemoveOption = (index: number) => {
    setGeneratedTexts((prev) => prev.filter((_, i) => i !== index));
    if (selectedIndex >= index && selectedIndex > 0) {
      setSelectedIndex(selectedIndex - 1);
    }
  };

  const handleInsert = () => {
    const selected = generatedTexts[selectedIndex];
    if (selected) {
      onAccept(selected.text);
      handleClose();
    }
  };

  const handleClose = () => {
    setModalAnchor(null);
    setOptionsMenuAnchor(null);
    setGeneratedTexts([]);
    setSelectedIndex(0);
  };

  return (
    <>
      <Tooltip title={hasSelection ? tooltipTitle : "Select text to rephrase with AI"} arrow>
        <span style={{ display: "inline-flex" }}>
          <IconButton
            size="small"
            onClick={handleButtonClick}
            disabled={disabled || !hasSelection}
            sx={{
              p: "var(--spacing-4)",
              borderRadius: "var(--border-radius-98)",
              "&:hover": {
                bgcolor: "var(--background-primary-subtle)",
              },
            }}
          >
            <Box
              sx={{
                width: "var(--spacing-24)",
                height: "var(--spacing-24)",
                background: disabled || !hasSelection
                  ? "var(--text-disabled)"
                  : "linear-gradient(135deg, var(--text-extended-red-main) 0%, var(--text-extended-blue-main) 100%)",
                mask: `url("${AIFilledIcon}") no-repeat center`,
                maskSize: "contain",
                WebkitMask: `url("${AIFilledIcon}") no-repeat center`,
                WebkitMaskSize: "contain",
              }}
            />
          </IconButton>
        </span>
      </Tooltip>

      <Menu
        anchorEl={modalAnchor}
        open={Boolean(modalAnchor)}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
        slotProps={{
          list: {
            sx: { p: 0 },
          },
        }}
        PaperProps={{
          sx: {
            mt: "var(--spacing-2)",
            borderRadius: "var(--border-radius-8)",
            boxShadow: "var(--shadow-3)",
            minWidth: "50rem",
            maxWidth: "53.125rem",
            maxHeight: "70vh",
            overflow: "auto",
            p: "var(--spacing-24)",
            background: "var(--background-paper-main)",
            position: "relative",
            border: "1px solid transparent",
            backgroundClip: "padding-box",
            "&::before": {
              content: '""',
              position: "absolute",
              inset: 0,
              borderRadius: "inherit",
              padding: "1px",
              background: "linear-gradient(135deg, var(--text-extended-red-main) 0%, var(--text-extended-blue-main) 100%)",
              WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
              WebkitMaskComposite: "xor",
              maskComposite: "exclude",
              pointerEvents: "none",
            },
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: "var(--spacing-4)",
          }}
        >
          <Typography
            className="font-style-12"
            sx={{ color: "var(--text-primary-main)" }}
          >
            AI Assistant
          </Typography>
          <IconButton
            size="medium"
            onClick={handleClose}
            sx={{
              borderRadius: "var(--border-radius-98)",
              bgcolor: "transparent",
              "&:hover": {
                bgcolor: "transparent",
              },
              color: "var(--icon-primary-main)",
            }}
          >
            <Box
              component="img"
              src={CloseFilledIcon}
              alt="Close"
              sx={{ width: "var(--spacing-24)", height: "var(--spacing-24)" }}
            />
          </IconButton>
        </Box>

        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--spacing-4)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--spacing-4)",
            }}
          >
          {generatedTexts.map((item, index) => (
            <Box
              key={index}
              onClick={() => setSelectedIndex(index)}
              sx={{
                position: "relative",
                p: "var(--spacing-8)",
                borderRadius: "var(--border-radius-8)",
                bgcolor: selectedIndex === index ? "var(--action-primary-hovered-surface)" : "transparent",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
                <Typography
                  className="font-style-10"
                  sx={{
                    color: "var(--text-primary-main)",
                    mb: "var(--spacing-4)",
                  }}
                >
                  {item.label}
                </Typography>
                <Box
                  className="font-style-11"
                  sx={{
                    color: "var(--text-neutral-main)",
                    lineHeight: 1.5,
                    pr: generatedTexts.length > 1 ? "var(--spacing-40)" : 0,
                    '& p': {
                      margin: 0,
                      mb: 'var(--spacing-4)',
                    },
                    '& p:last-child': {
                      mb: 0,
                    },
                    '& strong': {
                      fontWeight: 'var(--font-weight-semi-bold)',
                    },
                  }}
                  dangerouslySetInnerHTML={{ __html: item.text }}
                />
                {generatedTexts.length > 1 && (
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveOption(index);
                    }}
                    sx={{
                      position: "absolute",
                      top: "var(--spacing-2)",
                      right: "var(--spacing-2)",
                      p: "var(--spacing-2)",
                      "&:hover": {
                        bgcolor: "var(--background-neutral-soft)",
                      },
                    }}
                  >
                    <Box
                      component="img"
                      src={DeleteBorderFilledIcon}
                      alt="Remove"
                      sx={{ width: "var(--spacing-12)", height: "var(--spacing-12)" }}
                    />
                  </IconButton>
                )}
                {selectedIndex === index && (
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      gap: "var(--spacing-4)",
                      mt: "var(--spacing-8)",
                      pt: "var(--spacing-8)",
                      borderTop: "var(--stroke-1) solid var(--border-neutral-soft)",
                    }}
                  >
                    <Button
                      size="medium"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInsert();
                      }}
                      className="font-style-9"
                      sx={{
                        color: "var(--text-softer)",
                        background:
                          "linear-gradient(90deg, var(--text-extended-red-main) 0%, var(--text-extended-blue-main) 100%)",
                        textTransform: "none",
                        px: "var(--spacing-24)",
                        borderRadius: "var(--border-radius-98)",
                        minWidth: "auto",
                        "&:hover": {
                          background:
                            "linear-gradient(90deg, var(--text-extended-red-main) 0%, var(--text-extended-blue-main) 100%)",
                        },
                      }}
                    >
                      Insert
                    </Button>
                    {generatedTexts.length < MAX_OPTIONS && (
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOptionsMenuAnchor(e.currentTarget);
                        }}
                        sx={{
                          p: "var(--spacing-2)",
                          borderRadius: "var(--border-radius-98)",
                          "&:hover": {
                            bgcolor: "var(--background-primary-subtle)",
                          },
                        }}
                      >
                        <Box
                          component="img"
                          src={AIRewriteBorderFilledIcon}
                          alt="Add"
                          sx={{ width: 20, height: 20 }}
                        />
                      </IconButton>
                    )}
                  </Box>
                )}
            </Box>
          ))}
          </Box>

          <Menu
            anchorEl={optionsMenuAnchor}
            open={Boolean(optionsMenuAnchor)}
            onClose={() => setOptionsMenuAnchor(null)}
            anchorOrigin={{
              vertical: "top",
              horizontal: "right",
            }}
            transformOrigin={{
              vertical: "bottom",
              horizontal: "right",
            }}
            PaperProps={{
              sx: {
                borderRadius: "var(--border-radius-8)",
                boxShadow: "var(--shadow-2)",
                border: "var(--stroke-1) solid var(--border-neutral-soft)",
                minWidth: "var(--spacing-40)",
              },
            }}
          >
            {AI_OPTIONS.map((option) => (
              <MenuItem
                key={option.id}
                onClick={() => handleOptionSelect(option.id)}
                className="font-style-11"
                sx={{
                  py: "var(--spacing-4)",
                  px: "var(--spacing-8)",
                  color: "var(--text-neutral-main)",
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-12)",
                  "&:hover": {
                    bgcolor: "var(--background-neutral-subtle)",
                  },
                }}
              >
                <Box
                  component="img"
                  src={AI_EMOJI_MAP[option.id]}
                  alt=""
                  sx={{ width: "var(--spacing-16)", height: "var(--spacing-16)", flexShrink: 0 }}
                />
                {option.label}
              </MenuItem>
            ))}
          </Menu>
        </Box>
      </Menu>
    </>
  );
}

export default AIButton;
