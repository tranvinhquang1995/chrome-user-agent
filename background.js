const SCRIPT_ID = "win-navigator-spoof";
const ALL_RESOURCE_TYPES = [
  "main_frame", "sub_frame", "stylesheet", "script",
  "image", "font", "object", "xmlhttprequest", "ping",
  "media", "websocket", "other"
];

function getChromeMajorVersion() {
  const match = navigator.userAgent.match(/Chrome\/(\d+)/);
  return match ? match[1] : "131";
}

async function applyConfig(enabled, mode) {
  // Luôn dọn sạch content script và rule cũ trước
  await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] }).catch(() => {});

  if (!enabled) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [1]
    });
    chrome.action.setBadgeText({ text: "OFF" });
    chrome.action.setBadgeBackgroundColor({ color: "#6c7086" });
    return;
  }

  const realUA = navigator.userAgent;
  const majorVer = getChromeMajorVersion();
  let requestHeaders = [];

  if (mode === "windows") {
    const winUA = realUA.replace(/\([^)]+\)/, "(Windows NT 10.0; Win64; x64)");
    requestHeaders = [
      { header: "User-Agent", operation: "set", value: winUA },
      { header: "Sec-CH-UA-Platform", operation: "set", value: "\"Windows\"" }
    ];

    await chrome.scripting.registerContentScripts([
      {
        id: SCRIPT_ID,
        matches: ["<all_urls>"],
        js: ["content.js"],
        runAt: "document_start",
        allFrames: true,
        world: "MAIN"
      }
    ]);
  } else {
    requestHeaders = [
      { header: "User-Agent", operation: "set", value: realUA },
      { header: "Os", operation: "set", value: "linux" },
      { header: "Sec-CH-UA", operation: "set", value: `"Chromium";v="${majorVer}", "Google Chrome";v="${majorVer}", "Not-A.Brand";v="99"` },
      { header: "Sec-CH-UA-Platform", operation: "set", value: "\"Linux\"" },
      { header: "Sec-CH-UA-Mobile", operation: "set", value: "?0" },
      { header: "Sec-CH-UA-Arch", operation: "set", value: "\"x86\"" },
      { header: "Sec-CH-UA-Bitness", operation: "set", value: "\"64\"" },
      { header: "Sec-CH-UA-Model", operation: "set", value: "\"\"" }
    ];
  }

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [1],
    addRules: [
      {
        id: 1,
        priority: 1,
        action: {
          type: "modifyHeaders",
          requestHeaders
        },
        condition: {
          urlFilter: "*",
          excludedRequestDomains: [
            "challenges.cloudflare.com",
            "cloudflarecaptcha.com",
            "cloudflare.com"
          ],
          resourceTypes: ALL_RESOURCE_TYPES
        }
      }
    ]
  });

  chrome.action.setBadgeText({ text: mode === "windows" ? "WIN" : "LNX" });
  chrome.action.setBadgeBackgroundColor({
    color: mode === "windows" ? "#0078D4" : "#E95420"
  });
}

async function initConfig() {
  const { enabled = true, mode = "windows" } = await chrome.storage.local.get(["enabled", "mode"]);
  await applyConfig(enabled, mode);
}

chrome.runtime.onInstalled.addListener(initConfig);
chrome.runtime.onStartup.addListener(initConfig);

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "UPDATE_CONFIG") {
    chrome.storage.local.set({ enabled: msg.enabled, mode: msg.mode }).then(async () => {
      await applyConfig(msg.enabled, msg.mode);
      sendResponse({ ok: true });
    });
    return true;
  }
});
