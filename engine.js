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
}

function hasItem(id) {
  return inventory.items.includes(id);
}

function addItem(id) {
  if (!hasItem(id)) {
    inventory.items.push(id);
    saveInventory();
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
inventoryScreen.className = "hidden";
inventoryScreen.innerHTML =
  '<div id="inventory-box">' +
  "<h2>Inventory</h2>" +
  '<div id="inventory-slots"></div>' +
  "<p>Click an item to equip or unequip it. Press Tab to close.</p>" +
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
      equipItem(equipped ? null : id);
    });
    slots.appendChild(slot);
  });
}

function toggleInventory() {
  inventoryOpen = !inventoryOpen;
  inventoryScreen.classList.toggle("hidden", !inventoryOpen);
  drawInventory();
}

drawInventory();

// ---------- Story and how-to-play dialogs ----------
// Shown the first time you enter a room. Each entry in a list is one screen.
const roomDialogs = {
  room1: [
    {
      title: "St. Eric Hospital",
      lines: [
        "You are a nurse who worked at this hospital. One day you heard weird noises coming from the basement stairs.",
        "You went down to investigate and found doctors doing crazy research on patients. When they saw you, they knocked you out and left you down here.",
        "The only way to break the door and get out is to assemble the robot they were working on."
      ]
    },
    {
      title: "How to play",
      lines: [
        "Move: W A S D or the arrow keys.",
        "Interact: stand next to something and press E. Press E or Esc to close a window.",
        "Inventory: press Tab. Click an item to equip it or put it away.",
        "Goal: find the robot's parts (a head, a body, 2 arms and 2 legs) and put the robot together."
      ]
    }
  ],
  room2: [
    {
      title: "The operating room",
      lines: [
        "The robot is built on the operating bed. Press E next to the bed to start.",
        "Drag your parts into the squares and arrange them in the shape of the robot. Drag between squares to move a part.",
        "The robot needs all 6 parts: a head, a body, 2 arms and 2 legs.",
        "Once it is built, press E at the bed again to pick it up."
      ]
    }
  ],
  room3: [
    {
      title: "The computer room",
      lines: [
        "The computer here can print a part for the robot, but it is locked with a password.",
        "Press E to use things, including picking up or putting back a tool.",
        "Press Space to use the tool you are holding.",
        "Use your mouse to click buttons on screens."
      ]
    }
  ]
};

let storyOpen = false;
let storyScreens = [];

const storyScreen = document.createElement("div");
storyScreen.id = "story";
storyScreen.className = "hidden";
storyScreen.innerHTML =
  '<div id="story-box">' +
  '<h2 id="story-title"></h2>' +
  '<div id="story-text"></div>' +
  '<button id="story-next"></button>' +
  "</div>";
document.body.appendChild(storyScreen);

function showNextStoryScreen() {
  const screen = storyScreens.shift();

  if (!screen) {
    storyScreen.classList.add("hidden");
    storyOpen = false;
    // Remembered until a new game is started
    sessionStorage.setItem("seen-" + document.getElementById("room").dataset.room, "yes");
    return;
  }

  document.getElementById("story-title").textContent = screen.title;
  const text = document.getElementById("story-text");
  text.innerHTML = "";

  screen.lines.forEach(function (line) {
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    text.appendChild(paragraph);
  });

  document.getElementById("story-next").textContent =
    storyScreens.length > 0 ? "Next (E)" : "Start (E)";
  storyScreen.classList.remove("hidden");
  storyOpen = true;
}

function showRoomDialog() {
  const room = document.getElementById("room").dataset.room;

  if (roomDialogs[room] && !sessionStorage.getItem("seen-" + room)) {
    storyScreens = roomDialogs[room].slice();
    showNextStoryScreen();
  }
}

document.getElementById("story-next").addEventListener("click", showNextStoryScreen);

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

  if (modalText) {
    modalText.textContent = text || "";
  }

  if (image) {
    modalImage.src = image;
    modalImage.classList.remove("hidden");
  } else {
    modalImage.classList.add("hidden");
  }

  modal.classList.remove("hidden");
  modalOpen = true;
}

function closeModal() {
  const modal = document.getElementById("modal");

  if (modal) {
    modal.classList.add("hidden");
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

  // A story dialog blocks everything until it is read
  if (storyOpen) {
    event.preventDefault();

    if (!event.repeat && (key === "e" || key === "enter" || key === "escape")) {
      showNextStoryScreen();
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
document.addEventListener("DOMContentLoaded", showRoomDialog);