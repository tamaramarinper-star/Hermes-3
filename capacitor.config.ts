// Envoltorio nativo opcional (iOS/Android). La app carga la web desplegada en Vercel.
const config = {
  appId: "app.hermes3.citas",
  appName: "Hermes 3",
  webDir: "public",
  server: {
    url: process.env.NEXT_PUBLIC_APP_URL ?? "https://hermes3-rouge.vercel.app",
    cleartext: false,
  },
};

export default config;
