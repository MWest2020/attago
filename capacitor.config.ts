// Capacitor wraps the web build (dist/) into the Android app in android/ (docs/how-to/release.md).
// This is what CI builds into the APK; the Gradle project in app/ at the repository root is
// AI Studio's own template and is not used by the pipeline (AGENTS.md).
// Signing is never configured here: release signing comes from environment variables.
const config = {
  appId: 'work.westerweel.attago',
  appName: 'Attago',
  webDir: 'dist',
  // the app's dark background behind the WebView while it loads, instead of a white flash
  backgroundColor: '#0B0C0A',
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    // light status and navigation bar icons over the app's dark background
    SystemBars: { style: 'DARK' },
  },
};

export default config;
