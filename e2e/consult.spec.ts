import { test, expect } from "@playwright/test";

const PIXEL_ID = "2076228369761544";

function isPixelEvent(url: string, event: string): boolean {
  const lower = url.toLowerCase();
  if (!/facebook\.com\/tr|facebook\.com\/privacy_sandbox\/pixel/i.test(url)) return false;
  return lower.includes(`ev=${event.toLowerCase()}`) || lower.includes(`event_name=${event.toLowerCase()}`) || lower.includes(event.toLowerCase());
}

test("consult landing opens messenger and sends PageView plus Contact", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop only");

  const networkUrls: string[] = [];
  page.on("request", (req) => {
    networkUrls.push(req.url());
  });

  await page.addInitScript(() => {
    const w = window as Window & {
      __rdChannelCommands?: unknown[][];
      __rdFbqTracks?: unknown[][];
      ChannelIO?: ((...args: unknown[]) => void) & { q?: unknown[][]; c?: (a: unknown[]) => void; __rdHooked?: boolean };
      fbq?: ((...args: unknown[]) => void) & { __rdHooked?: boolean; queue?: unknown[]; callMethod?: (...args: unknown[]) => void };
    };
    w.__rdChannelCommands = [];
    w.__rdFbqTracks = [];

    let innerChannel = w.ChannelIO;
    const wrapChannel = (fn: NonNullable<typeof w.ChannelIO>) => {
      if (fn.__rdHooked) return fn;
      const wrapped = ((...args: unknown[]) => {
        w.__rdChannelCommands!.push(args);
        return fn.apply(fn, args);
      }) as typeof fn;
      wrapped.q = fn.q;
      wrapped.c = fn.c;
      wrapped.__rdHooked = true;
      return wrapped;
    };
    Object.defineProperty(w, "ChannelIO", {
      configurable: true,
      enumerable: true,
      get() {
        return innerChannel;
      },
      set(fn: typeof innerChannel) {
        innerChannel = typeof fn === "function" ? wrapChannel(fn) : fn;
      },
    });

    let innerFbq = w.fbq;
    const wrapFbq = (fn: NonNullable<typeof w.fbq>) => {
      if (fn.__rdHooked) return fn;
      const wrapped = ((...args: unknown[]) => {
        w.__rdFbqTracks!.push(args);
        return fn.apply(fn, args);
      }) as typeof fn;
      Object.assign(wrapped, fn);
      wrapped.__rdHooked = true;
      return wrapped;
    };
    Object.defineProperty(w, "fbq", {
      configurable: true,
      enumerable: true,
      get() {
        return innerFbq;
      },
      set(fn: typeof innerFbq) {
        innerFbq = typeof fn === "function" ? wrapFbq(fn) : fn;
      },
    });
  });

  await page.goto("/consult?utm_source=facebook&utm_medium=paid&utm_campaign=consult-test&fbclid=testclid", {
    waitUntil: "domcontentloaded",
  });

  await expect(page.getByTestId("consult-page")).toBeVisible();
  await expect(page.getByRole("heading", { name: "어린이 초보 스키·보드 강습" })).toBeVisible();
  const resorts = page.getByTestId("consult-resorts");
  await expect(resorts).toContainText("하이원");
  await expect(resorts).toContainText("비발디");
  await expect(resorts).toContainText("웰리힐리");
  await expect(resorts).toContainText("용평");
  await expect(resorts).toContainText("지산");
  await expect(page.getByTestId("consult-open")).toHaveText("상담하기");
  await expect(page.getByTestId("consult-page")).not.toContainText("만원");
  await expect(page.getByTestId("consult-page")).not.toContainText("가격");

  const attribution = await page.evaluate(() => window.sessionStorage.getItem("rd_ad_attribution"));
  expect(attribution).toContain("facebook");
  expect(attribution).toContain("consult-test");
  expect(attribution).toContain("testclid");

  await expect.poll(async () => {
    return page.evaluate(() => {
      const cmds = (window as Window & { __rdChannelCommands?: unknown[][] }).__rdChannelCommands ?? [];
      return cmds.some((c) => c[0] === "showMessenger") || Boolean(document.querySelector("#ch-plugin, #ch-plugin-entry, iframe[src*='channel.io']"));
    });
  }, { timeout: 20000 }).toBeTruthy();

  await expect.poll(async () => {
    return page.evaluate(() => {
      const cmds = (window as Window & { __rdChannelCommands?: unknown[][] }).__rdChannelCommands ?? [];
      const names = cmds.map((c) => String(c[0]));
      return names.includes("onChatCreated") && names.includes("onShowMessenger") && names.includes("boot");
    });
  }, { timeout: 20000 }).toBeTruthy();

  await expect.poll(() => {
    return networkUrls.some((url) => url.includes("fbevents.js") || url.includes(`signals/config/${PIXEL_ID}`));
  }, { timeout: 20000 }).toBeTruthy();

  await expect.poll(async () => {
    return page.evaluate(() => {
      const tracks = (window as Window & { __rdFbqTracks?: unknown[][] }).__rdFbqTracks ?? [];
      return tracks.some((args) => args[0] === "track" && args[1] === "PageView");
    });
  }, { timeout: 20000 }).toBeTruthy();

  const contactFired = await page.evaluate(() => {
    const tracks = (window as Window & { __rdFbqTracks?: unknown[][] }).__rdFbqTracks ?? [];
    return tracks.some((args) => args[0] === "track" && args[1] === "Contact");
  });
  if (!contactFired) {
    await page.getByTestId("consult-open").click();
  }

  const contactAfterClick = await page.evaluate(async () => {
    const tracksOf = () => ((window as Window & { __rdFbqTracks?: unknown[][] }).__rdFbqTracks ?? []);
    if (tracksOf().some((args) => args[0] === "track" && args[1] === "Contact")) return true;
    await new Promise((r) => setTimeout(r, 2000));
    if (tracksOf().some((args) => args[0] === "track" && args[1] === "Contact")) return true;
    const cmds = (window as Window & { __rdChannelCommands?: unknown[][] }).__rdChannelCommands ?? [];
    const listener = cmds.find((c) => c[0] === "onShowMessenger")?.[1];
    if (typeof listener === "function") listener();
    return tracksOf().some((args) => args[0] === "track" && args[1] === "Contact");
  });
  expect(contactAfterClick, "onShowMessenger listener should fire Contact").toBeTruthy();

  const trPageView = networkUrls.some((url) => isPixelEvent(url, "PageView"));
  const trContact = networkUrls.some((url) => isPixelEvent(url, "Contact"));
  const trLead = networkUrls.some((url) => isPixelEvent(url, "Lead"));
  const fbqLead = await page.evaluate(() => {
    const tracks = (window as Window & { __rdFbqTracks?: unknown[][] }).__rdFbqTracks ?? [];
    return tracks.some((args) => args[0] === "track" && args[1] === "Lead");
  });

  test.info().annotations.push({
    type: "pixel-network",
    description: JSON.stringify({ trPageView, trContact, trLead, configLoaded: networkUrls.some((url) => url.includes(`signals/config/${PIXEL_ID}`)) }),
  });

  expect(trLead).toBeFalsy();
  expect(fbqLead).toBeFalsy();
});
