import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#0B0F19",
        card: "#131A2A",
        line: "#1E293B",
        brand: {
          purple: "#8B5CF6",
          emerald: "#10B981",
          amber: "#F59E0B",
          sky: "#38BDF8",
        },
      },
      fontFamily: {
        sans: [
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "Apple SD Gothic Neo",
          "Noto Sans KR",
          "Malgun Gothic",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "Pretendard",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      keyframes: {
        "warn-pulse": {
          "0%, 100%": { opacity: "0.35", boxShadow: "0 0 0 0 rgba(245,158,11,0.0)" },
          "50%": { opacity: "1", boxShadow: "0 0 0 4px rgba(245,158,11,0.10)" },
        },
        "breathe-char": {
          "0%, 100%": { transform: "translateY(0) scale(1)" },
          "50%": { transform: "translateY(-1px) scale(1.018)" },
        },
        "blink-eye": {
          "0%, 92%, 100%": { transform: "scaleY(1)" },
          "95%, 97%": { transform: "scaleY(0.08)" },
        },
        "sheet-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "none" },
        },
      },
      animation: {
        "warn-pulse": "warn-pulse 2.4s ease-in-out infinite",
        "breathe-char": "breathe-char 5.5s ease-in-out infinite",
        "blink-eye": "blink-eye 6.2s ease-in-out infinite",
        "sheet-up": "sheet-up 0.32s cubic-bezier(0.2,0.9,0.3,1) both",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(139,92,246,0.18), 0 18px 40px -24px rgba(139,92,246,0.65)",
        card: "0 24px 60px -40px rgba(2,6,23,0.9)",
      },
    },
  },
  plugins: [],
};

export default config;
