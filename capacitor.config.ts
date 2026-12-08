import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'work.westerweel.attago',
  appName: 'Attago',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0B0C0A',
    allowMixedContent: false,
  },
};

export default config;
