# Nova Browser

A web browser that runs inside a web page. It has tabs, bookmarks, history, a new tab page
with a clock, weather and wallpapers, and four looks: **Chrome Light**, **Chrome Dark**,
**Retro 98** and **Windows XP**.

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
| Alt+T / Alt+W | New tab / close tab |
| Alt+Shift+T | Reopen the tab you just closed |
| Alt+1 … Alt+9 | Switch tabs |
| Alt+L | Go to the address bar |
| Alt+← / Alt+→ | Back / forward |
| F5 | Reload the page |
| Ctrl+F | Find on page |
| Ctrl+D | Bookmark the page |
| Ctrl+H | History |
| Ctrl+Shift+O | All bookmarks |
| Ctrl+Shift+B | Show or hide the bookmarks bar |
| Ctrl + / Ctrl − / Ctrl+0 | Zoom in / zoom out / reset zoom |
| Ctrl+P | Print |
| F11 | Full screen |

**Tabs:**
- Drag tabs to reorder them.
- Middle-click a tab to close it.
- Right-click a tab to pin, mute, duplicate or close tabs.
- A speaker icon appears on tabs that are playing sound. Click it to mute that tab.
- Hover over a tab to see a preview of it.

**The ⋮ menu** has:
- History and bookmarks
- Zoom
- Find on page, a screenshot of the page, and print
- Copy the link, or open the page in a real tab
- Themes

**The new tab page** shows a clock and the weather. You can change the wallpaper or upload
your own picture in Settings.

If a site can't be reached, you can play **Star Jump** while you wait.

**Settings** also has:
- Four themes: Chrome Light, Chrome Dark, Retro 98 and Windows XP
- Accent color
- Search engine
- What the Home button opens
- Continue where you left off
- Default zoom
- Clear history and clear cookies

### What might not work
- Netflix, Disney+ and other protected video won't play.
- Discord voice and video calls may not connect. Text chat should be fine.
- Some sign-ins (Google accounts especially) can be blocked or ask for extra checks.
- Some very complicated sites can be slow or partly broken.

---

## Nova OS
Nova OS is a desktop that runs in the page: windows, a taskbar, a start menu, widgets,
and a boot and sign-in screen. Open it at **your-link/os/**, for example
`https://nova-browser-xxxx.onrender.com/os/`, or pick **Open Nova OS** in the browser's ⋮ menu.

- **Looks:** Modern Light, Modern Dark, Windows 10, Windows XP, Retro 98 and Neon, plus accent colors,
  animated wallpapers and a wallpaper slideshow (Settings → Personalize and Settings → More)
- **Apps:**
  - Nova Browser
  - Neon Mini Games
  - Chat: rooms with friends
  - Files
  - Recycle Bin
  - Notepad
  - Paint
  - Music
  - Pictures
  - Weather
  - Calendar: with reminders
  - Sticky Notes
  - Calculator
  - Terminal: type `help` to see its commands
  - Clock: alarms, a timer and a stopwatch
  - Task Manager
  - Settings
  - Code Editor: HTML, CSS and JavaScript with a live preview
  - To-Do, Piano, Camera, Voice Recorder, Videos
  - Unit Converter, Password Generator, Typing Test, Narrator (reads text out loud), Character Map
  - Run box and a Keyboard Shortcuts list
- **Game Hub:** your full Neon Dash Online and Neon Arena (the hub edits their own settings), plus Minesweeper, Solitaire, Snake, 2048, Tic-Tac-Toe, Memory Match,
  Breakout, Sudoku and Nova Flap. Pick a game to change its settings (speed, size, rules, colors and
  more) or try a preset. The ⚙ button on any game window opens its settings. Best scores are saved.
- **Desktop:**
  - Right-click to add a sticky note, or a clock, weather or calendar widget.
  - Drag a window to the screen edge to snap it to half or a quarter of the screen, or
    drag it to the top to maximize it. Ctrl+Alt+arrows snap windows too.
  - Drag desktop icons anywhere, and right-click the desktop to change icon size.
  - Task View (the button next to search, or Ctrl+Alt+V) shows your windows and up to 4 desktops.
  - Right-click apps in the start menu or taskbar to pin them or start them at sign-in.
  - Optional screensaver and a desktop pet (Settings → Personalize / System).
- **Files:** cut, copy and paste (Ctrl+X/C/V), list view with sorting, search and Properties (Alt+Enter).
- **Shortcuts:** your browser keeps keys like Ctrl+T for itself, so Nova OS uses Ctrl+Alt
  (Ctrl+Alt+K shows them all).
- **Quick settings:** click the 🌐🔊 icons in the taskbar for notifications, dark mode,
  do not disturb, night light, volume and brightness.
- **Chat:** make a room and send the 6-letter code to a friend. Everyone needs to open Nova OS
  on your Nova link. Chat uses the same Supabase project as the online games, and
  messages are only kept on each person's computer.
- **Account:** set your name, picture and an optional sign-in password in Settings → Account.
  This password only protects the Nova OS screen. It isn't real security.
- Your files and settings are saved in the browser on that computer.

---

## Content filter

Nova Browser (and the browser inside Nova OS) has a content filter that runs on the server, so it can't be turned off from someone's computer:

- **Blocked sites:** a list of adult websites and words in `src/filter.js`. Blocked sites show a "This site is blocked" page.
- **Family-safe DNS:** website names are looked up with Cloudflare for Families (`1.1.1.3`), which blocks adult and malware sites automatically.
- **SafeSearch:** forced on for Google, Bing, DuckDuckGo and YouTube (YouTube uses Restricted Mode, moderate).
- **No raw IP addresses:** typing an IP address instead of a website name is blocked, so the list can't be skipped that way.

To block more sites, add a variable on Render named `BLOCKED_SITES` with the sites separated by commas, for example `BLOCKED_SITES=example.com,another-site.net`, then save (Render restarts the server).

## Credits
Built on [Scramjet](https://github.com/MercuryWorkshop/scramjet), bare-mux, libcurl-transport
and wisp-js by Mercury Workshop, which are licensed under AGPL-3.0. This project uses the
same license.
