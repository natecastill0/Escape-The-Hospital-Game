const columns = 16;
const rows = 9;

const rooms = {};

const moves = {
  up: -columns,
  down: columns,
  left: -1,
  right: 1
};

const keyDirections = {
  arrowup: "up",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right"
};

const walkableClasses = ["floor", "floorBlood"];

const player = document.createElement("div");
player.id = "player";

let currentLayout = null;
let interactables = {};
let blockedTiles = [];
let modalOpen = false;
let heldItem = null;
let facing = null;
let playerTile = 0;

// ---------- Inventory ----------
// Saved in sessionStorage, so it follows the player from room to room.
// To add a new item, give it a line here and call addItem("itsId").
const items = {
  head: { name: "Robot head", icon: "art-head" },
  body: { name: "Robot body", icon: "art-body" },
  arm: { name: "Claw arm", icon: "art-arm" },
  printedArm: { name: "Printed arm", icon: "art-arm" },
  leg: { name: "Robot leg", icon: "art-leg" },
  robot: { name: "Robot", icon: "robot-art" },
  scalpel: { name: "Scalpel", image: "overlay/knife.png" },
  redVaccine: { name: "Red vaccine", image: "overlay/redVaccine.png" },
  greenVaccine: { name: "Green vaccine", image: "overlay/greenVaccine.png" },
  blueVaccine: { name: "Blue vaccine", image: "overlay/blueVaccine.png" },
  orangeVaccine: { name: "Orange vaccine", image: "overlay/orangeVaccine.png" },
  patientLeg: { name: "Patient's leg", icon: "art-leg" }
};

let inventory = JSON.parse(sessionStorage.getItem("inventory")) || { items: [], equipped: null };
let inventoryOpen = false;

function saveInventory() {
  sessionStorage.setItem("inventory", JSON.stringify(inventory));
  drawInventory();
  updateCarriedRobot();
}

// Shows the robot beside the player while it is equipped
function updateCarriedRobot() {
  const carried = player.querySelector(".carried-robot");

  if (inventory.equipped !== "robot") {
    if (carried) {
      carried.remove();
    }
  } else if (!carried) {
    const robot = document.createElement("div");
    robot.className = "carried-robot robot-art";
    addRobotPieces(robot);
    player.appendChild(robot);
  }

  // The robot hums while you carry it
  if (inventory.equipped === "robot") {
    startLoop("robot-hum");
  } else {
    stopLoop("robot-hum");
  }
}

function hasItem(id) {
  return inventory.items.includes(id);
}

function addItem(id) {
  if (!hasItem(id)) {
    inventory.items.push(id);
    saveInventory();
    playSound("pickup");
    showHintOnce("inventory", "Press Tab to see what you're carrying.");
  }
}

function removeItem(id) {
  inventory.items = inventory.items.filter(function (item) {
    return item !== id;
  });

  if (inventory.equipped === id) {
    inventory.equipped = null;
  }

  saveInventory();
}

// The equipped item is the one the player is using right now
function equipItem(id) {
  if (id === null || hasItem(id)) {
    inventory.equipped = id;
    saveInventory();
  }
}

function getEquippedItem() {
  return inventory.equipped;
}

const inventoryScreen = document.createElement("div");
inventoryScreen.id = "inventory";
inventoryScreen.className = "overlay hidden";
inventoryScreen.innerHTML =
  '<div class="panel">' +
  "<h2>Inventory</h2>" +
  '<div id="inventory-slots"></div>' +
  '<p class="small">Click an item to equip it. Tab closes.</p>' +
  '<label class="small" id="volume-label">Volume ' +
  '<input type="range" id="volume" min="0" max="1" step="0.05" tabindex="-1"> (M mutes)</label>' +
  "</div>";
document.body.appendChild(inventoryScreen);

// Draws the finished robot inside an element with the class "robot-art"
function addRobotPieces(parent) {
  [
    "art-leg robot-leg-left", "art-leg robot-leg-right",
    "art-arm robot-arm-left", "art-arm robot-arm-right",
    "art-body robot-body", "art-head robot-head"
  ].forEach(function (classes) {
    const piece = document.createElement("span");
    piece.className = classes;
    parent.appendChild(piece);
  });
}

function drawInventory() {
  const slots = document.getElementById("inventory-slots");
  slots.innerHTML = "";

  if (inventory.items.length === 0) {
    slots.textContent = "You are not carrying anything.";
    return;
  }

  inventory.items.forEach(function (id) {
    const item = items[id];
    const equipped = inventory.equipped === id;

    const slot = document.createElement("button");
    slot.className = "inventory-slot" + (equipped ? " equipped" : "");
    slot.dataset.item = id;

    const icon = document.createElement("span");
    icon.className = "item-icon " + (item.icon || "");

    if (id === "robot") {
      addRobotPieces(icon);
    }

    if (item.image) {
      icon.style.backgroundImage = 'url("' + item.image + '")';
    }

    const label = document.createElement("span");
    label.textContent = item.name + (equipped ? " (equipped)" : "");

    slot.append(icon, label);
    slot.addEventListener("click", function () {
      if (!equipped) {
        playSound("equip");
      }

      equipItem(equipped ? null : id);
    });
    slots.appendChild(slot);
  });
}

