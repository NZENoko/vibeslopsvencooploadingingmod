// 1. Random Music Player (Plays once at low volume, then stays quiet)
const playlist = [
//Pothead Zombies 1 and 2, first rotation of songs
"deadbyday-pothead2.mp3",
"gameovershop-pothead2.mp3",
"multicolored-pothead2.mp3",
"outergloom-pothead1.mp3",
"outergloomskiphalf-pothead1.mp3",
"psychedelic-pothead2.mp3",
"titlescreen-pothead1.mp3",
"titletheme-pothead2.mp3",
"twistedreality-pothead2.mp3",
"waveclearshop-pothead2.mp3",
"weaponshop-pothead2.mp3"

// Bullet Bill 3 OST, second rotation, from 2025
//  "aquaticmetal.mp3",
//  "bigbonusland.mp3",
//  "brushstrokeofgenius.mp3",
//  "cel8.mp3",
//  "ghosthouse.mp3",
//  "icanhasnyanners.mp3",
//  "katastrophe.mp3",
//  "koopakomeback.mp3",
//  "lucidbill.mp3",
//  "robotichandbag.mp3",
//  "subconsynths.mp3",
//  "subterranean.mp3",
//  "twilightcastle.mp3",
//  "worlddb.mp3",
//  "wubiandesert.mp3"
];
const selectedTrack = playlist[Math.floor(Math.random() * playlist.length)];
const audio = document.getElementById("bgm");
const maxMusicVolume = 0.90; // 50% max volume so it won't blast ears (0.0 to 1.0)

audio.loop = false;
audio.volume = maxMusicVolume;
audio.src = "music/" + selectedTrack;

// 2. Build Segmented VGUI Progress Blocks (24 blocks per track)
const totalBlocks = 24;
const primaryTrack = document.getElementById("progress-track");
const fileTrack = document.getElementById("file-track");
const primaryBlocks = [];
const fileBlocks = [];

for (let i = 0; i < totalBlocks; i++) {
  const b1 = document.createElement("div");
  b1.className = "block";
  primaryTrack.appendChild(b1);
  primaryBlocks.push(b1);

  const b2 = document.createElement("div");
  b2.className = "block";
  fileTrack.appendChild(b2);
  fileBlocks.push(b2);
}

function setTrackBlocks(blockArray, count) {
  const clamped = Math.max(0, Math.min(totalBlocks, Math.round(count)));
  for (let i = 0; i < totalBlocks; i++) {
    blockArray[i].classList.toggle("active", i < clamped);
  }
}

// 3. Layout Mode Switcher
const statusText = document.getElementById("status-text");
const fileNameLine = document.getElementById("file-name-line");
const timeRemaining = document.getElementById("time-remaining");
const downloadSection = document.getElementById("download-section");
const vacSection = document.getElementById("vac-section");
const primaryRow = document.getElementById("primary-row");
const secondaryRow = document.getElementById("secondary-row");
const cancelBtn = document.getElementById("cancel-btn");

// Top-left HUD elements
const serverHud = document.getElementById("server-hud");
const mapThumb = document.getElementById("map-thumb");
const hudServerName = document.getElementById("hud-server-name");
const hudMapName = document.getElementById("hud-map-name");
const hudGamemode = document.getElementById("hud-gamemode");

function setLayoutMode(mode) {
  if (mode === "connecting") {
    downloadSection.classList.add("hidden");
    vacSection.classList.add("hidden");
    primaryRow.appendChild(cancelBtn);
    primaryRow.style.paddingRight = "0px";
  } else if (mode === "validating") {
    downloadSection.classList.add("hidden");
    vacSection.classList.remove("hidden");
    primaryRow.appendChild(cancelBtn);
    primaryRow.style.paddingRight = "0px";
  } else if (mode === "downloading") {
    downloadSection.classList.remove("hidden");
    vacSection.classList.remove("hidden");
    secondaryRow.appendChild(cancelBtn);
    primaryRow.style.paddingRight = "84px";
  } else if (mode === "finalizing") {
    downloadSection.classList.add("hidden");
    vacSection.classList.add("hidden");
    primaryRow.appendChild(cancelBtn);
    primaryRow.style.paddingRight = "0px";
  }
}

// Start in Phase 1
setLayoutMode("connecting");
setTrackBlocks(primaryBlocks, 1);

// 4. Cancel Button Action
let fileAnimTimer = null;
function cancelLoad() {
  clearInterval(fileAnimTimer);
  audio.pause();
  setLayoutMode("finalizing");
  statusText.textContent = "Cancelling connection...";
  setTrackBlocks(primaryBlocks, 12);
  try { console.log("RUNLUA:RunConsoleCommand('disconnect')"); } catch (e) {}
}

