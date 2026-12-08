import { expect, test, type Page } from "@playwright/test";

const IG_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 330.0.0.30.109 (iPhone14,5; iOS 17_5; ko_KR; ko-KR; scale=3.00; 1170x2532; 600000000)";

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const mobileUse = {
  userAgent: IG_UA,
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};

type Cmd = [string, ...unknown[]];
type W = Window & {
  __cmds: Cmd[];
  __fbq: unknown[][];
  __ch: Record<string, () => void>;
  __openDelay: number;
  fbq?: (...a: unknown[]) => void;
};

/** 채널톡 대신 같은 페이지 안에 뜨는 가짜 위젯(실제 서버 없이 호출 순서만 확인). */
async function installFakes(page: Page, openDelayMs: number) {
  await page.addInitScript((delay: number) => {
    const w = window as unknown as W;
    w.__cmds = [];
    w.__fbq = [];
    w.__ch = {};
    w.__openDelay = delay;
    const fbq = (...a: unknown[]) => {
      w.__fbq.push(a);
    };
    w.fbq = fbq;
    const handlers: Record<string, () => void> = {};
    let booted = false;
    const show = () => {
      if (!document.getElementById("fake-ch")) {
        const d = document.createElement("div");
        d.id = "fake-ch";
        d.textContent = "채널톡 상담창";
        d.style.cssText =
          "position:fixed;left:0;right:0;bottom:0;height:70vh;z-index:99999;background:#fff;border:1px solid #ccc";
        document.body.appendChild(d);
      }
      handlers["onShowMessenger"]?.();
    };
    const fn = (...args: unknown[]) => {
      const name = args[0] as string;
      w.__cmds.push([name, ...args.slice(1).filter((x) => typeof x !== "function")]);
      if (name.startsWith("on") && typeof args[1] === "function") {
        handlers[name] = args[1] as () => void;
      } else if (name === "boot") {
        const cb = args[2] as ((e: unknown) => void) | undefined;
        setTimeout(() => {
          booted = true;
          cb?.(null);
        }, 200);
      } else if (name === "openChat" || name === "showMessenger") {
        if (!booted) return;
        setTimeout(show, w.__openDelay);
      } else if (name === "hideMessenger") {
        document.getElementById("fake-ch")?.remove();
        handlers["onHideMessenger"]?.();
      }
    };
    w.__ch = {
      chatCreated: () => handlers["onChatCreated"]?.(),
    };
    (window as unknown as { ChannelIO: unknown }).ChannelIO = fn;
  }, openDelayMs);
}

const URL =
  "/lp?utm_source=instagram&utm_medium=paid&utm_campaign=lp-test&fbclid=testclid";