function toggleInventory() {
  inventoryOpen = !inventoryOpen;
  inventoryScreen.classList.toggle("hidden", !inventoryOpen);
  playSound(inventoryOpen ? "inventory-open" : "inventory-close");
  drawInventory();
}

drawInventory();
updateCarriedRobot();

// ---------- Hints ----------
// A small message that appears only when the player needs it
const hintBox = document.createElement("div");
hintBox.id = "hint";
hintBox.className = "panel hidden";
hintBox.setAttribute("aria-live", "polite");
document.body.appendChild(hintBox);

let hintTimer = null;

function showHint(text) {
  playSound("hint");
  hintBox.textContent = text;
  hintBox.classList.remove("hidden");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(function () {
    hintBox.classList.add("hidden");
  }, 5000);
}

// Each of these is shown one time per game
function showHintOnce(id, text) {
  if (!sessionStorage.getItem("hint-" + id)) {
    sessionStorage.setItem("hint-" + id, "shown");
    showHint(text);
  }
}

// ---------- Opening story ----------
let storyOpen = false;

const storyScreen = document.createElement("div");
storyScreen.id = "story";
storyScreen.className = "overlay hidden";
storyScreen.innerHTML =
  '<div class="panel">' +
  "<h2>St. Eric Hospital</h2>" +
  "<p>You're a nurse here. Strange noises led you down to the basement, where you caught the doctors experimenting on patients.</p>" +
  "<p>They knocked you out and locked you in. Only the robot they were building is strong enough to break the door.</p>" +
  '<button id="story-next" class="button">Wake up (E)</button>' +
  "</div>";
document.body.appendChild(storyScreen);

function closeStory() {
  storyScreen.classList.add("hidden");
  storyOpen = false;
  // Remembered until a new game is started
  sessionStorage.setItem("seen-story", "yes");
  showHintOnce("move", "Move with W A S D or the arrow keys.");
}

function showStory() {
  const room = document.getElementById("room").dataset.room;

  if (room === "room1" && !sessionStorage.getItem("seen-story")) {
    storyScreen.classList.remove("hidden");
    storyOpen = true;
  }
}

document.getElementById("story-next").addEventListener("click", closeStory);

// ---------- Room setup ----------
function createTiles() {
  const room = document.getElementById("room");
  const roomLayout = rooms[room.dataset.room];

  if (!roomLayout) {
    console.error("No layout found for room: " + room.dataset.room);
    return;
  }

  const doorTiles = roomLayout.doorTiles || {};
  const objects = roomLayout.objects || {};
  const totalTiles = columns * rows;

  for (let id = 1; id <= totalTiles; id++) {
    const tile = document.createElement("div");
    tile.id = "t" + id;
    tile.classList.add("tile");

    const row = Math.floor((id - 1) / columns);
    const column = (id - 1) % columns;

    const isBorder =
      row === 0 ||
      row === rows - 1 ||
      column === 0 ||
      column === columns - 1;

    if (doorTiles[id]) {
      tile.classList.add(doorTiles[id]);
    } else if (isBorder) {
      tile.classList.add("wall");
    } else {
      tile.classList.add("floor");
    }

    if (objects[id]) {
      tile.classList.add("object");
      tile.style.setProperty("--object-image", 'url("' + objects[id] + '")');
      blockedTiles.push(id);
    }

    room.appendChild(tile);
  }

  currentLayout = roomLayout;
  interactables = roomLayout.interactables || {};
  playerTile = getStartTile(roomLayout, totalTiles);
  document.getElementById("t" + playerTile).appendChild(player);
}

function getStartTile(roomLayout, totalTiles) {
  const requestedTile = Number(new URLSearchParams(window.location.search).get("start"));

  if (requestedTile >= 1 && requestedTile <= totalTiles && isWalkable(requestedTile)) {
    return requestedTile;
  }

  return roomLayout.playerStart;
}

function isWalkable(tileId) {
  const tile = document.getElementById("t" + tileId);

  if (!tile || blockedTiles.includes(tileId)) {
    return false;
  }

  return walkableClasses.some(function (className) {
    return tile.classList.contains(className);
  });
}

function canMove(tileId, direction) {
  if (direction === "left" && tileId % columns === 1) {
    return false;
  }

  if (direction === "right" && tileId % columns === 0) {
    return false;
  }

  if (direction === "up" && tileId <= columns) {
    return false;
  }

  if (direction === "down" && tileId > columns * (rows - 1)) {
    return false;
  }

  return true;
}

