# Inner Kurukshetra: step-by-step guide (for beginners)

Do the parts **in order**. Each part says what to click. Take your time; nothing here can damage your Gemini key or your data.

---

## Part 1: Put the new files on GitHub

Use a laptop or desktop browser (phones make this hard).

1. Unzip the folder you downloaded.
2. Open your repository on github.com.
3. Click **Add file -> Upload files**.
4. Open the unzipped folder and drag **everything inside it** into the GitHub page, including the folders `api`, `assets` and `icons`. (Drag the *contents*, not the outer folder.)
5. Wait until all files show, then click **Commit changes**.
6. Vercel redeploys on its own. Open Vercel -> your project -> **Deployments** and wait for a green **Ready**.

## Part 2: Check the AI works

1. Vercel -> your project -> **Settings -> Environment Variables**. Make sure `GEMINI_API_KEY` exists (a key from https://aistudio.google.com/apikey). If you change it, you must **Redeploy** (Deployments -> latest -> three dots -> Redeploy).
2. Open `https://YOUR-SITE/api/health` in your browser.
3. You want to see `"geminiWorks": true` and `"model": "gemini-3.5-flash-lite"`.
4. If you see `"geminiStatus": 429`, your free quota is used up: wait, or turn on billing in Google AI Studio. If you see 400 or 403 with a message about the key, make a fresh key and paste it again.
5. Optional: for the most accurate verse wording (a bit slower), add a variable `GEMINI_MODEL` = `gemini-3.8-flash` in Vercel and Redeploy.

## Part 3: Change the web address

The new name is **Inner Kurukshetra**. The address is a separate setting:

1. Vercel -> your project -> **Settings -> Domains**.
2. Click **Add**, type `inner-kurukshetra.vercel.app` and click **Add**. If Vercel says it is taken, try `inner-kurukshetra-gita.vercel.app` or similar.
3. (Nice to have) next to the old address choose **Edit -> Redirect to** the new one, so old links still work.
4. **Tell me the new address** and I will update `index.html`, `sitemap.xml` and `robots.txt` for you. (They still contain `gita-sarathi-tawny.vercel.app`.)
5. Then update Supabase (Part 4, step 13) and add the new address in Google Search Console.
6. Later you can buy your own domain (for example `innerkurukshetra.com`) from any domain seller and add it the same way under Domains.

## Part 4: Google login and saving data across devices

Already built into the site. It only needs these accounts set up once:

**A. Supabase**
1. Go to https://supabase.com -> **Sign in with GitHub** -> **New project**. Pick a name, save the database password somewhere safe, choose the nearest region (Mumbai), click **Create**. Wait a few minutes.
2. Left menu **SQL Editor -> New query**. Paste everything from `supabase-setup.sql`, click **Run**.
3. **Project Settings -> API**. Copy the **Project URL** and the **anon / public** key (never a key called `service_role` or `secret`).
4. On GitHub open `config.js` -> pencil icon. Paste them between the quotes, then **Commit changes**.

**B. Google**
5. Go to https://console.cloud.google.com and create a project.
6. **APIs & Services -> OAuth consent screen**: choose **External**, enter app name `Inner Kurukshetra`, your email, save.
7. **Credentials -> Create credentials -> OAuth client ID -> Web application**.
8. In Supabase go to **Authentication -> Providers -> Google** and copy the **Callback URL** (looks like `https://xxxx.supabase.co/auth/v1/callback`).
9. Back in Google, paste it under **Authorized redirect URIs**, click **Create**, and copy the **Client ID** and **Client secret**.
10. In Supabase paste both into the Google provider, switch it **on**, **Save**.
11. In Google's OAuth consent screen, if the status is **Testing**, click **Publish app**. Otherwise only a few test users can log in.

**C. Tell Supabase your address**
12. Supabase -> **Authentication -> URL Configuration**.
13. **Site URL** = your site address. **Redirect URLs** = add `https://YOUR-SITE/**`. Save.

**How the sync works now:** every change is saved to the user's account. When someone logs in on a second device, the two histories are **merged** (nothing is lost). If both devices stay open, they refresh when you switch back to the tab and about every 40 seconds.

## Part 5: Pictures: please read

- The Krishna and Arjuna picture in the Listen player looks like a modern published devotional painting. Pictures like that are usually copyrighted. For a public site, make sure you have permission, or replace it with a public-domain painting. To replace: upload your new image to GitHub as `assets/listen-cover.jpg` (same name, same folder).
- The background video is `assets/gita-background.mp4` with its first frame `assets/gita-bg-poster.jpg`. If you ever change the video, make a new poster picture too.

## Part 6: Security checklist

- Keep keys only in Vercel. Never put the Gemini key in GitHub or in `config.js`.
- In Google AI Studio set a spending limit on your key.
- Turn on 2-step verification for GitHub, Vercel, Supabase and Google.
- As Supabase owner you can read users' saved history. Say so on the privacy page.
- The AI is not a substitute for professional help; the prompts tell it to encourage reaching out if someone seems in crisis.