test.describe("모바일(인스타 인앱)", () => {
test.use(mobileUse);

test("/lp: 내용·노이인덱스·링크 없음", async ({ page }) => {
  await installFakes(page, 100);
  await page.goto(URL);
  await expect(page.getByTestId("lp-page")).toBeVisible();
  await expect(page.locator("h1")).toContainText("우리 아이 첫 스키·보드");
  await expect(page.getByTestId("lp-points").locator("li, article, div").first()).toBeVisible();
  const price = page.getByTestId("lp-price");
  await expect(price).toContainText("7만원");
  await expect(price).toContainText("4.5만원");
  await expect(price).toContainText("약 3.7만원");
  await expect(price).toContainText("패찰비");
  await expect(page.getByTestId("lp-reviews")).toBeVisible();
  expect(await page.locator("a").count()).toBe(0);
  expect(await page.locator("header, footer, nav").count()).toBe(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const text = await page.locator("body").innerText();
  expect(text).not.toMatch(/\d{2,3}-\d{3,4}-\d{4}/);
  const smallest = await page.evaluate(() =>
    Math.min(
      ...[...document.querySelectorAll("body *")]
        .filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()))
        .map((e) => parseFloat(getComputedStyle(e).fontSize)),
    ),
  );
  expect(smallest).toBeGreaterThanOrEqual(12);
});

test("/lp 모바일: 자동으로 열지 않고, 버튼을 눌러야 연다. 버튼 Contact·대화 Lead 각 1회", async ({ page }) => {
  const popups: string[] = [];
  page.on("popup", (p) => popups.push(p.url()));
  await installFakes(page, 300);
  await page.goto(URL);
  await expect(page.getByTestId("lp-page")).toBeVisible();
  // 자동 열기 재시도(최대 8회 × 1.5초)가 끝날 만큼 기다린다.
  await page.waitForTimeout(6000);
  const cmds = async () =>
    page.evaluate(() => (window as unknown as W).__cmds.map((c) => c[0]));
  let c = await cmds();
  expect(c).toContain("boot");
  expect(c).not.toContain("openChat");
  expect(c).not.toContain("showMessenger");
  await expect(page.locator("#fake-ch")).toHaveCount(0);
  const boot = await page.evaluate(() =>
    (window as unknown as W).__cmds.find((x) => x[0] === "boot"),
  );
  const opts = JSON.stringify(boot?.[1]);
  expect(opts).toContain("instagram");
  expect(opts).toContain("testclid");
  expect(opts).toContain("hideChannelButtonOnBoot");
  let fbq = await page.evaluate(() => (window as unknown as W).__fbq);
  expect(fbq.some((x) => x[0] === "track" && x[1] === "PageView")).toBe(true);
  expect(fbq.some((x) => x[1] === "Contact" || x[1] === "Lead")).toBe(false);

  // 버튼 → 열기 + Contact 1회
  await page.getByTestId("lp-open").click();
  await expect(page.locator("#fake-ch")).toBeVisible({ timeout: 10000 });
  await page.getByTestId("lp-open").click({ force: true }).catch(() => {});
  fbq = await page.evaluate(() => (window as unknown as W).__fbq);
  expect(fbq.filter((x) => x[1] === "Contact").length).toBe(1);
  expect(fbq.filter((x) => x[1] === "Lead").length).toBe(0);

  // 첫 대화 → Lead 1회, Contact 중복 없음
  await page.evaluate(() => (window as unknown as W).__ch.chatCreated());
  await page.evaluate(() => (window as unknown as W).__ch.chatCreated());
  fbq = await page.evaluate(() => (window as unknown as W).__fbq);
  expect(fbq.filter((x) => x[1] === "Contact").length).toBe(1);
  expect(fbq.filter((x) => x[1] === "Lead").length).toBe(1);
  expect(fbq.filter((x) => x[1] === "PageView").length).toBe(1);

  expect(new globalThis.URL(page.url()).pathname).toBe("/lp");
  expect(popups).toEqual([]);
  expect(page.context().pages().length).toBe(1);
  c = await cmds();
  expect(c).toContain("openChat");
});
});

test.describe("PC", () => {
  test.use({
    userAgent: DESKTOP_UA,
    viewport: { width: 1440, height: 900 },
    isMobile: false,
    hasTouch: false,
  });

  test("/lp PC: 기존처럼 자동으로 열고, 대화 생성 때 Contact·Lead 각 1회", async ({ page }) => {
    await installFakes(page, 2200);
    await page.goto(URL);
    await expect(page.locator("#fake-ch")).toBeVisible({ timeout: 15000 });
    let fbq = await page.evaluate(() => (window as unknown as W).__fbq);
    expect(fbq.some((x) => x[1] === "Contact" || x[1] === "Lead")).toBe(false);
    await page.getByTestId("lp-open").click({ force: true });
    fbq = await page.evaluate(() => (window as unknown as W).__fbq);
    // PC 버튼은 Contact를 보내지 않는다(기존 동작).
    expect(fbq.some((x) => x[1] === "Contact")).toBe(false);
    await page.evaluate(() => (window as unknown as W).__ch.chatCreated());
    await page.evaluate(() => (window as unknown as W).__ch.chatCreated());
    fbq = await page.evaluate(() => (window as unknown as W).__fbq);
    expect(fbq.filter((x) => x[1] === "Contact").length).toBe(1);
    expect(fbq.filter((x) => x[1] === "Lead").length).toBe(1);
  });
});
