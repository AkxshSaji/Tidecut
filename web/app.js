import { coast } from "./coast.js";
const $ = (id) => document.getElementById(id),
  canvas = $("screen"),
  c = canvas.getContext("2d"),
  say = (s) => ($("info").textContent = s);
setInterval(() => fetch("/ping", { method: "POST" }).catch(() => {}), 30000);
let bg,
  images = [],
  sound,
  ctx,
  source,
  playing = false,
  busy = false,
  stop = false,
  t = 0,
  start;
try {
  bg = coast();
} catch {
  say("WebGL unavailable. Using gradient backdrop.");
}
const lines = () =>
    $("story")
      .value.split("\n")
      .map((x) => x.trim())
      .filter(Boolean),
  duration = () => lines().length * +$("secs").value;
const templates = [
  [
    "ഈ തീരം എവിടെയാണ്?",
    "കടലും കായലും ചേരുന്നിടം",
    "ചീനവലകളാണ് സൂചന",
    "ഊഹിക്കാമോ?",
    "ഫോർട്ട് കൊച്ചി",
    "അടുത്തത് ഏത് തീരം?",
  ],
  [""],
  [
    "A weekend by the sea",
    "Wake before sunrise",
    "Follow the tide",
    "Where would you go next?",
  ],
];
$("load").onclick = () => {
  pause();
  $("story").value = templates[$("preset").selectedIndex].join("\n");
  show(0);
};
function draw(c, t, w) {
  let list = lines(),
    s = +$("secs").value,
    i = Math.max(0, Math.min(list.length - 1, Math.floor(t / s))),
    u = t / s - i,
    img = images[i],
    night = $("look").selectedIndex;
  c.setTransform(w / 540, 0, 0, w / 540, 0, 0);
  if (img) {
    let k = Math.max(540 / img.width, 960 / img.height) * (1 + 0.15 * u),
      a = img.width * k,
      b = img.height * k;
    c.drawImage(img, (540 - a) * (0.3 + 0.4 * u), (960 - b) / 2, a, b);
  } else if (bg) bg(c, t, w, night);
  else {
    let g = c.createLinearGradient(0, 0, 0, 960);
    g.addColorStop(0, night ? "#112239" : "#ed9f53");
    g.addColorStop(0.5 + 0.08 * Math.sin(t), "#098c99");
    g.addColorStop(1, "#08243c");
    c.fillStyle = g;
    c.fillRect(0, 0, 540, 960);
  }
  let g = c.createLinearGradient(0, 0, 0, 960);
  ["#051725aa", "#06192800", "#06192833", "#041423ee", "#031020"].forEach(
    (v, i) => g.addColorStop(i / 4, v),
  );
  c.fillStyle = g;
  c.fillRect(0, 0, 540, 960);
  c.fillStyle = "#fff";
  c.font = "bold 17px sans-serif";
  c.fillText($("brand").value, 36, 72, 350);
  c.fillText(i + 1 + " / " + list.length, 420, 72);
  c.fillStyle = "#ffda7c";
  c.fillRect(36, 92, (468 * t) / (duration() || 1), 4);
  let rows = [],
    font = 46;
  do {
    c.font =
      "bold " + font + 'px "Nirmala UI","Noto Sans Malayalam",sans-serif';
    rows = [""];
    for (let word of (list[i] || "").split(/\s+/)) {
      let v = (rows.at(-1) + " " + word).trim();
      if (rows.at(-1) && c.measureText(v).width > 446) rows.push(word);
      else rows[rows.length - 1] = v;
    }
    if (rows.length * font < 195) break;
    font -= 2;
  } while (font >= 14);
  c.save();
  c.translate(38, 752 + 22 * Math.pow(1 - u, 12));
  c.globalAlpha = 0.85 + 0.15 * Math.min(1, u * 10);
  c.fillRect(0, -rows.length * font * 1.45 - 6, 53, 6);
  c.fillStyle = "#fff";
  rows.forEach((line, j) =>
    c.fillText(line, 0, (j + 1 - rows.length) * font * 1.45, 448),
  );
  c.restore();
}
function show(v) {
  t = Math.max(0, Math.min(duration(), v));
  $("seek").max = duration();
  $("seek").value = t;
  $("time").textContent = t.toFixed(1) + " / " + duration() + " s";
  draw(c, t, 540);
}
function pause() {
  playing = false;
  source?.stop();
  source = null;
  $("play").textContent = "Play";
}
function tick() {
  if (!playing) return;
  show((performance.now() - start) / 1000);
  if (t >= duration()) pause();
  else requestAnimationFrame(tick);
}
$("play").onclick = () => {
  if (playing) return pause();
  if (t >= duration()) t = 0;
  if (sound && t < sound.duration) {
    ctx.resume();
    source = ctx.createBufferSource();
    source.buffer = sound;
    source.connect(ctx.destination);
    source.start(0, t);
  }
  playing = true;
  start = performance.now() - t * 1000;
  $("play").textContent = "Pause";
  tick();
};
$("seek").oninput = (e) => {
  pause();
  show(+e.target.value);
};
for (let id of ["brand", "story", "secs", "look"])
  $(id).oninput = () => {
    pause();
    show(t);
  };
