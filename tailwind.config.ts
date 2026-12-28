
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        avs: {
          navy: "#123b65",
          blue: "#1e5b91",
          background: "#f3f5f8",
        },
      },
    },
  },
  plugins: [],
};

export default config;
