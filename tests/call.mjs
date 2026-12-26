import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const db = "tests/.local";
mkdirSync(db, { recursive: true });
const children = [];
function run(cmd, args, env = {}, cwd = ".") {
  const child = spawn(cmd, args, {
    windowsHide: true,
    cwd,
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "inherit"],
  });
  children.push(child);
  child.stdout.on("data", (data) => {
    if (cmd === "node") console.log(String(data).slice(0, 100));
  });
  child.on("exit", (code) => console.log(cmd, code));
}
const sleep = (t) => new Promise((r) => setTimeout(r, t));
let browser;
try {
  run("mongod", [
    "--dbpath",
    db,
    "--bind_ip",
    "127.0.0.1",
    "--port",
    "27942",
    "--logpath",
    db + "/test.log",
  ]);
  run("node", ["backend/src/app.js"], {
    MONGODB_URI: "mongodb://127.0.0.1:27942/meet" + Date.now(),
    PORT: "3198",
  });
  run(
    "node",
    [
      "node_modules/vite/bin/vite.js",

      "--host",
      "127.0.0.1",
      "--port",
      "5198",
      "--strictPort",
    ],
    { VITE_BACKEND_URL: "http://127.0.0.1:3198", VITE_GOOGLE_CLIENT_ID: "" },
    "frontend",
  );
  browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  const a = await browser.newPage({ viewport: { width: 1340, height: 850 } }),
    b = await browser.newPage({
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
    });
  const errors = [];
  for (const p of [a, b]) {
    p.setDefaultTimeout(15000);
    await p.addInitScript(() => {
      const media = navigator.mediaDevices;
      const get = media.getUserMedia.bind(media);
      media.getUserMedia = async (opts) => {
        const stream = opts.audio
          ? await get({ audio: true })
          : new MediaStream();
        if (opts.video) {
          const c = document.createElement("canvas");
          c.width = 640;
          c.height = 360;
          const ctx = c.getContext("2d");
          setInterval(() => {
            ctx.fillStyle = "navy";
            ctx.fillRect(0, 0, 640, 360);
            ctx.fillStyle = "white";
            ctx.fillText(Date.now(), 55, 55);
          }, 80);
          stream.addTrack(c.captureStream(12).getVideoTracks()[0]);
        }
        return stream;
      };
    });
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 200));
    });
    await p.route("https://fonts.**/*", (r) =>
      r.fulfill({ contentType: "text/css", body: "" }),
    );
  }
  const base = "http://127.0.0.1:5198/";
  async function check(p, label) {
    const dims = await p.evaluate(() => [
      document.documentElement.scrollWidth,
      innerWidth,
    ]);
    console.log(label, dims);
    await p.screenshot({ path: db + "/" + label + ".png", fullPage: true });
    assert.equal(dims[0], dims[1]);
  }
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(base);
      if (!(await fetch("http://127.0.0.1:3198/")).ok)
        throw new Error("Database unavailable");
      break;
    } catch {
      await sleep(500);
    }
  }
  await Promise.all([a.goto(base), b.goto(base)]);
  await a.waitForSelector(".hero");
  await b.waitForSelector(".hero");
  await check(a, "desktop");
  await check(b, "mobile");
  await a.click("a[href='/auth?new']");
  await a.fill("[name=name]", "Alice");
  const email = "alice" + Date.now() + "@example.com";
  await a.fill("[name=email]", email);
  await a.fill("[name=password]", "test-Example243");
  await a.click("form button");
  await a.fill("[name=title]", "Weekly sync");
  await a.click(".columns button");
  await a.waitForSelector(".joinButton");
  const room = a.url();
  await a.click(".joinButton");
  async function guest() {
    await b.goto(room);
    await b.fill(".lobbyNameField input", "Bob");
    await check(b, "lobby");
    await b.click(".joinButton");
    await sleep(1900);
    for (const p of [a, b]) {
      console.log(
        await p.evaluate(() => [
          document.body.innerText.slice(0, 200),
          document
            .querySelector(".remoteTile video")
            ?.srcObject?.getTracks()
            .map((t) => [t.kind, t.muted]),
        ]),
      );
      await p.waitForFunction(
        () => document.querySelector(".remoteTile video")?.videoWidth > 0,
      );
      assert.equal(await p.locator(".remoteTile").count(), 1);
      assert.equal(
        await p
          .locator(".remoteTile video")
          .evaluate((v) => v.srcObject.getTracks().length),
        2,
      );
    }
    await check(b, "phonecall");
    await check(a, "desktopcall");
  }
  await guest();
  await b.click("[aria-label='Toggle chat sidebar']");
  await b.fill(".chatInput", "Hello");
  await b.click(".chatSendBtn");
  await check(b, "chat");
  await a.click("[aria-label='Toggle chat sidebar']");
  await a.waitForSelector(".bubbleText");
  await b.click("[aria-label='Toggle chat sidebar']");
  await b.click("[aria-label='Leave call']");
  await a.waitForSelector(".remoteTile", { state: "detached" });
  await guest();
  await b.click("[aria-label='Reactions']");
  await b.getByRole("button", { name: "👏" }).click();
  await a.waitForSelector(".reactionFeed div");
  await a.click("[aria-label='End meeting']");
  await a.getByRole("button", { name: "End for everyone" }).click();
  await b.getByText("Meeting ended", { exact: true }).waitFor();
  await b.goto(base + "auth?new");
  await b.fill("[name=name]", "Bob");
  await b.fill("[name=email]", "bob" + Date.now() + "@example.com");
  await b.fill("[name=password]", "test-Example243");
  await b.click("form button");
  await b.fill("[name=code]", room.split("/").pop());
  await b.click(".columns section:nth-child(2) button");
  await b.waitForSelector(".meetingInvalidState");
  assert.equal(await b.locator(".joinButton").count(), 0);
  await b.goto(room);
  await b.waitForSelector(".meetingInvalidState");
  await a.click("a[href='/history']");
  await a.waitForSelector("article");
  assert.equal(await a.locator("article b").innerText(), "Weekly sync");
  assert.equal(await a.locator("article").count(), 1);
  await a.setViewportSize({ width: 320, height: 700 });
  await check(a, "history");
  assert.equal(await a.locator("article .statusEnded").count(), 1);
  await a.click("nav button");
  await a.waitForURL(base + "auth");
  await a.goto(base + "history");
  await a.fill("[name=email]", email);
  await a.fill("[name=password]", "test-Example243");
  await a.click("form button");
  await a.waitForSelector("article");
  await check(a, "home");
  await a.click("a[href='/settings']");
  await a.getByRole("switch", { name: "Microphone on" }).click();
  await a.reload();
  await a.waitForSelector("[role=switch][aria-checked=false]");
  await check(a, "settings");
  await a.click("a[href='/history']");
  await a.getByText("Start new").click();
  assert.equal(await a.inputValue("[name=title]"), "Weekly sync");
  await a.click(".columns button");
  await a.waitForSelector(".joinButton");
  assert.notEqual(a.url(), room);
  await a.waitForSelector(".lobby-video");
  await a.waitForSelector("[aria-label='Unmute microphone']");
  await b.goto(a.url());
  await b.click(".joinButton");
  await b.waitForSelector("[aria-label='Leave call']");
  const endpoint =
    "http://127.0.0.1:3198/api/v1/users/rooms/" +
    a.url().split("/").pop() +
    "/end";
  const auth = await b.evaluate(
    () => JSON.parse(localStorage.getItem("meetup.session")).token,
  );
  const denied = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: "Bearer " + auth },
  });
  assert.equal(denied.status, 403);
  await a.click(".joinButton");
  await a.click("[aria-label='End meeting']");
  await a.getByRole("button", { name: "End for everyone" }).click();
  await b.getByText("Meeting ended", { exact: true }).waitFor();
  await b.goto(base + "history");
  await b.waitForSelector("article .statusEnded");
  assert.equal(await b.locator("article").count(), 1);

  assert.equal(errors.length, 0);
  console.log("PASS");
} finally {
  await browser?.close();
  children.forEach((c) => c.kill());
}