// Helper to animate the bottom single-file/addon bar
function animateSubBar(startBlocks = 2) {
  clearInterval(fileAnimTimer);
  let step = startBlocks;
  setTrackBlocks(fileBlocks, step);
  fileAnimTimer = setInterval(() => {
    step += 3;
    if (step <= totalBlocks) {
      setTrackBlocks(fileBlocks, step);
    } else {
      clearInterval(fileAnimTimer);
    }
  }, 90);
}

// 5. Garry's Mod Loading Screen Callbacks (Live Data)
let filesTotal = 0;
let filesNeeded = 0;

window.GameDetails = function(servername, serverurl, mapname, maxplayers, steamid, gamemode, volume) {
  if (typeof volume === "number") {
    audio.volume = Math.max(0, Math.min(1, volume * maxMusicVolume));
  }

  // Reveal and populate top-left GMod server info
  serverHud.classList.remove("hidden");
  hudServerName.textContent = servername || "Garry's Mod Server";
  hudMapName.textContent = mapname || "";
  if (gamemode) {
    hudGamemode.textContent = gamemode.charAt(0).toUpperCase() + gamemode.slice(1);
  }
  if (mapname) {
    mapThumb.src = "asset://mapimage/" + mapname;
  }

  setLayoutMode("validating");
  statusText.textContent = "Validating game resources...";
  setTrackBlocks(primaryBlocks, 8);
};

window.SetFilesTotal = function(total) {
  filesTotal = total;
};

window.SetFilesNeeded = function(needed) {
  filesNeeded = needed;
  if (filesTotal > 0) {
    const done = filesTotal - filesNeeded;
    const blocksLit = 9 + Math.round((done / filesTotal) * 9);
    setTrackBlocks(primaryBlocks, blocksLit);
    timeRemaining.textContent = filesNeeded + " file(s) remaining";
  }
};

// Fires for every real FastDL / server file GMod downloads
window.DownloadingFile = function(fileName) {
  setLayoutMode("downloading");
  statusText.textContent = "Verifying and downloading resources...";
  fileNameLine.textContent = "Downloading file '" + fileName + "'";
  animateSubBar(2);
};

// Fires for real Workshop addons, mounting, client info, and Lua startup
window.SetStatusChanged = function(status) {
  clearInterval(fileAnimTimer);

  if (
    status.includes("Workshop") ||
    status.includes("Addon") ||
    status.includes("Getting") ||
    status.includes("Downloading") ||
    status.includes("Extracting")
  ) {
    setLayoutMode("downloading");
    statusText.textContent = "Verifying and downloading resources...";
    fileNameLine.textContent = status;
    timeRemaining.textContent = "Workshop content";
    setTrackBlocks(primaryBlocks, 12);
    animateSubBar(4);
  } else if (status.includes("Mounting")) {
    setLayoutMode("downloading");
    statusText.textContent = "Verifying and downloading resources...";
    fileNameLine.textContent = status;
    timeRemaining.textContent = "Mounting Workshop addons...";
    setTrackBlocks(primaryBlocks, 18);
    setTrackBlocks(fileBlocks, 20);
  } else if (status.includes("Client info") || status.includes("Sending client") || status.includes("Retrieving")) {
    setLayoutMode("downloading");
    statusText.textContent = "Parsing game info...";
    fileNameLine.textContent = status;
    timeRemaining.textContent = "0 file(s) remaining";
    setTrackBlocks(primaryBlocks, 21);
    setTrackBlocks(fileBlocks, 24);
  } else if (status.includes("Starting Lua") || status.includes("Lua Started")) {
    setLayoutMode("downloading");
    statusText.textContent = "Lua started...";
    fileNameLine.textContent = status;
    timeRemaining.textContent = "0 seconds remaining";
    setTrackBlocks(primaryBlocks, 23);
    setTrackBlocks(fileBlocks, 24);
  } else {
    statusText.textContent = status;
  }
};

// 6. Browser Live Preview Shortcuts (Press keys 1, 2, 3, 4, 5, or 6)
document.addEventListener("keydown", function(e) {
  if (e.key === "1") {
    clearInterval(fileAnimTimer);
    serverHud.classList.add("hidden");
    setLayoutMode("connecting");
    statusText.textContent = "Establishing network connection to server...";
    setTrackBlocks(primaryBlocks, 1);
  } else if (e.key === "2") {
    GameDetails("My Garry's Mod Server", "", "gm_construct_north", 32, "", "sandbox", 0.5);
  } else if (e.key === "3") {
    SetFilesTotal(10);
    SetFilesNeeded(4);
    SetStatusChanged("Getting Addon #284192837 (Example Workshop Addon)");
  } else if (e.key === "4") {
    SetStatusChanged("Sending client info...");
  } else if (e.key === "5") {
    SetStatusChanged("Starting Lua");
  } else if (e.key === "6") {
    cancelLoad();
  }
});
