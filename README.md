# Devkatte Sir Chemistry: website with teacher dashboard (Vercel version)

What you get:

- A public website where students watch lessons inside the page, search all lessons and download notes.
- A private teacher dashboard at `yourdomain/admin`. Only your sir can log in. He uploads videos from his computer, writes titles and descriptions, adds notes, hides or deletes lessons, changes the order, and edits phone numbers, photo and about text.
- No YouTube links are needed. Videos are stored on Vercel (Vercel Blob). Lesson details are stored in a small database (Upstash Redis).

Nothing connects by itself. You connect GitHub to Vercel once (step 3), and after that every change you save on GitHub goes live automatically.

---

## The files and where they go on GitHub

Delete the old files from the earlier versions first: `index.html`, `admin.html`, `_headers`, `robots.txt` in the main folder, and the whole `functions` folder.

| File you were sent | Full path on GitHub |
|---|---|
| `package.json` | `package.json` |
| `vercel.json` | `vercel.json` |
| `api-path.js` | `api/[...path].js` |
| `core.js` | `lib/core.js` |
| `index.html` | `public/index.html` |
| `admin.html` | `public/admin.html` |
| `blob-client.js` | `public/blob-client.js` |
| `robots.txt` | `public/robots.txt` |

The easiest way: on GitHub choose **Add file**, then **Create new file**. In the name box type the full path from the right-hand column (typing a `/` makes the folder). Open the file you were sent, copy everything, paste it into the big box, click **Commit changes**. Repeat for each file.

---

## Before you start: videos

- Use **MP4 with H.264**. MKV and AVI files will not play in a browser.
- To convert or shrink a video use the free program **HandBrake**, preset "Fast 720p30". About 0.3 to 1 GB per hour of lesson.
- **Free plan limits (Vercel Hobby, checked in November 2026, please re-check on vercel.com/pricing):** about 1 GB of file storage and 10 GB of viewing per month. That is roughly 1 to 3 hours of lessons. If the limit is passed, uploads and playback are blocked for up to 30 days. This is not enough for a full syllabus.
- **Pro plan:** $20 per month plus a small charge for storage and viewing beyond what is included. For a real teaching website, plan on Pro.
- Vercel's free Hobby plan is meant for personal, non-commercial use. A teacher's paid-or-business site should use Pro. Read Vercel's fair-use page to be sure.

---

## Setup, step by step

### 1. Put the files on GitHub
As in the table above. Use your existing repository.

### 2. Create a Vercel account
Go to vercel.com and choose **Sign up**, then **Continue with GitHub**.

### 3. Connect your repository
1. Click **Add New**, then **Project**.
2. Find your repository (`DevkateSir`) and click **Import**.
3. Leave everything as it is. If it asks for a Framework Preset, choose **Other**. Click **Deploy**.
4. Wait about a minute. Vercel shows a link like `https://devkatesir.vercel.app`. The website opens, but shows "Preview mode" until steps 4 to 6 are done.

### 4. Create the file storage (for videos)
1. Open your project in Vercel, then the **Storage** tab.
2. Click **Create Database**, choose **Blob**, give it a name like `devkatte-files`.
3. When it asks for access, choose **Public**. Students must be able to watch the videos.
4. Connect it to your project. Vercel adds a setting called `BLOB_READ_WRITE_TOKEN` by itself.

### 5. Create the database (for lessons)
1. In the same **Storage** tab (or the **Marketplace**), choose **Upstash**, then **Redis**. Choose the free plan and a region near you (for example Mumbai if offered).
2. Connect it to your project. Vercel adds settings called `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`). Either pair works.

The wording on Vercel's screens can differ a little from this guide. Look for "Blob" and "Upstash Redis".

### 6. Set the teacher's login
Project, **Settings**, **Environment Variables**. Add:

- `ADMIN_PASSWORD`: the password for your sir, 8 or more characters.
- `SESSION_SECRET`: a long random text, 16 or more characters (for example 30 random letters and numbers). Nobody needs to remember it.
- `ADMIN_USER`: optional. If you skip it the username is `sir`.

Then open **Deployments**, click the three dots on the latest one, and choose **Redeploy**, so the new settings take effect.

### 7. Try it
1. Open `https://your-project.vercel.app/admin` and log in.
2. Add a topic, then upload a short test video.
3. Open the main address and check that the lesson plays.

### 8. Connect your domain
Project, **Settings**, **Domains**, enter the domain you bought. Vercel shows what to change at the place where you bought the domain (usually one `A` record and one `CNAME` record). It can take from a few minutes to a few hours.

---

## How your sir uses the dashboard

1. Open `yourdomain/admin` and log in.
2. **Add a topic** on the left. Choose 11th or 12th first.
3. Click the topic. Under **Upload a new video** choose the file, check the title, write a description, choose language and type, click **Upload video**.
4. Keep the page open until the progress bar finishes. The video then appears on the website straight away.
5. **Up** and **Down** change the order students watch. **Hide** removes a lesson from the website without deleting it.
6. Add PDF notes in **Notes and files**.
7. **Website details** changes the name, about text, phone numbers, photo and the optional YouTube link.

Deleting a video or topic removes the files for good, so the dashboard asks you to tap twice.

---

## If something goes wrong

| What you see | What to do |
|---|---|
| "The database is not connected yet" | Step 5. Make sure Redis is connected to the project, then redeploy. |
| "The file storage is not connected yet" | Step 4. Make sure Blob is connected and public, then redeploy. |
| "Login is not set up yet" | Step 6. Add `ADMIN_PASSWORD` (8+ characters) and `SESSION_SECRET` (16+ characters). Redeploy. |
| "Too many wrong tries" | Wait 15 minutes. Only 8 wrong tries are allowed. |
| "The upload was not allowed" | Log out, log in again, retry. If it repeats, check that the Blob store is connected to this project. |
| "This browser cannot play that video file" | Convert the video to MP4 (H.264) with HandBrake. |
| Page shows "Preview mode" with sample lessons | The site cannot reach its database. Check step 5. |
| Uploads stop or are refused for a long time | You may have passed the free storage or viewing limit. Check Usage in your Vercel account. |

If a message is not in this list, send it to me exactly as it appears.

## About testing

Login, uploads, playback, search, deleting and the dashboard were tested here with a copy of the database and file storage, and in a real browser. They have not run on your Vercel account yet, so the first set-up may show a small problem that only appears there. Very large videos (over 20 MB) use Vercel's own multi-part uploader, which I could not run here.
