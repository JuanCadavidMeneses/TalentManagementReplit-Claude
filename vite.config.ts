import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  root: path.resolve(__dirname, "client"),
  plugins: [react()],
  base: "/",
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client/src"),
    },
    dedupe: ["react", "react-dom", "@emotion/react", "@emotion/styled"],
  },
  optimizeDeps: {
    // Pre-bundle ALL third-party deps at startup. HMR is disabled on Replit
    // (hmr: false), so if Vite discovers a dep late and re-optimizes
    // mid-session, the full-reload message never reaches the browser. The page
    // then runs the stale pre-bundle while new imports pull a second copy of
    // React/emotion -> "more than one copy of React" / "emotion already loaded"
    // -> Invalid hook call. Listing every dep here prevents runtime
    // re-optimization entirely.
    include: [
      "react",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-dom",
      "react-dom/client",
      "@emotion/react",
      "@emotion/styled",
      "@mui/material",
      "@mui/material/styles",
      "@mui/icons-material",
      "@mui/x-date-pickers",
      "@mui/x-date-pickers/AdapterDateFns",
      "@mui/x-date-pickers/LocalizationProvider",
      "@mui/x-date-pickers/StaticDatePicker",
      "@mui/x-date-pickers/PickerDay",
      "framer-motion",
      "date-fns",
      "dompurify",
      "react-froala-wysiwyg",
      "froala-editor",
      "froala-editor/js/plugins.pkgd.min.js",
      "html2pdf.js",
      "jszip",
      "react-pdf",
      "react-doc-viewer",
      "@mui/icons-material/PictureAsPdf",
      "@mui/icons-material/ImageOutlined",
      "@mui/icons-material/VideocamOutlined",
      "@mui/icons-material/InsertDriveFileOutlined",
      "@mui/icons-material/ZoomInOutlined",
      "@mui/icons-material/ZoomOutOutlined",
    ],
  },
  build: {
    outDir: path.resolve(__dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    // HMR websocket is attached to the Express HTTP server in
    // server/index.ts (hmr: { server }), so it shares port $PORT and works
    // through Replit's proxy. Do not set `hmr: false` here — that leaves the
    // injected Vite client throwing unhandled WebSocket rejections.
  },
});