import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'

export const env = createEnv({
  /*
   * Serverside Environment variables, not available on the client.
   * Will throw if you access these variables on the client.
   */
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']),
    NEXTAUTH_URL: z.string().url().optional(),
    NEXTAUTH_SECRET: z.string().min(1),
    // Server-to-server secret for NextAuth calls to the API. Never expose it
    // with a NEXT_PUBLIC_ prefix: it would be bundled into the browser code.
    API_KEY: z.string().min(1),
    GOOGLE_CLIENT_ID: z.string().min(1),
    GOOGLE_CLIENT_SECRET: z.string().min(1),
    NOTION_DATABASE_ID: z.string().min(1),
    NOTION_TOKEN: z.string().min(1),
    TELEGRAM_BOT_TOKEN: z.string().min(1).optional(),
    TELEGRAM_CHAT_ID: z.string().min(1).optional(),
    TELEGRAM_TECH_CHAT_ID: z.string().min(1).optional(),
    DISCORD_GERAIS_WEBHOOK_URL: z.string().url().optional(),
    DISCORD_PROMOCOES_WEBHOOK_URL: z.string().url().optional(),
    // WhatsApp via self-hosted Evolution Go (shared with bench-promos-v3).
    EVOLUTION_GO_URL: z.string().url().optional(),
    EVOLUTION_GO_INSTANCE_TOKEN: z.string().min(1).optional(),
    WHATSAPP_CHAT_IDS: z.string().min(1).optional(),
    // Chats for posts made from the sale page (mirrors TELEGRAM_TECH_CHAT_ID).
    WHATSAPP_TECH_CHAT_IDS: z.string().min(1).optional(),
    // Optional override for Bench Labs API origin (defaults to NEXT_PUBLIC_API_URL origin).
    BENCH_LABS_API_URL: z.string().url().optional(),
  },
  /*
   * Environment variables available on the client (and server).
   *
   * 💡 You'll get type errors if these are not prefixed with NEXT_PUBLIC_.
   */
  client: {
    NEXT_PUBLIC_APP_URL: z.string().min(1),
    NEXT_PUBLIC_API_URL: z.string().min(1),
    NEXT_PUBLIC_GTAG: z.string().min(1),
    NEXT_PUBLIC_GTM: z.string().min(1),
    NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT: z.string().min(1),
    // Cloudflare Turnstile site key for sign-up and password reset. Pairs with
    // TURNSTILE_SECRET_KEY on the API. Test key that always passes:
    // 1x00000000000000000000AA
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1).optional(),
  },
  /*
   * Due to how Next.js bundles environment variables on Edge and Client,
   * we need to manually destructure them to make sure all are included in bundle.
   *
   * 💡 You'll get type errors if not all variables from `server` & `client` are included here.
   */
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    API_KEY: process.env.API_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_GTAG: process.env.NEXT_PUBLIC_GTAG,
    NEXT_PUBLIC_GTM: process.env.NEXT_PUBLIC_GTM,
    NOTION_DATABASE_ID: process.env.NOTION_DATABASE_ID,
    NOTION_TOKEN: process.env.NOTION_TOKEN,
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID,
    TELEGRAM_TECH_CHAT_ID: process.env.TELEGRAM_TECH_CHAT_ID,
    DISCORD_GERAIS_WEBHOOK_URL: process.env.DISCORD_GERAIS_WEBHOOK_URL,
    DISCORD_PROMOCOES_WEBHOOK_URL: process.env.DISCORD_PROMOCOES_WEBHOOK_URL,
    EVOLUTION_GO_URL: process.env.EVOLUTION_GO_URL,
    EVOLUTION_GO_INSTANCE_TOKEN: process.env.EVOLUTION_GO_INSTANCE_TOKEN,
    WHATSAPP_CHAT_IDS: process.env.WHATSAPP_CHAT_IDS,
    WHATSAPP_TECH_CHAT_IDS: process.env.WHATSAPP_TECH_CHAT_IDS,
    BENCH_LABS_API_URL: process.env.BENCH_LABS_API_URL,
    NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT:
      process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  },
})
