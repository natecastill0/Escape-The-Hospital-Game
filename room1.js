const room1CorrectWires = {
  1: "yellow",
  2: "red",
  3: "blue"
};

let room1SelectedWire = "";
// Saved so it is still solved when you come back
let room1ConnectedBoxes = JSON.parse(sessionStorage.getItem("room1Boxes")) || [];
let room1CurrentBox = 0;

rooms.room1 = {
  playerStart: 72,
  doorTiles: {
    8: "iron-door-left",
    9: "iron-door-right",
    50: "wall",
    51: "iron-door-left",
    52: "iron-door-right",
    53: "wall",
    54: "wall",
    70: "wall",
    86: "wall",
    102: "wall",
    118: "wall",
    29: "wall",
    45: "wall",
    61: "wall",
    77: "wall",
    31: "fuse-box",
    71: "fuse-box",
    18: "fuse-box",
    135: "exit-sign-left",
    138: "exit-sign-right"
  },
  objects: {
    136: "tiles/doors/iron_door_left.png",
    137: "tiles/doors/iron_door_right.png",
    82: "tiles/objects/body.png",
    93: "tiles/objects/sus_note..png",
    60: "tiles/objects/bio_trash.png",
  },
  interactables: {
    18: "fuse-box-1",
    31: "fuse-box-2",
    71: "fuse-box-3",
    82: "body",
    93: "sus_note..png",
    136: "exit-door",
    137: "exit-door"
  },
  exits: {
    8: {page: "room2.html", start: 120},
    9: {page: "room2.html", start: 121},
  },
  onInteract: function (name) {
    if (name.startsWith("fuse-box-")) {
      room1FuseBox(Number(name.replace("fuse-box-", "")));
    } else if (name === "body") {
      room1PickUpBody();
    } else if (name === "sus_note..png") {
      room1ReadNote();
    } else if (name === "exit-door") {
      room1UseExitDoor();
    }

  },
  onModalClose: function () {
    // Closing the ending takes you back to the start screen
    if (room1Escaped) {
      window.location.href = "index.html";
    }
  }
};

let room1Escaped = false;

// Only the robot can break the final door, and it has to be equipped
function room1UseExitDoor() {
  if (getEquippedItem() !== "robot") {
    playSound("door-locked");
    openModal("The iron door won't budge. You aren't strong enough.");

    if (hasItem("robot")) {
      showHint("Equip the robot from your inventory (Tab).");
    }

    return;
  }

  room1Escaped = true;
  stopLoop("robot-hum");
  setAmbience("none");
  playSound("door-break");
  setTimeout(function () {
    playSound("ending");
  }, 700);
  document.getElementById("hint").classList.add("hidden");
  [136, 137].forEach(function (id) {
    document.getElementById("t" + id).className = "tile floor";
  });
  openModal("The robot tears the door off its hinges. You escape St. Eric Hospital!");
  document.getElementById("modal-close").textContent = "Play again";
}

function room1PowerIsOn() {
  return room1ConnectedBoxes.length === Object.keys(room1CorrectWires).length;
}

// Each fuse box in the room only shows its own box button
function room1FuseBox(boxNumber) {
  room1CurrentBox = boxNumber;
  openSection("room1-puzzle");
  room1SelectedWire = "";
  room1HighlightWire("");

  Object.keys(room1CorrectWires).forEach(function (number) {
    const button = document.getElementById("room1-box-" + number);
    button.classList.toggle("hidden", Number(number) !== boxNumber);
  });

  if (room1PowerIsOn()) {
    room1ShowMessage("The power is already back on.");
  } else if (room1ConnectedBoxes.includes(boxNumber)) {
    room1ShowMessage("Box " + boxNumber + " is already humming.");
  } else {
    room1ShowMessage("Box " + boxNumber + " is dead. Pick a wire, then the box.");
  }
}

function room1ShowMessage(message) {
  document.getElementById("room1-message").textContent = message;
}

function room1HighlightWire(color) {
  document.querySelectorAll(".room1-wire").forEach(function (wire) {
    wire.classList.remove("selected");
  });

  if (color) {
    document.getElementById("room1-wire-" + color).classList.add("selected");
  }
}

