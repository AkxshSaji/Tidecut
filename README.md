# Tidecut 0.1

A small local vertical film editor and short-form research dashboard for Windows x64. MIT licensed. No ChatGPT, installation, Python or subscription required for editing.

[Download the Windows preview](https://github.com/AkxshSaji/Tidecut/releases) · [Report an issue](https://github.com/AkxshSaji/Tidecut/issues)

![Coastal quiz with Malayalam captions](preview.png)

**Preview status** The sample CSV ranking and a two-second draft MP4 export were tested in Chromium. Windows launch and live API searches still need verification.

## Make a film

1. Run Tidecut.exe on Windows 10/11 with current Microsoft Edge. A local Edge window opens. The executable is unsigned. Verify the source or build it yourself if Windows flags it.
2. Play the 24-second sample. Replace the channel name and edit one caption per scene. Use a system font supporting the script you type, such as Nirmala UI for Malayalam. Keep captions short and check the preview.
3. Choose photos in scene order, or use the animated coast. Choose one WAV or MP3 for narration or a pre-mixed track. Match total scene length to narration. Longer tracks are trimmed. Audio is optional. Use media you have rights to.
4. Try a 360p draft before a full 1080 × 1920 export. Keep the window active. Look in Downloads or use Save MP4 again. The cover uses the current preview frame. SRT downloads separately.
5. Export before closing. The project and credentials are held in memory only. No autosave or publishing. The local server exits after about five minutes with no heartbeat.

The coast is illustrative. Three.js uses WebGL2. A gradient appears when unavailable. The app uses WebCodecs for H.264 and mono AAC where available, otherwise Opus in MP4 which some players cannot read. Requires H.264 encoding support. Maximum duration is 180 seconds. Long films and large photos need more memory. This is a template renderer. It does not synthesize voice, verify facts or generate custom footage.

## Find ideas

- Offline. Open Trend radar and try sample data. Use sample.csv as a format guide. Supply one row per post, age in hours greater than zero and numeric cumulative views. Compare posts of similar age and audience size on the same platform. Average views per hour can exaggerate very young posts. No prediction or platform-wide coverage.
- YouTube. Enable YouTube Data API v3 in Google Cloud, create a key restricted to that API, enter it and search a topic. Requests go to Google and use your quota. The first 50 India-region results with the short duration filter are checked for duration up to three minutes. Horizontal videos can appear. Verify each link.
- Instagram. Experimental. Requires an Instagram professional account connected to a Facebook Page and a Meta app authorized for Business Discovery via Facebook Login. Supply the Instagram account ID and user token with appropriate permissions and a public business or creator handle. The local server forwards the request to graph.facebook.com v27.0. This ranks Reels among the last 50 media items by visible likes. Missing counts sort last. No personal accounts or general Explore feed. If access fails use CSV.
- Draft story replaces the script with prompts for an original angle. Replace all placeholders and check facts before export. No video is downloaded from social platforms.

Never commit access tokens or private datasets. Live integrations require testing with authorized accounts. Credentials are sent only to the corresponding platform via the described routes. Local media stays on the computer.

## Build from source

Go 1.24.5 or later. On Windows run build.cmd. On Linux run

    GOOS=windows GOARCH=amd64 go build -buildvcs=false -trimpath -ldflags="-s -w -H windowsgui" -o Tidecut.exe .

For development run go run -buildvcs=false . and open the printed loopback URL. Test the sample CSV, preview, photo import, audio, export and cancel in Edge. Contributions welcome with reproduction steps, Windows version and a test case free of credentials.

Bundled dependencies are Three.js 0.175.0 and mp4-muxer 5.2.2 under their respective MIT notices. See THREE-LICENSE and MUXER-LICENSE.
