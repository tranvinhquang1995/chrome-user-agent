const toggleEl = document.getElementById("toggle-enabled");
const optionsGroup = document.getElementById("options-group");
const radios = document.querySelectorAll('input[name="osMode"]');
const statusEl = document.getElementById("status");

let currentEnabled = true;
let currentMode = "windows";

function renderUI() {
  toggleEl.checked = currentEnabled;
  optionsGroup.classList.toggle("disabled", !currentEnabled);
  document.getElementById("opt-windows").classList.toggle("active", currentMode === "windows");
  document.getElementById("opt-linux").classList.toggle("active", currentMode === "linux");

  const radio = document.querySelector(`input[name="osMode"][value="${currentMode}"]`);
  if (radio) radio.checked = true;
}

function saveAndApply() {
  renderUI();
  statusEl.textContent = "Đang áp dụng...";

  chrome.runtime.sendMessage(
    { type: "UPDATE_CONFIG", enabled: currentEnabled, mode: currentMode },
    (res) => {
      if (res && res.ok) {
        statusEl.textContent = currentEnabled
          ? `Đang bật (${currentMode === "windows" ? "Windows" : "Linux"}). Hãy F5 trang!`
          : "Đã tắt extension. Hãy F5 trang!";
      }
    }
  );
}

chrome.storage.local.get({ enabled: true, mode: "windows" }, ({ enabled, mode }) => {
  currentEnabled = enabled;
  currentMode = mode;
  renderUI();
});

toggleEl.addEventListener("change", (e) => {
  currentEnabled = e.target.checked;
  saveAndApply();
});

radios.forEach((radio) => {
  radio.addEventListener("change", (e) => {
    currentMode = e.target.value;
    saveAndApply();
  });
});
