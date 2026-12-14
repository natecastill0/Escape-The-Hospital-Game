// ---------- Sound ----------
// Every sound in the game is listed here. To add or change one, drop a file
// into the sounds/ folder with the name below. A sound whose file is missing
// is simply skipped, so the game never breaks while audio is still being made.
//
// volume: how loud this sound is (0 to 1), before the player's volume setting
// gap:    the least time in milliseconds between two plays (stops machine-gun repeats)
const sounds = {
  // Important moments
  "wire-correct":   { file: "wire-correct.mp3" },
  "wire-wrong":     { file: "wire-wrong.mp3" },
  "power-on":       { file: "power-on.mp3" },
  "doors-open":     { file: "doors-open.mp3" },
  "printer":        { file: "printer.mp3" },
  "error":          { file: "error.mp3" },
  "success":        { file: "success.mp3" },
  "pickup":         { file: "equipSound.mp3" },
  "equip":          { file: "equipSound.mp3" },
  "robot-complete": { file: "robot-complete.mp3" },
  "door-break":     { file: "door-break.mp3" },
  "victory":        { file: "victory.mp3" },
  "ending":         { file: "ending.mp3" },
  "door-locked":    { file: "door-locked.mp3" },
  "tick":           { file: "tick.mp3" },
  "splat":          { file: "deathSplatSoundEffect.mp3", volume: 0.5 },
  "return-by-death": { file: "returnByDeathSound.mp3" },

  // Small touches. A list of files means a different one is picked each time
  "step":           { files: ["step-1.mp3", "step-2.mp3", "step-3.mp3", "step-4.mp3", "step-5.mp3", "step-6.mp3"], gap: 140 },
  "popup-open":     { file: "popup-open.mp3" },
  "popup-close":    { file: "popup-close.mp3" },
  "inventory-open": { file: "inventory-open.mp3" },
  "inventory-close": { file: "inventory-close.mp3" },
  "part-drag":      { file: "part-drag.mp3" },
  "part-drop":      { files: ["part-drop-1.mp3", "part-drop-2.mp3", "part-drop-3.mp3"] },
  "locked":         { file: "locked.mp3" },
  "mop":            { files: ["mop-1.mp3", "mop-2.mp3", "mop-3.mp3"], gap: 250 },
  "mop-pickup":     { file: "mop-pickup.mp3" },
  "room-enter":     { file: "room-enter.mp3" },
  "paper":          { file: "paper.mp3" },
  "cabinet":        { file: "cabinet.mp3" },
  "glass":          { file: "glass.mp3" },
  "start-button":   { file: "start-button.mp3" },
  "hint":           { file: "hint.mp3" },

  // Far-off noises that play now and then
  "distant-scream": { file: "distant-scream.mp3" },
  "distant-door":   { file: "distant-door.mp3" }
};

// Sounds that repeat until they are stopped (.wav so the loop has no gap)
const loops = {
  "ambience-start":       { file: "ambience-start.wav", volume: 0.3 },
  "ambience-room1":       { file: "ambience-room1.wav", volume: 0.3 },
  "ambience-room1-power": { file: "ambience-room1-power.wav", volume: 0.3 },
  "ambience-room2":       { file: "ambience-room2.wav", volume: 0.3 },
  "ambience-room3":       { file: "ambience-room3.wav", volume: 0.3 },
  "ambience-room4":       { file: "ambience-room4.wav", volume: 0.3 },
  "robot-hum":            { file: "robot-hum.wav", volume: 0.12 },
  "fuse-crackle":         { file: "fuse-crackle.wav", volume: 0.25 }
};

const soundFolder = "sounds/";
const soundStorageKey = "sound-settings";

// The player's settings are kept between visits
let soundSettings = { muted: false, volume: 0.8 };

try {
  Object.assign(soundSettings, JSON.parse(localStorage.getItem(soundStorageKey)));
} catch (error) {
  // Settings just are not remembered
}

const soundTemplates = {};
const soundLastPlayed = {};
const soundLastChoice = {};
const runningLoops = {};
const wantedLoops = {};
let loopBoost = {};
let currentAmbience = null;

function saveSoundSettings() {
  try {
    localStorage.setItem(soundStorageKey, JSON.stringify(soundSettings));
  } catch (error) {
    // Settings just are not remembered
  }
}

// One shared copy of each file, so it is only downloaded once
function getSoundTemplate(name, list) {
  if (!soundTemplates[name]) {
    const template = new Audio();
    template.preload = "auto";
    template.addEventListener("error", function () {
      template.missing = true;
    });
    template.src = soundFolder + list[name].file;
    soundTemplates[name] = template;
  }

  return soundTemplates[name];
}

