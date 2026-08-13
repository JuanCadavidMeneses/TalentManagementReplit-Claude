import { Component, ReactNode, useEffect, useMemo, useState } from "react";
import { Box, CircularProgress, IconButton, Typography } from "@mui/material";
import DocViewer, { DocViewerRenderers } from "react-doc-viewer";
import { Document, Page, pdfjs } from "react-pdf";
// @ts-ignore - Vite ?url asset import of the pdfjs worker bundled inside react-pdf
import pdfWorkerUrl from "react-pdf/dist/pdf.worker.entry.js?url";
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
// pdfjs 4.x internally calls Promise.withResolvers(), which is missing in older
// Safari (<17.4) and Firefox (<121) — the root cause of the PDF rendering for
// some users but silently blanking for others. Polyfill it so pdfjs loads in
// every modern browser.
if (typeof (Promise as any).withResolvers !== "function") {
  (Promise as any).withResolvers = function withResolvers<T>() {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}
import DownloadBorderFilledIcon from "@/assets/icons/DownloadBorderFilled.svg";
import CloseBorderFilledIcon from "@/assets/icons/CloseBorderFilled.svg";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import VideocamOutlinedIcon from "@mui/icons-material/VideocamOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import ZoomInOutlinedIcon from "@mui/icons-material/ZoomInOutlined";
import ZoomOutOutlinedIcon from "@mui/icons-material/ZoomOutOutlined";
import { getFileExtension, isImageFile, isPdfFile, formatFileSize } from "@/lib/utils";

export interface AttachmentFile {
  name: string;
  url: string;
  type?: string;
  size: number;
  thumbnail?: string;
}

const iconMask = (src: string, size = "var(--spacing-20)") => ({
  width: size,
  height: size,
  backgroundColor: "var(--background-paper-main)",
  mask: `url("${src}") no-repeat center`,
  WebkitMask: `url("${src}") no-repeat center`,
  maskSize: "contain",
  WebkitMaskSize: "contain"
});

const DOC_VIEWER_EXTENSIONS = new Set(["pdf", "png", "jpg", "jpeg", "bmp", "tiff", "tif", "txt", "htm", "html", "msg", "doc", "docx", "xls", "xlsx", "ppt", "pptx"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "ogg", "mov", "m4v"]);

const PDF_MIN_SCALE = 0.5;
const PDF_MAX_SCALE = 3;
const PDF_SCALE_STEP = 0.25;

class DocViewerErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

interface PdfDocumentViewProps {
  url: string;
  scale: number;
  onFailed: () => void;
}
function PdfDocumentView({ url, scale, onFailed }: PdfDocumentViewProps) {
  const [numPages, setNumPages] = useState(0);
  return <Document data-testid="doc-viewer-full-screen__pdf-document" file={url} onLoadSuccess={({ numPages: n }) => setNumPages(n)} onLoadError={onFailed} onSourceError={onFailed} loading={<Box data-testid="doc-viewer-full-screen__pdf-loading" sx={{
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "var(--spacing-12)",
    py: "var(--spacing-48)"
  }}>
        <CircularProgress size={24} sx={{ color: "var(--icon-primary-main)" }} />
        <Typography className="font-style-9" sx={{ color: "var(--text-neutral-main)" }}>
          Loading PDF…
        </Typography>
      </Box>} error={<Box sx={{ display: "none" }} />}>
      {Array.from({ length: numPages }, (_, index) => <Box key={index} data-testid={`doc-viewer-full-screen__pdf-page-${index}`} sx={{
      display: "flex",
      justifyContent: "center",
      mb: "var(--spacing-16)",
      "& .react-pdf__Page": {
        boxShadow: "var(--shadow-4)",
        borderRadius: "var(--border-radius-4)",
        overflow: "hidden"
      },
      "& .react-pdf__Page__canvas": {
        maxWidth: "100%",
        height: "auto !important"
      }
    }}>
          <Page pageNumber={index + 1} scale={scale} renderTextLayer={false} renderAnnotationLayer={false} />
        </Box>)}
    </Document>;
}

interface DocViewerFullScreenProps {
  attachment: AttachmentFile;
  onClose: () => void;
  hideCloseButton?: boolean;
}
export function DocViewerFullScreen({
  attachment,
  onClose,
  hideCloseButton = false
}: DocViewerFullScreenProps) {
  const fileUrl = attachment.url || attachment.thumbnail;
  const fileName = attachment.name;
  const hasData = !!fileUrl;
  const nameExtension = getFileExtension(fileName).toLowerCase();
  const urlExtension = fileUrl ? getFileExtension(fileUrl.split("?")[0].split("#")[0]).toLowerCase() : "";
  const extension = nameExtension || urlExtension;
  const mimeType = attachment.type || "";
  const isImage = isImageFile(fileName) || isImageFile(`f.${extension}`) || mimeType.startsWith("image/");
  const isPdf = isPdfFile(fileName) || extension === "pdf" || mimeType === "application/pdf";
  const isVideo = VIDEO_EXTENSIONS.has(extension) || mimeType.startsWith("video/");
  const isDocViewerSupported = DOC_VIEWER_EXTENSIONS.has(extension);
  const absoluteUrl = useMemo(() => {
    if (!fileUrl) return "";
    try {
      return new URL(fileUrl, window.location.origin).href;
    } catch {
      return fileUrl;
    }
  }, [fileUrl]);
  const documents = useMemo(() => absoluteUrl ? [{
    uri: absoluteUrl,
    fileType: extension
  }] : [], [absoluteUrl, extension]);
  const [pdfScale, setPdfScale] = useState(1);
  const [pdfFailed, setPdfFailed] = useState(false);
  useEffect(() => {
    setPdfScale(1);
    setPdfFailed(false);
  }, [absoluteUrl]);
  const showPdf = hasData && isPdf;
  const showPdfControls = showPdf && !pdfFailed;
  const handleDownload = () => {
    if (!fileUrl) return;
    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  return <Box data-testid="doc-viewer-full-screen__overlay" sx={{
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "var(--background-paper-soft)",
    zIndex: 1400,
    display: "flex",
    flexDirection: "column"
  }}>
      <Box data-testid="doc-viewer-full-screen__header" sx={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      px: "var(--spacing-24)",
      py: "var(--spacing-12)",
      backgroundColor: "var(--background-primary-main)",
      flexShrink: 0,
      borderBottom: "var(--stroke-1) solid var(--border-primary-hard)"
    }}>
        <Box data-testid="doc-viewer-full-screen__file-info" sx={{
        display: "flex",
        alignItems: "center",
        gap: "var(--spacing-12)",
        minWidth: 0,
        flex: 1
      }}>
          {isPdf ? <PictureAsPdfIcon className="font-style-15" sx={{
          color: "var(--text-softer)",
          flexShrink: 0
        }} /> : isImage ? <ImageOutlinedIcon className="font-style-15" sx={{
          color: "var(--text-softer)",
          flexShrink: 0
        }} /> : isVideo ? <VideocamOutlinedIcon className="font-style-15" sx={{
          color: "var(--text-softer)",
          flexShrink: 0
        }} /> : <InsertDriveFileOutlinedIcon className="font-style-15" sx={{
          color: "var(--text-softer)",
          flexShrink: 0
        }} />}
          <Typography data-testid="doc-viewer-full-screen__file-name" className="font-style-12" sx={{
          color: "var(--text-softer)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap"
        }}>
            {fileName}
          </Typography>
          {attachment.size > 0 && <Typography data-testid="doc-viewer-full-screen__file-size" className="font-style-9" sx={{
          color: "var(--text-primary-soft)",
          flexShrink: 0
        }}>
              {formatFileSize(attachment.size)}
            </Typography>}
        </Box>

        <Box data-testid="doc-viewer-full-screen__actions" sx={{
        display: "flex",
        alignItems: "center",
        gap: "var(--spacing-4)",
        flexShrink: 0
      }}>
          {showPdfControls && <IconButton data-testid="doc-viewer-full-screen__zoom-out-button" size="small" onClick={() => setPdfScale(s => Math.max(PDF_MIN_SCALE, +(s - PDF_SCALE_STEP).toFixed(2)))} disabled={pdfScale <= PDF_MIN_SCALE} sx={{
          p: "var(--spacing-4)",
          color: "var(--text-softer)",
          "&.Mui-disabled": {
            color: "var(--text-primary-soft)"
          },
          "&:hover": {
            backgroundColor: "var(--action-primary-focused)"
          }
        }} title="Zoom out">
              <ZoomOutOutlinedIcon sx={{ fontSize: "var(--spacing-20)" }} />
            </IconButton>}

          {showPdfControls && <IconButton data-testid="doc-viewer-full-screen__zoom-in-button" size="small" onClick={() => setPdfScale(s => Math.min(PDF_MAX_SCALE, +(s + PDF_SCALE_STEP).toFixed(2)))} disabled={pdfScale >= PDF_MAX_SCALE} sx={{
          p: "var(--spacing-4)",
          color: "var(--text-softer)",
          "&.Mui-disabled": {
            color: "var(--text-primary-soft)"
          },
          "&:hover": {
            backgroundColor: "var(--action-primary-focused)"
          }
        }} title="Zoom in">
              <ZoomInOutlinedIcon sx={{ fontSize: "var(--spacing-20)" }} />
            </IconButton>}

          {hasData && <IconButton data-testid="doc-viewer-full-screen__download-button" size="small" onClick={handleDownload} sx={{
          p: "var(--spacing-4)",
          "&:hover": {
            backgroundColor: "var(--action-primary-focused)"
          }
        }} title="Download">
              <Box sx={iconMask(DownloadBorderFilledIcon, "var(--spacing-20)")} />
            </IconButton>}

          {!hideCloseButton && <IconButton data-testid="doc-viewer-full-screen__close-button" size="small" onClick={onClose} sx={{
          p: "var(--spacing-4)",
          "&:hover": {
            backgroundColor: "var(--action-primary-focused)"
          }
        }} title="Close">
              <Box sx={iconMask(CloseBorderFilledIcon, "var(--spacing-20)")} />
            </IconButton>}
        </Box>
      </Box>

      <Box data-testid="doc-viewer-full-screen__body" sx={{
      flex: 1,
      minHeight: 0,
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      scrollbarWidth: "thin",
      scrollbarColor: "var(--border-neutral-soft) transparent",
      "& #react-doc-viewer": {
        flex: 1,
        minHeight: 0,
        width: "100%",
        backgroundColor: "transparent"
      },
      "& #proxy-renderer, & #pdf-renderer, & #image-renderer, & #txt-renderer, & #html-renderer, & #msdoc-renderer, & #tiff-renderer": {
        flex: 1,
        minHeight: 0,
        overflow: "auto"
      },
      "& #image-renderer": {
        backgroundImage: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      },
      "& #pdf-controls": {
        zIndex: 5
      }
    }}>
        {hasData && isVideo ? <Box data-testid="doc-viewer-full-screen__video-wrapper" sx={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: "var(--spacing-24)"
      }}>
            <Box component="video" data-testid="doc-viewer-full-screen__video" controls autoPlay poster={attachment.thumbnail || undefined} src={fileUrl} sx={{
          maxWidth: "100%",
          maxHeight: "100%",
          borderRadius: "var(--border-radius-8)"
        }} />
          </Box> : showPdf ? pdfFailed ? <Box data-testid="doc-viewer-full-screen__pdf-fallback" sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "var(--spacing-16)",
        flex: 1,
        p: "var(--spacing-24)",
        textAlign: "center"
      }}>
            <Box sx={{
          width: "var(--spacing-96)",
          height: "var(--spacing-96)",
          borderRadius: "var(--border-radius-16)",
          backgroundColor: "var(--background-extended-red-soft)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}>
              <PictureAsPdfIcon className="font-style-25" sx={{ color: "var(--icon-extended-red-main)" }} />
            </Box>
            <Typography data-testid="doc-viewer-full-screen__pdf-fallback-name" className="font-style-14" sx={{
          color: "var(--text-primary-main)"
        }}>{fileName}</Typography>
            <Typography data-testid="doc-viewer-full-screen__pdf-fallback-message" className="font-style-9" sx={{
          color: "var(--text-neutral-main)"
        }}>
              Unable to display PDF. Please download to view.
            </Typography>
            <Box component="a" data-testid="doc-viewer-full-screen__pdf-fallback-download" href={fileUrl} download={fileName} target="_blank" rel="noopener noreferrer" className="font-style-10" sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: "var(--spacing-8)",
          px: "var(--spacing-16)",
          py: "var(--spacing-8)",
          borderRadius: "var(--border-radius-8)",
          backgroundColor: "var(--background-primary-main)",
          color: "var(--text-softer)",
          textDecoration: "none",
          cursor: "pointer",
          "&:hover": {
            backgroundColor: "var(--action-primary-focused)"
          }
        }}>
              <Box sx={iconMask(DownloadBorderFilledIcon, "var(--spacing-20)")} />
              Download to view
            </Box>
          </Box> : <Box data-testid="doc-viewer-full-screen__pdf-wrapper" sx={{
        flex: 1,
        minHeight: 0,
        overflow: "auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        p: "var(--spacing-24)"
      }}>
            <PdfDocumentView key={absoluteUrl} url={absoluteUrl} scale={pdfScale} onFailed={() => setPdfFailed(true)} />
          </Box> : hasData && isDocViewerSupported ? <DocViewerErrorBoundary fallback={<Box data-testid="doc-viewer-full-screen__error" sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "var(--spacing-16)",
        flex: 1
      }}>
            <Box sx={{
          width: "var(--spacing-96)",
          height: "var(--spacing-96)",
          borderRadius: "var(--border-radius-16)",
          backgroundColor: "var(--background-neutral-soft)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}>
              <InsertDriveFileOutlinedIcon className="font-style-25" sx={{
            color: "var(--icon-neutral-main)"
          }} />
            </Box>
            <Typography data-testid="doc-viewer-full-screen__error-name" className="font-style-14" sx={{
          color: "var(--text-primary-main)"
        }}>{fileName}</Typography>
            <Typography className="font-style-9" sx={{
          color: "var(--text-neutral-main)"
        }}>
              Preview failed to load
            </Typography>
            <Box component="a" data-testid="doc-viewer-full-screen__error-download-link" href={fileUrl} download={fileName} target="_blank" rel="noopener noreferrer" className="font-style-9" sx={{
          color: "var(--text-secondary-main)",
          textDecoration: "underline",
          cursor: "pointer",
          "&:hover": {
            color: "var(--text-secondary-hard)"
          }
        }}>
              Download {fileName}
            </Box>
          </Box>}><DocViewer documents={documents} pluginRenderers={DocViewerRenderers} config={{
        header: {
          disableHeader: true,
          disableFileName: true,
          retainURLParams: false
        }
      }} theme={{
        primary: "var(--background-primary-main)",
        secondary: "var(--background-paper-soft)",
        tertiary: "var(--background-neutral-soft)",
        text_primary: "var(--text-softer)",
        text_secondary: "var(--text-primary-main)",
        text_tertiary: "var(--text-softer)",
        disableThemeScrollbar: false
      }} style={{
        width: "100%",
        height: "100%"
      }} /></DocViewerErrorBoundary> : hasData && isImage ? <Box data-testid="doc-viewer-full-screen__image-wrapper" sx={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: "var(--spacing-24)"
      }}>
            <Box component="img" data-testid="doc-viewer-full-screen__image" src={fileUrl} alt={fileName} sx={{
          maxWidth: "95%",
          maxHeight: "95%",
          objectFit: "contain",
          borderRadius: "var(--border-radius-8)"
        }} />
          </Box> : hasData ? <Box data-testid="doc-viewer-full-screen__unsupported" sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "var(--spacing-16)",
        flex: 1
      }}>
            <Box sx={{
          width: "var(--spacing-96)",
          height: "var(--spacing-96)",
          borderRadius: "var(--border-radius-16)",
          backgroundColor: "var(--background-neutral-soft)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}>
              <InsertDriveFileOutlinedIcon className="font-style-25" sx={{
            color: "var(--icon-neutral-main)"
          }} />
            </Box>
            <Typography data-testid="doc-viewer-full-screen__unsupported-name" className="font-style-14" sx={{
          color: "var(--text-primary-main)"
        }}>{fileName}</Typography>
            <Typography className="font-style-9" sx={{
          color: "var(--text-neutral-main)"
        }}>
              .{extension} file
            </Typography>
            <Box component="a" data-testid="doc-viewer-full-screen__download-link" href={fileUrl} download={fileName} target="_blank" rel="noopener noreferrer" className="font-style-9" sx={{
          color: "var(--text-secondary-main)",
          textDecoration: "underline",
          cursor: "pointer",
          "&:hover": {
            color: "var(--text-secondary-hard)"
          }
        }}>
              Download {fileName}
            </Box>
          </Box> : <Box data-testid="doc-viewer-full-screen__no-preview" sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "var(--spacing-16)",
        flex: 1
      }}>
            <Box sx={{
          width: "var(--spacing-96)",
          height: "var(--spacing-96)",
          borderRadius: "var(--border-radius-16)",
          backgroundColor: isPdf ? "var(--background-extended-red-soft)" : isImage ? "var(--background-extended-blue-soft)" : "var(--background-neutral-soft)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}>
              {isPdf ? <PictureAsPdfIcon className="font-style-25" sx={{
            color: "var(--icon-extended-red-main)"
          }} /> : isImage ? <ImageOutlinedIcon className="font-style-25" sx={{
            color: "var(--icon-extended-blue-main)"
          }} /> : <InsertDriveFileOutlinedIcon className="font-style-25" sx={{
            color: "var(--icon-neutral-main)"
          }} />}
            </Box>
            <Typography data-testid="doc-viewer-full-screen__no-preview-name" className="font-style-14" sx={{
          color: "var(--text-primary-main)"
        }}>{fileName}</Typography>
            {attachment.size > 0 && <Typography className="font-style-11" sx={{
          color: "var(--text-neutral-main)"
        }}>{formatFileSize(attachment.size)}</Typography>}
            <Typography className="font-style-9" sx={{
          color: "var(--text-neutral-main)"
        }}>
              No preview available
            </Typography>
          </Box>}
      </Box>
    </Box>;
}
