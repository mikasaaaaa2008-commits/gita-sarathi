# Inner Kurukshetra — public website (formerly Gita Sarathi)

> **Start with `SETUP-GUIDE.md`** (step-by-step for beginners). `supabase-setup.sql` creates the database table.
> To check the AI key, open `https://YOUR-SITE/api/health`.


AI जवाब Google Gemini के **फ्री API** से आते हैं। API key सर्वर पर छुपी रहती है।

## Deploy (मुफ़्त, ~10 मिनट)
1. https://aistudio.google.com/apikey पर जाकर एक फ्री API key बनाइए।
2. इस ज़िप को खोलकर पूरा फ़ोल्डर अपने GitHub रिपॉज़िटरी में अपलोड कीजिए।
3. https://vercel.com → Add New Project → वही रिपॉज़िटरी चुनिए।
4. Settings → Environment Variables में नाम `GEMINI_API_KEY`, वैल्यू आपकी key डालिए, फिर Deploy दबाइए।
5. Vercel आपको एक पब्लिक लिंक दे देगा (बाद में अपना डोमेन भी जोड़ सकते हैं)।

## ध्यान दें
- फ्री टियर की रोज़ाना limit होती है। ज़्यादा लोग आने पर जवाब रुक सकते हैं; तब Google का paid plan चालू कर सकते हैं।
- अगर मॉडल का नाम बदल गया हो तो Vercel में `GEMINI_MODEL` environment variable set करें; fallback model list `api/_gem.js` में है।

- आवाज़ वाला पाठ (`api/tts.js`) और माइक (`api/stt.js`) भी Gemini का फ्री टियर इस्तेमाल करते हैं, इनकी limit कम हो सकती है।
- माइक के लिए साइट https पर खुलनी चाहिए (Vercel पर अपने आप होती है) और ब्राउज़र में माइक की अनुमति देनी होगी।
- Listen tab में English LibriVox player, Hindi SoundCloud chapter playlist, और Sanskrit का chapter selector + inline audio player है। Sanskrit recording Sri Vidyabhushana की है; audio मूल स्रोत से stream होता है और साइट पर copy करके host नहीं किया गया है।
- Generated Hindi and English speech use India-style pronunciation prompts. Sanskrit full-chapter listening uses a recorded Sanskrit recitation source; the short AI verse voice is generated and may pronounce Sanskrit differently from a trained reciter.
- The muted looping background video is `assets/gita-background.mp4` (about 0.6 MB). `assets/gita-bg-poster.jpg` is its first frame and shows instantly while the video loads, so there is no blank wait.
- The Listen player picture is `assets/listen-cover.jpg`. To change it, upload a new image with the same file name.

- Gemini model names change over time. The server tries `gemini-3.5-flash-lite` first (fastest), then `gemini-3.8-flash`, `gemini-3.6-flash` and `gemini-3.1-flash-lite` automatically. `gemini-2.5-flash` was removed because new keys can no longer use it. To force one model, add an Environment Variable named `GEMINI_MODEL` in Vercel (check names at ai.google.dev/gemini-api/docs/models), then redeploy.

---
## Google login + cloud sync (optional)
The site works as a guest without an account. Login uses Google through Supabase; first-time visitors get an account automatically.

1. Create a Supabase project.
2. In **SQL Editor**, run the SQL block below to create the private per-user save table.
3. In **Authentication → Providers → Google**, enable Google and add a Google OAuth Client ID and Client Secret. Keep the Client Secret in Supabase only; never put it in this project.
4. In Google Cloud Console, add Supabase's callback URL (shown in the Google provider settings) as an authorized redirect URI for the OAuth client.
5. In **Authentication → URL Configuration**, set **Site URL** to `https://gita-sarathi-tawny.vercel.app` and add that site as an allowed redirect URL.
6. In **Project Settings → API**, copy the **Project URL** and **anon public** key into `config.js` and commit the change. The anon key is meant for browser use; the SQL policies below restrict each person to their own row.
7. Redeploy on Vercel. The Google button will then open Google sign-in; guests can still use the site without an account.

```sql
create table public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
create policy "own select" on public.user_data for select using (auth.uid() = user_id);
create policy "own insert" on public.user_data for insert with check (auth.uid() = user_id);
create policy "own update" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own delete" on public.user_data for delete using (auth.uid() = user_id);
```

## Security and privacy: what is and is not protected
- Google handles sign-in. The website does not collect or store Google passwords.
- Row Level Security means a logged-in user can only read and write their own row, even though the anon key is public by design.
- The Gemini key stays on the server. API routes accept same-site requests only, limit request size, and rate-limit each visitor (best effort).
- Security headers (CSP, no framing, HTTPS-only, nosniff) are set in `vercel.json`.
- **Honest limits:** saved history is readable by *you* as the Supabase project owner in the dashboard (it is not end-to-end encrypted). Messages are sent to Google Gemini to generate answers. Deleting a user account completely is done from the Supabase dashboard (Authentication → Users).

## If the site shows a 504
- This project gives `/api` functions up to 60 seconds and stops a slow Gemini request after about 42 seconds so the site can show a useful error.
- In Vercel, open the latest deployment's **Functions** logs for `/api/ask`. A missing `GEMINI_API_KEY` or an exhausted Gemini quota still needs to be fixed in the provider settings.
