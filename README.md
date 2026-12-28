# Christmas & New Year Celebration Website

A responsive, TV-ready holiday celebration website built with plain **HTML, CSS, and JavaScript** (no build step required).

## Features
- **Animated Christmas Lights**: Multi-color bulb strand with Twinkle, Chase, Wave, Steady, and Off modes.
- **Snowfall & Fireworks with Sound**: Smooth HTML5 Canvas snowfall and an interactive + automatic New Year fireworks display with synthesized launch, boom, and crackle sound effects (`Firework Sound: ON/OFF`).
- **New Year 2027 Countdown & Minimize Mode**: Live countdown supporting both Device Time and Manila Time (`PHT / UTC+8`), a **Minimize** mode that keeps a compact floating countdown + direct **TV Patrol on YouTube ↗** button handy, and a fullscreen **HAPPY NEW YEAR 2027** celebration banner.
- **Holiday Music Player**: Clean, empty playlist ready for your own MP3/WAV/OGG/M4A songs via **Add Own MP3s** (saved locally in browser IndexedDB so songs stay after refreshing), with play/pause, mute/unmute, volume & seek controls, and per-song delete buttons.
- **Merry Christmas & Happy New Year Greetings**: Dual holiday cards with a customizable family/household signature saved in `localStorage`.
- **TV & Mobile Controls**: On-screen **⬆ Up / ⬇ Down** TV scroll buttons, **📲 Install on TV** (PWA manifest + Smart TV installation guide), keyboard/remote shortcuts (`M` = Mute/Unmute, `Space` = Play/Pause music), and large focus indicators.

## Deploying for Your TV

### Option 1: Free Static Hosting (Recommended)
Deploy this folder directly to any static host:
- **Netlify Drop**: Drag and drop this folder to [app.netlify.com/drop](https://app.netlify.com/drop) and open the generated URL on your Smart TV browser.
- **Vercel / GitHub Pages / Cloudflare Pages**: Push or upload the folder and open the HTTPS URL on your TV.

### Option 2: Run Locally on Your Home Wi-Fi (for Smart TV Browser)
Run a local HTTP server from this folder:
```powershell
python -m http.server 8080
```
Then open `http://<YOUR-PC-LOCAL-IP>:8080` in your TV browser (for example `http://192.168.1.50:8080`), or cast the browser tab from your PC/phone to your TV.