$("photos").onchange = async (e) => {
  pause();
  try {
    let a = await Promise.all(
      [...e.target.files].map((f) => createImageBitmap(f)),
    );
    images.forEach((x) => x.close());
    images = a;
    show(0);
  } catch {
    say("Unable to read photos. Try JPEG or PNG.");
  }
};
$("voice").onchange = async (e) => {
  pause();
  sound = null;
  let f = e.target.files[0];
  $("length").textContent = "No audio";
  if (!f) return;
  try {
    ctx ??= new AudioContext({ sampleRate: 48000 });
    sound = await ctx.decodeAudioData(await f.arrayBuffer());
    $("length").textContent =
      sound.duration.toFixed(1) + " s · trimmed to film length";
  } catch {
    say("Cannot decode this audio. Try WAV.");
  }
};
function download(blob, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$("cover").onclick = () => canvas.toBlob((b) => download(b, "cover.png"));
$("srt").onclick = () => {
  let stamp = (i) =>
    new Date(i * +$("secs").value * 1000).toISOString().slice(11, 19) + ",000";
  download(
    new Blob([
      lines()
        .map((x, i) =>
          [i + 1, stamp(i) + " --> " + stamp(i + 1), x, ""].join("\n"),
        )
        .join("\n"),
    ]),
    "captions.srt",
  );
};
$("load").click();
$("cancel").onclick = () => (stop = true);
$("render").onclick = async () => {
  pause();
  let d = duration(),
    w = +$("size").value,
    h = (w * 16) / 9;
  if (!d || d > 180 || lines().some((l) => l.length > 170))
    return say("Use 1–180 seconds and up to 170 characters per scene.");
  stop = false;
  busy = true;
  $("controls").disabled =
    $("play").disabled =
    $("seek").disabled =
    $("trends").disabled =
      true;
  $("cancel").hidden = false;
  let v,
    a,
    err,
    save = $("save");
  save.hidden = true;
  say("Preparing MP4…");
  let wait = () => new Promise((r) => setTimeout(r, 5));
  function check() {
    if (stop) throw Error("Cancelled");
    if (err) throw err;
  }
  try {
    let vc = {
      codec: "avc1.420028",
      width: w,
      height: h,
      framerate: 24,
      bitrate: w * 5700,
      avc: { format: "avc" },
    };
    if (
      !window.VideoEncoder ||
      !(await VideoEncoder.isConfigSupported(vc)).supported
    )
      throw Error("H.264 unavailable. Use updated Edge or try 720p.");
    let ac = {
      codec: "mp4a.40.2",
      sampleRate: 48000,
      numberOfChannels: 1,
      bitrate: 96000,
    };
    if (sound && !(await AudioEncoder.isConfigSupported(ac)).supported)
      ac.codec = "opus";
    let mux = new Mp4Muxer.Muxer({
      target: new Mp4Muxer.ArrayBufferTarget(),
      video: { codec: "avc", width: w, height: h },
      audio: sound
        ? {
            codec: ac.codec === "opus" ? "opus" : "aac",
            numberOfChannels: 1,
            sampleRate: 48000,
          }
        : undefined,
      fastStart: "in-memory",
      firstTimestampBehavior: "offset",
    });
    if (sound) {
      a = new AudioEncoder({
        output: (b, m) => mux.addAudioChunk(b, m),
        error: (e) => (err = e),
      });
      a.configure(ac);
      for (let p = 0; p < Math.min(sound.length, d * 48000); p += 960) {
        let n = Math.min(960, sound.length - p, d * 48000 - p),
          buf = new Float32Array(n);
        for (let j = 0; j < sound.numberOfChannels; j++) {
          let ch = sound.getChannelData(j);
          for (let k = 0; k < n; k++)
            buf[k] += ch[p + k] / sound.numberOfChannels;
        }
        let f = new AudioData({
          format: "f32",
          sampleRate: 48000,
          numberOfFrames: n,
          numberOfChannels: 1,
          timestamp: Math.round((p * 1e6) / 48000),
          data: buf,
        });
        a.encode(f);
        f.close();
        while (a.encodeQueueSize > 20) {
          await wait();
          check();
        }
      }
      await a.flush();
    }
    let out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    let oc = out.getContext("2d");
    v = new VideoEncoder({
      output: (b, m) => mux.addVideoChunk(b, m),
      error: (e) => (err = e),
    });
    v.configure(vc);
    for (let i = 0; i < 24 * d; i++) {
      check();
      draw(oc, i / 24, w);
      let f = new VideoFrame(out, {
        timestamp: Math.round((i * 1e6) / 24),
        duration: 41667,
      });
      v.encode(f, { keyFrame: i % 48 === 0 });
      f.close();
      if (i % 6 === 0) {
        say("Rendering " + Math.floor((i / (24 * d)) * 100) + "%");
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.drawImage(out, 0, 0, 540, 960);
        await wait();
      }
      while (v.encodeQueueSize > 5) {
        await wait();
        check();
      }
    }
    await v.flush();
    check();
    mux.finalize();
    URL.revokeObjectURL(save.href);
    save.href = URL.createObjectURL(
      new Blob([mux.target.buffer], { type: "video/mp4" }),
    );
    save.hidden = false;
    save.click();
    say("MP4 ready · " + w + " × " + h + (sound ? " · " + ac.codec : ""));
  } catch (e) {
    say(e.message);
  } finally {
    for (let enc of [a, v]) if (enc && enc.state !== "closed") enc.close();
    busy = false;
    $("controls").disabled =
      $("play").disabled =
      $("seek").disabled =
      $("trends").disabled =
        false;
    $("cancel").hidden = true;
    show(0);
  }
};
function tab(r) {
  pause();
  $("editor").style.display = r ? "none" : "";
  $("radar").hidden = !r;
  $("trends").classList.toggle("primary", r);
  $("studio").classList.toggle("primary", !r);
  scrollTo(0, 0);
}
$("studio").onclick = () => tab(false);
$("trends").onclick = () => tab(true);
function results(data, note) {
  $("results").replaceChildren();
  $("msg").textContent = data.length + " results · " + note;
  for (let [title, detail, url] of data) {
    let el = document.createElement("article"),
      button = document.createElement("button"),
      p = document.createElement("p"),
      a = document.createElement("a");
    button.textContent = "Draft story";
    button.onclick = () => {
      let topic = prompt("Your original topic or question", title.slice(0, 80));
      if (!topic) return;
      if (lines().length && !confirm("Replace current script?")) return;
      $("story").value = [
        topic,
        "What would you guess?",
        "[Add a verified clue]",
        "[Reveal the answer]",
        "[Explain why]",
        "What should we explore next?",
      ].join("\n");
      tab(false);
      show(0);
    };
    p.textContent = detail;
    a.textContent = title || "Untitled";
    if (
      /^https:\/\/(www\.)?(instagram\.com|youtube\.com|youtu\.be)\//i.test(url)
    ) {
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
    }
    el.append(button, a, p);
    $("results").append(el);
  }
}
$("csv").onchange = async (e) => {
  if (e.target.files[0]) {
    $("rows").value = await e.target.files[0].text();
    $("rank").click();
  }
};
$("demo").onclick = () => {
  $("rows").value =
    "Reel,Beach quiz (sample),42000,6\nShort,Rain facts (sample),82000,24\nReel,Tea trails (sample),36000,18";
  $("rank").click();
};
$("rank").onclick = () => {
  let data = [],
    bad = 0;
  for (let row of $("rows").value.trim().split(/\r?\n/)) {
    let [platform, title, views, hours, url] = row
      .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
      .map((v) => v.trim().replace(/^"|"$/g, "").replaceAll('""', '"'));
    if (views?.toLowerCase() === "views") continue;
    if (
      !title ||
      !views ||
      !(+views >= 0) ||
      !(+hours > 0) ||
      !Number.isFinite(views / hours)
    ) {
      bad++;
      continue;
    }
    data.push([
      title,
      platform +
        " · " +
        Math.round(views / hours).toLocaleString() +
        " views/h · " +
        views +
        " views in " +
        hours +
        " h",
      url,
      views / hours,
    ]);
  }
  results(
    data.sort((x, y) => y[3] - x[3]),
    "Average views per hour · " + bad + " invalid rows skipped",
  );
};
async function json(url, opts) {
  let r = await fetch(url, { ...opts, signal: AbortSignal.timeout(25000) });
  if (!r.ok)
    throw Error(
      "Request failed (" +
        r.status +
        "). Check credentials, permissions and quota.",
    );
  return r.json();
}
function live(id, fn) {
  $(id).onclick = async () => {
    results([], "Searching…");
    try {
      await fn();
    } catch (e) {
      $("msg").textContent = e.message;
    }
  };
}
live("yt", async () => {
  let key = $("key").value.trim();
  if (!key) throw Error("Enter a YouTube API key or import CSV below.");
  let api = (path, params) =>
    json(
      "https://www.googleapis.com/youtube/v3/" +
        path +
        "?" +
        new URLSearchParams(params),
      { headers: { "X-Goog-Api-Key": key } },
    );
  let s = await api("search", {
    part: "snippet",
    q: $("keyword").value,
    type: "video",
    videoDuration: "short",
    order: "viewCount",
    regionCode: "IN",
    publishedAfter: new Date(
      Date.now() - 86400000 * +$("days").value,
    ).toISOString(),
    maxResults: 50,
  });
  if (!s.items.length) return results([], "Try another topic");
  let v = await api("videos", {
    part: "snippet,contentDetails,statistics",
    id: s.items.map((x) => x.id.videoId).join(","),
  });
  results(
    v.items
      .filter((x) => {
        let m = /^PT(?:(\d+)M)?(?:(\d+)S)?$/.exec(x.contentDetails.duration);
        return m && 60 * (m[1] || 0) + Number(m[2] || 0) <= 180;
      })
      .sort((a, b) => b.statistics.viewCount - a.statistics.viewCount)
      .map((x) => [
        x.snippet.title,
        "YouTube · " +
          x.snippet.channelTitle +
          " · " +
          x.statistics.viewCount +
          " views · " +
          x.snippet.publishedAt.slice(0, 10),
        "https://www.youtube.com/shorts/" + x.id,
      ]),
    "YouTube candidates by views",
  );
});
live("ig", async () => {
  let r = await json("/meta", {
    method: "POST",
    body: JSON.stringify({
      user: $("iguser").value.trim(),
      token: $("token").value.trim(),
      target: $("target").value.trim().replace(/^@/, ""),
    }),
  });
  let list = r.business_discovery?.media?.data || [];
  results(
    list
      .filter(
        (x) =>
          x.media_product_type === "REELS" || x.permalink?.includes("/reel/"),
      )
      .sort((a, b) => (b.like_count ?? -1) - (a.like_count ?? -1))
      .map((x) => [
        x.caption?.slice(0, 100) || "Reel",
        "Instagram · " +
          (x.like_count ?? "hidden") +
          " likes · " +
          x.timestamp.slice(0, 10),
        x.permalink,
      ]),
    "Reels by likes among latest 50 posts",
  );
});
