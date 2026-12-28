const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
  projects: ["chromium", "firefox", "webkit"].map((browserName) => ({
    name: browserName,
    use: { browserName },
  })),
  use: { baseURL: "http://127.0.0.1:4382", reducedMotion: "reduce" },
  webServer: {
    command: "python3 -m http.server 4382 --bind 127.0.0.1 --directory ..",
    url: "http://127.0.0.1:4382",
    stderr: "ignore",
  },
  workers: 2,
  timeout: 25000,
});