function updatePlayerSprite() {
  Array.from(player.classList).forEach(function (className) {
    if (className.startsWith("facing-")) {
      player.classList.remove(className);
    }
  });

  if (facing) {
    const itemPart = heldItem ? heldItem + "-" : "";
    player.classList.add("facing-" + itemPart + facing);
  }
}

function setHeldItem(itemName) {
  heldItem = itemName;
  updatePlayerSprite();
}

function leaveRoomIfExit() {
  const exit = (currentLayout.exits || {})[playerTile];

  if (exit) {
    window.location.href = exit.page + "?start=" + exit.start;
  }
}

function movePlayer(direction) {
  if (direction === "left" || direction === "right") {
    facing = direction;
    updatePlayerSprite();
  }

  if (!canMove(playerTile, direction)) {
    leaveRoomIfExit();
    return;
  }

  const newTileId = playerTile + moves[direction];

  if (!isWalkable(newTileId)) {
    return;
  }

  document.getElementById("t" + newTileId).appendChild(player);
  playerTile = newTileId;
  playSound("step");

  if (getNearbyInteractable()) {
    showHintOnce("interact", "Press E to look at or use things next to you.");
  }
}

function getNearbyInteractable() {
  for (const direction in moves) {
    if (!canMove(playerTile, direction)) {
      continue;
    }

    const neighborName = interactables[playerTile + moves[direction]];

    if (neighborName) {
      return neighborName;
    }
  }

  return null;
}

function openModal(text, image) {
  const modal = document.getElementById("modal");
  const modalImage = document.getElementById("modal-image");
  const modalText = document.getElementById("modal-text");

  if (!modal) {
    console.error("This page has no #modal element");
    return;
  }

  // Hide anything a room added to the popup last time
  modal.querySelectorAll(".modal-section").forEach(function (section) {
    section.classList.add("hidden");
  });

  if (modalText) {
    modalText.textContent = text || "";
    modalText.classList.toggle("hidden", !text);
  }

  if (image) {
    modalImage.src = image;
    modalImage.classList.remove("hidden");
  } else {
    modalImage.classList.add("hidden");
  }

  if (!modalOpen) {
    playSound("popup-open");
    duckAmbience(true);
  }

  modal.classList.remove("hidden");
  modalOpen = true;
}

// Opens the popup with one of the room's own sections inside it
function openSection(sectionId, text) {
  openModal(text);
  document.getElementById(sectionId).classList.remove("hidden");
}

function closeModal() {
  const modal = document.getElementById("modal");

  if (modal) {
    modal.classList.add("hidden");
  }

  if (modalOpen) {
    playSound("popup-close");
    duckAmbience(false);
  }

  modalOpen = false;

  if (currentLayout && currentLayout.onModalClose) {
    currentLayout.onModalClose();
  }
}

document.addEventListener("keydown", function (event) {
  if (!event.key || event.ctrlKey || event.metaKey || event.altKey || !currentLayout) {
    return;
  }

  const key = event.key.toLowerCase();

  // The opening story blocks everything until it is read
  if (storyOpen) {
    event.preventDefault();

    if (!event.repeat && (key === "e" || key === "enter" || key === "escape")) {
      closeStory();
    }

    return;
  }

  // Let the player type in text boxes; only Esc closes the popup
  if (event.target.tagName === "INPUT") {
    if (key === "escape") {
      closeModal();
    }

    return;
  }

  if (key === "tab") {
    event.preventDefault();

    if (!event.repeat && (inventoryOpen || !modalOpen)) {
      toggleInventory();
    }

    return;
  }

  // Nothing else works while the inventory is open
  if (inventoryOpen) {
    if (key === "escape") {
      toggleInventory();
    }

    return;
  }

  if (modalOpen) {
    if (key === "e" || key === "escape") {
      closeModal();
    }

    return;
  }

  if (key === "e") {
    // Stops the "e" being typed into a text box that opens
    event.preventDefault();
    const name = getNearbyInteractable();

    if (name && currentLayout.onInteract) {
      currentLayout.onInteract(name);
    }

    return;
  }

  if (event.code === "Space") {
    event.preventDefault();

    if (currentLayout.onAction) {
      currentLayout.onAction();
    }

    return;
  }

  const direction = keyDirections[key];

  if (direction) {
    event.preventDefault();
    movePlayer(direction);
  }
});

const modalClose = document.getElementById("modal-close");

if (modalClose) {
  modalClose.addEventListener("click", closeModal);
}

document.addEventListener("DOMContentLoaded", createTiles);
document.addEventListener("DOMContentLoaded", showStory);
// The volume slider in the inventory
const volumeSlider = document.getElementById("volume");
volumeSlider.value = soundSettings.volume;
volumeSlider.addEventListener("input", function () {
  setVolume(Number(volumeSlider.value));
});
volumeSlider.addEventListener("change", function () {
  volumeSlider.blur();
});
