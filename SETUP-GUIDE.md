# Inner Kurukshetra: setup guide (for beginners)

Do these parts **in order**. Part 1 fixes Ask, Gita Mirror and What Would You Choose. Part 3 fixes Google login.

---

## Part 0: Put the new files on GitHub

1. Open your repository on GitHub.
2. Click **Add file → Upload files**.
3. Drag in everything from this folder **except `assets`** (the video did not change). Keep the `api` folder as it is.
4. Click **Commit changes**. Vercel starts a new deploy by itself (about 1 minute).

---

## Part 1: Fix "API key not valid" (the Ask / Mirror error)

The error means Google rejected the key stored in Vercel. Make a fresh one:

1. Go to https://aistudio.google.com/apikey and click **Create API key**. Copy it.
2. In Vercel open your project → **Settings → Environment Variables**.
3. Find `GEMINI_API_KEY` → **Edit** → paste the new key. No quotes, no spaces, no extra words. Keep Production and Preview ticked. **Save**.
4. **Very important:** go to **Deployments → latest one → ⋯ → Redeploy.** Vercel only uses a new key after a redeploy.
5. Test it: open `https://gita-sarathi-tawny.vercel.app/api/health`
   - `"geminiWorks": true` means all good.
   - `"geminiMessage"` shows exactly what Google complained about.

Never share the key in chats or put it in GitHub. If it was ever in GitHub, delete that key in AI Studio and make a new one.

---

## Part 2: What changed in the app

- **New name** (shown everywhere). To change it later, edit the line `const BRAND='Inner Kurukshetra';` near the top of the script in `index.html`. Also change the name in the `<title>`, `description` and `og:title` lines at the top of the file.
- **Gita Mirror:** now answers like a kind counsellor and keeps the conversation going. If the AI is down, it shows the real error instead of a fake generic reply.
- **Today's Shloka:** use **Previous day / Next day** to browse other days. There are 18 verses in rotation for now.
- **What Would You Choose?:** write your own problem. You get your options, what to do and avoid, what Krishna would say, a verse, and a follow-up question.
- **Gita Journey:** a fuller chapter overview, **Read this chapter** (opens verse by verse on your own site) and **Listen to this chapter**.
- **Listen:** Hindi and Sanskrit now have a player inside the site for all 18 chapters.

### Please know (honest limits)
- The Hindi and Sanskrit player uses **your device's built-in voice**: Sanskrit verse first, then the Hindi meaning (Hindi mode). It is not a human reciter, so the pronunciation is not perfect. For real recordings you need audio files you have permission to use (your own recording, or a creator who allows it). When you have them, tell me and I will add them.
- "Read this chapter" loads verses from a free open Gita data source through your own `/api/gita`. It is for non-commercial use. If you ever plan to earn money from the app, check the licence first.
- The chapter overview is written by AI (it is labelled as an AI interpretation, not scripture).

---

## Part 3: Google login with Supabase (you have not set this up yet, that is why login fails)

**A. Create the Supabase project**
1. Go to https://supabase.com → **Sign in with GitHub** → **New project**.
2. Choose any name, save the **database password** somewhere safe, pick the nearest region (for example Mumbai), then **Create**. Wait a few minutes.
3. Open **SQL Editor → New query**, paste everything from `supabase-setup.sql`, click **Run**.

**B. Copy two values (these are safe to put in the website)**
4. Go to **Project Settings → API**. Copy the **Project URL** and the **anon / public** key (it may be called "publishable").
5. Open `config.js` and paste them between the quotes. Commit it to GitHub.
   - Never use a key named `service_role` or `secret`.

**C. Create Google credentials**
6. Go to https://console.cloud.google.com → create a project.
7. **APIs & Services → OAuth consent screen:** choose **External**, fill in the app name and your email, and save.
8. **Credentials → Create credentials → OAuth client ID → Web application.**
9. In Supabase open **Authentication → Providers → Google**. Copy the **Callback URL** shown there (it looks like `https://xxxx.supabase.co/auth/v1/callback`).
10. Back in Google, paste that URL under **Authorized redirect URIs**, then **Create**. Copy the **Client ID** and **Client secret**.
11. In Supabase paste both into the Google provider and switch it **on**. **Save.**
12. **Important:** in Google's OAuth consent screen, if the status says **Testing**, click **Publish app**. If you do not, only a few test users can log in.

**D. Tell Supabase your website address**
13. **Authentication → URL Configuration:**
    - **Site URL:** `https://gita-sarathi-tawny.vercel.app` (use your new domain later)
    - **Redirect URLs:** add `https://gita-sarathi-tawny.vercel.app/**`
14. Wait for Vercel to redeploy and try **Sign in with Google**.

---

## Part 4: See who is using your app

- **Supabase → Authentication → Users:** every person's email, when they joined and when they last logged in.
- **SQL Editor:** at the bottom of `supabase-setup.sql` there are ready-made queries (total users, active this week, signed up but never used). Remove the `--` in front of a query and press Run.
- Only you can see this. Do not share your Supabase login.

---

## Part 5: Make your website show up on Google

1. **Google Search Console** (https://search.google.com/search-console). Your site already has a verification file, so open your property.
2. **Sitemaps** → add `sitemap.xml` → Submit.
3. **URL Inspection** → paste your site address → **Request indexing**.
4. Wait. A new site can take a few days to a few weeks. Check with a Google search for `site:gita-sarathi-tawny.vercel.app`.
5. A custom domain (like `innerkurukshetra.com`) helps a lot. In Vercel go to **Settings → Domains**. After you add one, tell me the domain and I will update the address in `index.html`, `sitemap.xml` and `robots.txt`. You then add the new domain in Search Console too.
6. Check the name is not already used by someone else: search it on Google and check the domain is free before you commit.

---

## Part 6: Security checklist

Already in place:
- Google handles passwords. Your site never sees or stores them.
- Row Level Security: each person can only read and edit their own saved data.
- The Gemini key stays on the server (Vercel). Strict security headers are set in `vercel.json`.
- Each visitor is rate limited, and only requests from your own site are accepted (best effort).

Please do:
- Keep keys only in Vercel. Never put them in `config.js` or GitHub.
- In Google AI Studio, set a **spending limit / quota** on the key.
- Use a strong password and 2-step verification on GitHub, Vercel, Supabase and Google.
- Remember that you, as the Supabase owner, can read users' saved history. Say so on the site if you share it widely.
- The AI is not a replacement for professional help. The prompts tell it to encourage reaching out for support if someone seems in crisis.
