import assert from "node:assert/strict";
import {
  CHANNELTALK_LANGUAGE,
  DEFAULT_CHANNELTALK_PLUGIN_KEY,
  captureAdAttribution,
  getChannelTalkBootOptions,
  getChannelTalkPluginKey,
  isChannelTalkEnabled,
  mergeAdAttribution,
  parseAdAttribution,
  registerChannelTalkPixelEvents,
  shouldAutoOpenChannelTalk,
  shouldHideChannelTalk,
  shouldOffsetChannelTalkForMobileCta,
  toChannelTalkPage,
  toChannelTalkProfile,
} from "./channeltalk";

assert.equal(getChannelTalkPluginKey(undefined), DEFAULT_CHANNELTALK_PLUGIN_KEY);
assert.equal(getChannelTalkPluginKey(""), DEFAULT_CHANNELTALK_PLUGIN_KEY);
assert.equal(getChannelTalkPluginKey("   "), DEFAULT_CHANNELTALK_PLUGIN_KEY);
assert.equal(getChannelTalkPluginKey("custom-key"), "custom-key");
assert.equal(getChannelTalkPluginKey("  custom-key  "), "custom-key");

assert.equal(isChannelTalkEnabled(), true);
assert.equal(isChannelTalkEnabled("x"), true);

assert.equal(CHANNELTALK_LANGUAGE, "ko");
assert.deepEqual(getChannelTalkBootOptions({ pluginKey: "k" }), {
  pluginKey: "k",
  language: "ko",
  hideChannelButtonOnBoot: false,
  trackUtmSource: true,
});
assert.deepEqual(
  getChannelTalkBootOptions({ pluginKey: "k", hideChannelButtonOnBoot: true }),
  { pluginKey: "k", language: "ko", hideChannelButtonOnBoot: true, trackUtmSource: true },
);
assert.deepEqual(
  getChannelTalkBootOptions({
    pluginKey: "k",
    profile: { utmSource: "fb" },
  }),
  {
    pluginKey: "k",
    language: "ko",
    hideChannelButtonOnBoot: false,
    trackUtmSource: true,
    profile: { utmSource: "fb" },
  },
);

assert.equal(shouldHideChannelTalk("/book"), true);
assert.equal(shouldHideChannelTalk("/book/success"), true);
assert.equal(shouldHideChannelTalk("/checkout"), true);
assert.equal(shouldHideChannelTalk("/checkout/fail"), true);
assert.equal(shouldHideChannelTalk("/"), false);
assert.equal(shouldHideChannelTalk("/product/1"), false);
assert.equal(shouldHideChannelTalk("/booking"), false);
assert.equal(shouldHideChannelTalk("/consult"), false);

assert.equal(shouldOffsetChannelTalkForMobileCta("/product/abc"), true);
assert.equal(shouldOffsetChannelTalkForMobileCta("/product"), true);
assert.equal(shouldOffsetChannelTalkForMobileCta("/"), false);
assert.equal(shouldOffsetChannelTalkForMobileCta("/book"), false);
assert.equal(shouldOffsetChannelTalkForMobileCta("/consult"), false);

assert.equal(shouldAutoOpenChannelTalk("/consult"), true);
assert.equal(shouldAutoOpenChannelTalk("/consult/"), true);
assert.equal(shouldAutoOpenChannelTalk("/"), false);
assert.equal(shouldAutoOpenChannelTalk("/book"), false);
assert.equal(shouldAutoOpenChannelTalk("/consultation"), false);

const parsed = parseAdAttribution(
  "?utm_source=facebook&utm_medium=paid&utm_campaign=junior&utm_content=card1&utm_term=ski&fbclid=AbC123&other=x",
  "https://rideordie.kr/consult?utm_source=facebook",
);
assert.deepEqual(parsed, {
  utm_source: "facebook",
  utm_medium: "paid",
  utm_campaign: "junior",
  utm_content: "card1",
  utm_term: "ski",
  fbclid: "AbC123",
  landing_page: "https://rideordie.kr/consult?utm_source=facebook",
});

const storage = (() => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
  };
})();

const first = captureAdAttribution(
  "?utm_source=facebook&utm_campaign=open",
  "https://rideordie.kr/consult?utm_source=facebook&utm_campaign=open",
  storage,
);
const second = captureAdAttribution(
  "?utm_source=instagram&utm_medium=cpc",
  "https://rideordie.kr/",
  storage,
);
assert.equal(second.utm_source, "facebook");
assert.equal(second.utm_campaign, "open");
assert.equal(second.utm_medium, "cpc");
assert.equal(first.landing_page, "https://rideordie.kr/consult?utm_source=facebook&utm_campaign=open");
assert.equal(second.landing_page, first.landing_page);

const emptyCapture = captureAdAttribution("", "https://rideordie.kr/book", storage);
assert.equal(emptyCapture.utm_source, "facebook");
assert.notEqual(emptyCapture.landing_page, "https://rideordie.kr/book");

const profile = toChannelTalkProfile(second);
assert.equal(profile.utmSource, "facebook");
assert.equal(profile.utmMedium, "cpc");
assert.equal(profile.utmCampaign, "open");
assert.equal(profile["광고유입"], "utm_source=facebook / utm_medium=cpc / utm_campaign=open");
assert.equal(profile.landingPage, first.landing_page);

const page = toChannelTalkPage("https://rideordie.kr/consult", second);
assert.equal(new URL(page).searchParams.get("utm_source"), "facebook");
assert.equal(new URL(page).searchParams.get("utm_medium"), "cpc");

const already = toChannelTalkPage(
  "https://rideordie.kr/consult?utm_source=facebook",
  { utm_source: "other", utm_campaign: "open" },
);
assert.equal(new URL(already).searchParams.get("utm_source"), "facebook");
assert.equal(new URL(already).searchParams.get("utm_campaign"), "open");

assert.deepEqual(
  mergeAdAttribution({ utm_source: "a" }, { utm_source: "b", utm_medium: "c" }),
  { utm_source: "a", utm_medium: "c" },
);

const commands: unknown[][] = [];
const tracked: string[] = [];
const ch = (...args: unknown[]) => {
  commands.push(args);
};
registerChannelTalkPixelEvents(ch, (event) => {
  tracked.push(event);
});
assert.equal(commands[0]?.[0], "onShowMessenger");
assert.equal(commands[1]?.[0], "onChatCreated");
(commands[0][1] as () => void)();
(commands[1][1] as () => void)();
assert.deepEqual(tracked, ["Contact", "Lead"]);

console.log("channeltalk.test.ts: ok");
