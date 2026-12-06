# गीता सारथी — पब्लिक वेबसाइट (बिना Claude usage)

AI जवाब Google Gemini के **फ्री API** से आते हैं। API key सर्वर पर छुपी रहती है।

## Deploy (मुफ़्त, ~10 मिनट)
1. https://aistudio.google.com/apikey पर जाकर एक फ्री API key बनाइए।
2. इस ज़िप को खोलकर पूरा फ़ोल्डर अपने GitHub रिपॉज़िटरी में अपलोड कीजिए।
3. https://vercel.com → Add New Project → वही रिपॉज़िटरी चुनिए।
4. Settings → Environment Variables में नाम `GEMINI_API_KEY`, वैल्यू आपकी key डालिए, फिर Deploy दबाइए।
5. Vercel आपको एक पब्लिक लिंक दे देगा (बाद में अपना डोमेन भी जोड़ सकते हैं)।

## ध्यान दें
- फ्री टियर की रोज़ाना limit होती है। ज़्यादा लोग आने पर जवाब रुक सकते हैं; तब Google का paid plan चालू कर सकते हैं।
- अगर मॉडल का नाम बदल गया हो तो `api/ask.js` में `gemini-2.5-flash` को AI Studio में दिखने वाले नए नाम से बदल दीजिए।

- आवाज़ वाला पाठ (`api/tts.js`) और माइक (`api/stt.js`) भी Gemini का फ्री टियर इस्तेमाल करते हैं, इनकी limit कम हो सकती है।
- माइक के लिए साइट https पर खुलनी चाहिए (Vercel पर अपने आप होती है) और ब्राउज़र में माइक की अनुमति देनी होगी।

- Gemini model names change over time. The server tries several current models automatically. To force one, add an Environment Variable named `GEMINI_MODEL` in Vercel (check names at ai.google.dev/gemini-api/docs/models).

---
## Accounts (optional: login + cloud sync)
Without this, everything still works and is saved only on each person's own device.

1. Create a free account at supabase.com and a **New project** (save the database password somewhere safe).
2. Open **SQL Editor**, paste the block below, and click **Run**.
3. Open **Project Settings → API**. Copy the **Project URL** and the **anon public** key.
4. In your GitHub repository, open `config.js`, click the pencil icon, paste the two values between the quotes, and commit.
5. In Supabase, go to **Authentication → Providers → Email** and keep **Confirm email** switched on.
6. In Supabase, go to **Authentication → URL Configuration** and set **Site URL** to your website link.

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
- Passwords are handled only by Supabase Auth (stored hashed). Neither your website code nor you can read them.
- Row Level Security means a logged-in user can only read and write their own row, even though the anon key is public by design.
- The Gemini key stays on the server. API routes accept same-site requests only, limit request size, and rate-limit each visitor (best effort).
- Security headers (CSP, no framing, HTTPS-only, nosniff) are set in `vercel.json`.
- **Honest limits:** saved history is readable by *you* as the Supabase project owner in the dashboard (it is not end-to-end encrypted). Messages are sent to Google Gemini to generate answers. Deleting a user account completely is done from the Supabase dashboard (Authentication → Users).