function playSound(name) {
  const sound = sounds[name];

  if (!sound || soundSettings.muted) {
    return;
  }

  // Sounds with several versions pick one at random, but never the same one twice in a row
  let key = name;

  if (sound.files) {
    let choice;

    do {
      choice = Math.floor(Math.random() * sound.files.length);
    } while (sound.files.length > 1 && choice === soundLastChoice[name]);

    soundLastChoice[name] = choice;
    key = name + "#" + choice;
  }

  const template = getSoundTemplate(key, sound.files ? { [key]: { file: sound.files[soundLastChoice[name]] } } : sounds);
  const now = Date.now();

  if (template.missing || now - (soundLastPlayed[name] || 0) < (sound.gap || 0)) {
    return;
  }

  soundLastPlayed[name] = now;

  // A copy lets the same sound overlap itself
  const copy = template.cloneNode();
  copy.volume = Math.min(1, (sound.volume || 1) * soundSettings.volume);
  copy.play().catch(function () {
    // The browser is still waiting for the player to click or press a key
  });
}

function loopVolume(name) {
  const boost = loopBoost[name] === undefined ? 1 : loopBoost[name];

  const duck = name === currentAmbience ? ambienceDuck : 1;

  return Math.min(1, (loops[name].volume || 1) * boost * duck * soundSettings.volume);
}

function startLoop(name) {
  if (!loops[name]) {
    return;
  }

  wantedLoops[name] = true;

  if (!runningLoops[name]) {
    const template = getSoundTemplate("loop-" + name, { ["loop-" + name]: loops[name] });
    const loop = template.cloneNode();
    loop.loop = true;
    runningLoops[name] = loop;
  }

  const loop = runningLoops[name];
  loop.muted = soundSettings.muted;
  loop.volume = loopVolume(name);

  if (loop.paused && !soundTemplates["loop-" + name].missing) {
    loop.play().catch(function () {
      // Starts on the next click or key press instead
    });
  }
}

function stopLoop(name) {
  delete wantedLoops[name];

  if (runningLoops[name]) {
    runningLoops[name].pause();
    delete runningLoops[name];
  }
}

// Make a looping sound louder or quieter than normal (1 is normal)
function setLoopLevel(name, level) {
  loopBoost[name] = level;

  if (runningLoops[name]) {
    runningLoops[name].volume = loopVolume(name);
  }
}

// Each room has one background sound at a time

function setAmbience(name) {
  if (currentAmbience === name) {
    return;
  }

  if (currentAmbience) {
    stopLoop(currentAmbience);
  }

  currentAmbience = name;
  startLoop(name);
}

// Popups quiet the background a little so they feel close
let ambienceDuck = 1;

function duckAmbience(on) {
  ambienceDuck = on ? 0.5 : 1;
  applySoundSettings();
}

// Now and then something far away makes a noise
let distantTimer = null;

function startDistantNoises() {
  clearTimeout(distantTimer);
  distantTimer = setTimeout(function () {
    playSound(Math.random() < 0.4 ? "distant-scream" : "distant-door");
    startDistantNoises();
  }, 25000 + Math.random() * 35000);
}

function applySoundSettings() {
  Object.keys(runningLoops).forEach(function (name) {
    runningLoops[name].muted = soundSettings.muted;
    runningLoops[name].volume = loopVolume(name);
  });

  const button = document.getElementById("mute-button");

  if (button) {
    button.textContent = soundSettings.muted ? "Sound: off (M)" : "Sound: on (M)";
  }

  const slider = document.getElementById("volume");

  if (slider) {
    slider.value = soundSettings.volume;
  }
}

function toggleMute() {
  soundSettings.muted = !soundSettings.muted;
  saveSoundSettings();
  applySoundSettings();
}

function setVolume(volume) {
  soundSettings.volume = volume;
  saveSoundSettings();
  applySoundSettings();
}

// Browsers keep sound off until the player clicks or presses a key
function resumeWantedLoops() {
  Object.keys(wantedLoops).forEach(startLoop);
}

["keydown", "pointerdown"].forEach(function (eventName) {
  document.addEventListener(eventName, resumeWantedLoops);
});

document.addEventListener("keydown", function (event) {
  if (event.key && event.key.toLowerCase() === "m" && !event.repeat &&
      !event.ctrlKey && !event.metaKey && !event.altKey &&
      event.target.tagName !== "INPUT") {
    toggleMute();
  }
});

document.addEventListener("DOMContentLoaded", function () {
  const room = document.getElementById("room");
  const startButton = document.getElementById("start-button");

  const button = document.createElement("button");
  button.id = "mute-button";
  button.className = "panel";
  button.tabIndex = -1;
  button.addEventListener("click", function () {
    toggleMute();
    button.blur();
  });
  document.body.appendChild(button);
  applySoundSettings();

  if (room) {
    setAmbience("ambience-" + room.dataset.room);
    startDistantNoises();

    // Arriving through a door
    if (window.location.search.includes("start=")) {
      playSound("room-enter");
    }
  } else {
    setAmbience("ambience-start");
  }

  // Give the start sound a moment to be heard before the game page opens
  if (startButton) {
    startButton.addEventListener("click", function (event) {
      event.preventDefault();
      sessionStorage.clear();
      playSound("start-button");
      setTimeout(function () {
        window.location.href = startButton.href;
      }, 600);
    });
  }
});
