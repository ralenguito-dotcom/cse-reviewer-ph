import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ph.cse.reviewer.app',
  appName: 'CSE Reviewer PH',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#eef1ee'
  },
  plugins: {
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#eef1ee'
    }
  }
};

export default config;