function room1ChooseWire(color) {
  room1SelectedWire = color;
  room1HighlightWire(color);
  room1ShowMessage("You hold the " + color + " wire.");
}

function room1ConnectWire(boxNumber) {
  if (boxNumber !== room1CurrentBox) {
    return;
  }

  if (!room1SelectedWire) {
    room1ShowMessage("Pick a wire first.");
    return;
  }

  if (room1ConnectedBoxes.includes(boxNumber)) {
    room1ShowMessage("That fuse box already has a wire.");
    return;
  }

  if (room1CorrectWires[boxNumber] !== room1SelectedWire) {
    playSound("wire-wrong");
    room1ShowMessage("Sparks fly. That wire doesn't belong here.");
    return;
  }

  room1ConnectedBoxes.push(boxNumber);
  sessionStorage.setItem("room1Boxes", JSON.stringify(room1ConnectedBoxes));
  room1MarkConnected(boxNumber);
  room1SelectedWire = "";
  room1HighlightWire("");
  playSound("wire-correct");

  if (room1PowerIsOn()) {
    playSound("power-on");
    setTimeout(function () {
      playSound("doors-open");
    }, 900);
    room1PowerSounds();
    room1ShowMessage("The power is back. You hear a door unlock nearby.");
    room1OpenDoors();
    setTimeout(closeModal, 1500);
  } else {
    room1ShowMessage("Box " + boxNumber + " hums to life.");
  }
}

function room1MarkConnected(boxNumber) {
  const box = document.getElementById("room1-box-" + boxNumber);
  box.classList.add("connected");
  box.textContent = "Box " + boxNumber + " - connected";
  document.getElementById("room1-wire-" + room1CorrectWires[boxNumber]).disabled = true;
}

// Put saved progress back after engine.js has built the tiles
document.addEventListener("DOMContentLoaded", function () {
  room1ConnectedBoxes.forEach(room1MarkConnected);

  if (room1PowerIsOn()) {
    room1OpenDoors();
  }
});

// Sparking fuse boxes until the power is back, then a steady hum
function room1PowerSounds() {
  if (room1PowerIsOn()) {
    stopLoop("fuse-crackle");
    setAmbience("ambience-room1-power");
  } else {
    startLoop("fuse-crackle");
  }
}

document.addEventListener("DOMContentLoaded", room1PowerSounds);

// The power opens the door to the body room first. The far door only
// unlocks once the body has been picked up.
function room1OpenDoors() {
  const bodyTaken = sessionStorage.getItem("room1Body") === "taken";
  const opened = bodyTaken ? [8, 9, 51, 52] : [51, 52];

  opened.forEach(function (tileId) {
    document.getElementById("t" + tileId).className = "tile floor";
  });
}

["red", "blue", "yellow"].forEach(function (color) {
  document.getElementById("room1-wire-" + color).addEventListener("click", function () {
    room1ChooseWire(color);
  });
});

[1, 2, 3].forEach(function (boxNumber) {
  document.getElementById("room1-box-" + boxNumber).addEventListener("click", function () {
    room1ConnectWire(boxNumber);
  });
});

// The robot body, used at the operating bed in room 2
function room1RemoveBody() {
  document.getElementById("t82").classList.remove("object");
  blockedTiles.splice(blockedTiles.indexOf(82), 1);
  delete rooms.room1.interactables[82];
}

function room1PickUpBody() {
  addItem("body");
  sessionStorage.setItem("room1Body", "taken");
  room1RemoveBody();

  if (room1PowerIsOn()) {
    room1OpenDoors();
    playSound("doors-open");
    openModal("You pick up the robot's body. Somewhere, another door unlocks.");
  } else {
    openModal("You pick up the robot's body.");
  }
}

// Keep the body gone when you come back
document.addEventListener("DOMContentLoaded", function () {
  if (sessionStorage.getItem("room1Body") === "taken") {
    room1RemoveBody();
  }
});

function room1ReadNote() {
  sessionStorage.setItem("room1Note", "read");
  playSound("paper");
  document.getElementById("t93").classList.remove("interactable");
  openSection("room1-note");
}

// The note glows until you have read it
document.addEventListener("DOMContentLoaded", function () {
  if (!sessionStorage.getItem("room1Note")) {
    document.getElementById("t93").classList.add("interactable");
  }
});
