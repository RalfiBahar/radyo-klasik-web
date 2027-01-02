// Run after a production build. All station data is supplied in the browser,
// so CI never needs listener credentials or access to a radio server.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:3187";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3187"],
  { stdio: "inherit" });
const newest = {
  id: "latest", title: "İstanbul in the morning", artist: "A. Demir",
  date: "2026-05-16T18:00:00Z", duration: 5400, stream: "recording/recordings/test.mp3",
};
const older = {
  ...newest, id: "earlier", title: "Evening concert " + "W".repeat(75), duration: 7200,
  artist: "B. Kaya", date: "2026-04-15T20:00:00Z",
};
let browser;
try {
  let ready = false;
  for (let n = 0; n < 60 && !ready; n++) {
    assert.equal(server.exitCode, null, "Test server exited");
    await sleep(250);
    ready = await fetch(origin).then(r => r.ok).catch(() => false);
  }
  assert(ready, "Test server did not start");
  browser = await chromium.launch({ channel: "chrome", headless: true });
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: width === 320 ? 568 : 850 } });
    page.setDefaultTimeout(8000);
    const failures = [];
    page.on("pageerror", err => failures.push(err.message));
    let recordings = [newest, older];
    let announcement = "Test announcement";
    let nowPlaying = { title: "On air test", artist: "Radio" };
    let archiveRequests = 0;
    const parallel = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "feature/self-hosted-streaming";
    await page.route("**/*", route => {
      const address = new URL(route.request().url());
      if (parallel && address.origin !== origin && address.origin !== "https://api-next.radyoklasik.online" &&
          address.origin !== "https://stream.radyoklasik.online") failures.push("Unexpected preview origin " + address.origin);
      if (address.pathname === "/recording/recordings") {
        archiveRequests++;
        if (address.searchParams.get("limit") !== "8") failures.push("Expected an eight-show archive request");
      }
      if (address.pathname === "/playout/nowplaying" && address.searchParams.get("view") !== "listener")
        failures.push("Expected the web listener metadata view");
      const replies = {
        "/auth/generate_token": { access_token: "test" },
        "/listener-token": { access_token: "test" },
        "/playout/nowplaying": nowPlaying,
        "/recording/announcement": { announcement },
        "/recording/recordings": { recordings },
        "/chat/chats": { chats: [] },
      };
      if (Object.hasOwn(replies, address.pathname)) {
        return route.fulfill({ json: replies[address.pathname], headers: {
          "access-control-allow-origin": origin,
          "access-control-allow-headers": "authorization, content-type",
          "access-control-allow-methods": "GET, POST, OPTIONS",
        } });
      }
      if (address.pathname === "/broken-cover.png") return route.fulfill({ status: 404 });
      if (address.origin === origin) return route.continue();
      return route.abort();
    });
    const button = name => page.getByRole("button", { name, exact: true });
    const announcements = page.getByRole("region", { name: "Announcements" });
    const noAnnouncements = async () => {
      assert.equal(await button("Announcements").count(), 0);
      assert.equal(await announcements.count(), 0);
    };
    const fits = async () => {
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width,
        "Horizontal overflow at " + width + " on " + new URL(page.url()).pathname);
    };
    await page.goto(origin);
    if (parallel) {
      await page.getByText("TEST SITE", { exact: true }).waitFor();
      assert.match(await page.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
      assert.equal(await page.locator('script[src*="googletagmanager"]').count(), 0);
    }
    await announcements.getByText(announcement).waitFor();
    await button("Listen live").waitFor();
    const clock = page.locator(".station-clock");
    await page.waitForFunction(() => document.querySelector(".station-clock")?.textContent.length === 8);
    const pos = await clock.boundingBox();
    assert(Math.abs(pos.x + pos.width / 2 - width / 2) < 2, "Clock off centre at " + width);
    assert(await clock.evaluate(el => el.previousElementSibling.getBoundingClientRect().right <= el.getBoundingClientRect().left &&
      el.nextElementSibling.getBoundingClientRect().left >= el.getBoundingClientRect().right));
    await fits();
    assert(await announcements.evaluate(section => section.getBoundingClientRect().bottom <=
      document.querySelector(".live-player").getBoundingClientRect().top), "Announcement obscured at " + width);
    assert.equal(archiveRequests, 0);
    assert.equal(await page.locator(".episode, .latest").count(), 0);
    assert.equal(await button("Announcements").count(), 0);
    if (width === 390) {
      // Exercise real MediaMetadata and image decoding without opening a stream.
      await page.clock.install();
      await page.reload();
      await page.getByRole("heading", { name: nowPlaying.title }).waitFor();
      await page.evaluate(() => {
        window.playCalls = 0;
        document.querySelector("audio").play = async function () {
          window.playCalls++;
          this.dispatchEvent(new Event("playing"));
        };
      });
      const before = await clock.innerText();
      await page.clock.fastForward(2000);
      assert.notEqual(await clock.innerText(), before);
      await button("Listen live").click();
      const checkCover = async (title, size, type) => {
        await page.waitForFunction(({ title, size }) => {
          const m = navigator.mediaSession.metadata;
          return m?.title === title && m.artwork[0]?.sizes === size + "x" + size;
        }, { title, size });
        const result = await page.evaluate(async () => {
          const { src, type } = navigator.mediaSession.metadata.artwork[0];
          const img = new Image();
          img.src = src;
          await img.decode();
          return [img.naturalWidth, img.naturalHeight, type, src.endsWith("/station-cover.png")];
        });
        assert.deepEqual(result, [size, size, type, type === "image/png"]);
      };
      await checkCover(nowPlaying.title, 1024, "image/png");
      nowPlaying = { title: "Track with a cover", thumb: "/album.png" };
      await page.clock.fastForward(31000);
      await checkCover(nowPlaying.title, 512, "image/jpeg");
      // The listener API clears the public fields during an announcement or silence.
      nowPlaying = { title: null, artist: null, album: null, thumb: null };
      await page.clock.fastForward(5100);
      await page.getByRole("heading", { name: "Radyo Klasik", exact: true }).waitFor();
      assert.equal(await page.locator(".presenter").innerText(), "Classical music for everyone");
      assert.equal(await page.locator(".live-info .album").count(), 0);
      await page.locator(".live-record").waitFor();
      await checkCover("Radyo Klasik", 1024, "image/png");
      assert.equal(await page.evaluate(() => navigator.mediaSession.metadata.artist), "Live radio");
      nowPlaying = { title: "Broken cover", thumb: "/broken-cover.png" };
      await page.clock.fastForward(5100);
      await checkCover(nowPlaying.title, 1024, "image/png");
      await page.evaluate(() => document.querySelector("audio").dispatchEvent(new Event("error")));
      await page.getByText("Playback failed. Press play to retry.").waitFor();
      await page.evaluate(() => window.dispatchEvent(new Event("online")));
      await page.clock.fastForward(90000);
      assert.equal(await page.evaluate(() => window.playCalls), 1);
      await button("Listen live").click();
      assert.equal(await page.evaluate(() => window.playCalls), 2);
      nowPlaying = { title: "On air test", artist: "Radio" };
    }
    await page.goto(origin + "/recordings/latest");
    await page.getByRole("heading", { name: newest.title }).waitFor();
    await page.getByText("1:30:00", { exact: true }).waitFor();
    await noAnnouncements();
    await fits();
    await button("Save " + newest.title).click();
    await page.getByText("Back to archive").click();
    await button("Saved").click();
    const rows = page.locator(".episode");
    await rows.first().waitFor();
    await noAnnouncements();
    assert.equal(await rows.count(), 1);
    await button("Saved").click();
    await page.getByLabel("Sort recordings").selectOption("long");
    assert.match(await rows.first().innerText(), /Evening concert/);
    await fits();
    const input = page.getByLabel("Search recordings");
    await input.fill("istanbul");
    assert.equal(await rows.count(), 1);
    await input.fill("missing");
    await page.getByText("No matches").waitFor();
    await button("Clear search").click();
    announcement = "";
    await page.locator('nav a[href="/"]').click();
    await page.getByRole("heading", { name: "On air test" }).waitFor();
    await announcements.getByText("No announcements right now.").waitFor();
    assert.equal(await page.locator(".episode, .latest").count(), 0);
    await fits();
    await button("Chat").click();
    await page.getByRole("dialog", { name: "Listener chat" }).waitFor();
    await page.keyboard.press("Escape");
    await page.locator('nav a[href="/landing"]').click();
    await page.locator(".about").waitFor();
    await noAnnouncements();
    await fits();
    // Return extra rows to check the cap even if a cached endpoint ignores limit.
    recordings = Array.from({ length: 9 }, (_, i) => ({
      ...newest, id: "show-" + i, title: "Programme " + i,
      date: new Date(Date.UTC(2026, 4, 15 - i)).toISOString(), duration: 3600 + i,
    }));
    await page.evaluate(() => localStorage.setItem("klasik.saved", JSON.stringify(["show-7", "show-8"])));
    await page.goto(origin + "/recordings");
    await page.locator(".feature h2").waitFor();
    assert.equal(await page.locator(".feature h2").innerText(), "Programme 0");
    assert.equal(await rows.count(), 7);
    await fits();
    await button("Saved").click();
    assert.equal(await rows.count(), 1);
    assert.equal(await rows.first().locator("strong").innerText(), "Programme 7");
    await button("Saved").click();
    for (const sort of ["old", "long"]) {
      await page.getByLabel("Sort recordings").selectOption(sort);
      assert.equal(await rows.count(), 8);
      assert.equal(await rows.first().locator("strong").innerText(), "Programme 7");
    }
    await input.fill("Programme 8");
    await page.getByText("No matches").waitFor();
    await page.goto(origin + "/recordings/show-7");
    await page.getByRole("heading", { name: "Programme 7" }).waitFor();
    recordings.unshift(newest);
    await page.reload();
    await page.getByText("Recording unavailable").waitFor();
    recordings = [];
    await page.goto(origin + "/recordings");
    await page.getByText("No recordings yet").waitFor();
    await page.goto(origin + "/recordings/deleted");
    await page.getByText("Recording unavailable").waitFor();
    nowPlaying = {
      title: "Symphony No. 9 in E minor, Op. 95, III. Molto vivace",
      artist: "Antonín Dvořák", album: "From the New World",
    };
    announcement = "Join us on Sunday for a live programme of music from Prague, Vienna and Budapest. " +
      "Listen from 15:00 Istanbul time or catch up in the archive after the show.";
    await page.goto(origin);
    await page.getByRole("heading", { name: nowPlaying.title }).waitFor();
    await announcements.getByText(announcement).waitFor();
    await fits();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(() => document.querySelector(".live-announcement").getBoundingClientRect().bottom <=
      document.querySelector(".live-player").getBoundingClientRect().top + 1);
    assert.deepEqual(failures, []);
    await page.close();
    console.log("Listener passed at " + width + "px");
  }
} finally {
  await browser?.close();
  if (server.exitCode === null && server.signalCode === null) {
    const exited = once(server, "exit");
    server.kill();
    await exited;
  }
}
