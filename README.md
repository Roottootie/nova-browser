# Nova Browser

A web browser that runs inside a web page. It has tabs, a new tab page with shortcuts,
settings, and three looks: **Chrome Light**, **Chrome Dark** and **Retro 98**.

Websites are loaded through your own small server (using
[Scramjet](https://github.com/MercuryWorkshop/scramjet) and wisp), so sites like Google,
YouTube, Discord and Hooda Math can load even though they normally refuse to show inside
another page.

> Nova has to run on a server. Just opening `index.html` as a file won't work, because the
> part that fetches websites lives on the server.

---

## Put it online (Render, free)

You need a free **GitHub** account and a free **Render** account.

### 1. Put the files on GitHub
1. Go to **github.com → New repository**. Name it `nova-browser`, then click **Create repository**.
2. Click **uploading an existing file**.
3. Unzip `nova-browser.zip` on your computer. Open the `nova-browser` folder, select
   **everything inside it** (`package.json`, `src`, `public`, and so on) and drag it onto the
   GitHub page.
4. Click **Commit changes**.

### 2. Start it on Render
1. Go to **render.com** and sign up with your GitHub account.
2. Click **New + → Web Service** and pick your `nova-browser` repository.
3. Use these settings:
   - **Runtime / Language:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. Click **Create Web Service** and wait a few minutes until it says **Live**.
5. Open the link at the top, something like `https://nova-browser-abcd.onrender.com`. 🎉

**Good to know about the free plan:** Render puts the server to sleep after 15 minutes with
nobody using it. The first visit after that takes about a minute to wake up. After that it's
quick again.

### Lock it with a password (recommended)
Keep your link private, because anyone who has it can browse through your server.
To add a password:
1. In Render, open your service and go to **Environment**.
2. Add a variable named `ACCESS_PASSWORD` with the password you want as its value, then save.

Nova will ask for that password once on each device.

---

## Or use Railway
1. Go to **railway.com**, sign in with GitHub, and click **New Project → Deploy from GitHub repo → nova-browser**.
2. When it finishes deploying, open **Settings → Networking → Generate Domain**, then open that link.
3. To add a password, use **Variables → New Variable** with `ACCESS_PASSWORD`.

New Railway accounts get a 30-day trial. After that the free plan only gives a little usage,
and the server sleeps when nobody is using it. The Hobby plan ($5 a month) keeps it always on.

---

## Run it on your own computer
Install [Node.js](https://nodejs.org) version 18 or newer. Then, in this folder, run:

```
npm install
npm start
```

Then open http://localhost:8080.

---

## Using Nova
| Shortcut | What it does |
|---|---|
| Alt+T | New tab |
| Alt+W | Close tab |
| Alt+L | Go to the address bar |
| Alt+← / Alt+→ | Back / forward |
| F5 | Reload the page |
| Alt+1 … Alt+9 | Switch tabs |
| F11 | Full screen |

You can also drag tabs to reorder them, middle-click a tab to close it, and double-click
the empty part of the tab bar to open a new tab.

**Settings** (menu ⋮ → Settings) has:
- Theme and accent color
- Search engine (Google, DuckDuckGo, Bing, Brave, Startpage)
- What the Home button opens
- Whether to continue where you left off
- An option to ask before closing
- Clear cookies

### What might not work
- Netflix, Disney+ and other protected video won't play.
- Discord voice and video calls may not connect. Text chat should be fine.
- Some sign-ins (Google accounts especially) can be blocked or ask for extra checks.
- Some very complicated sites can be slow or partly broken.

---

## Credits
Built on [Scramjet](https://github.com/MercuryWorkshop/scramjet), bare-mux, libcurl-transport
and wisp-js by Mercury Workshop, which are licensed under AGPL-3.0. This project uses the
same license.
