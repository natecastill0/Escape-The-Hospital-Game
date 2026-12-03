const room2MedicalSheet = "tiles/objects/hospital-props.png";
const room2SurgerySheet = "tiles/objects/surgery-props.png";

// The arm is not lying around: it is 3D printed in room 3
const room2PartTiles = { head: 36, leg: 83 };

const room2WireTurnedInto = {
  "─": "│",
  "│": "─",
  "└": "┌",
  "┌": "┐",
  "┐": "┘",
  "┘": "└"
};

const room2CorrectWires = "──┐┌─┘└──";
const room2Wires = ["│", "│", "┘", "┐", "│", "└", "┌", "│", "│"];

let room2Progress = { found: [], powered: false, hasRobot: false };

rooms.room2 = {
  playerStart: 57,
  doorTiles: {
    136: "iron-door-left",
    137: "iron-door-middle",
    138: "iron-door-right",
    49: "floor",
    65: "floor",
    81: "floor",
    64: "floor",
    80: "floor",
    96: "floor"
  },
  furniture: [
    { name: "operating bed", sheet: room2MedicalSheet, x: 7, y: 4, width: 2, height: 1.21, crop: "48 140 355 214" },
    { name: "heart monitor", sheet: room2MedicalSheet, x: 9.2, y: 3.05, width: 0.65, height: 0.9, crop: "534 105 186 257" },
    { name: "medicine cabinet", sheet: room2MedicalSheet, x: 11.1, y: 2.05, width: 0.88, height: 0.95, crop: "891 82 275 297" },
    { name: "IV stand", sheet: room2MedicalSheet, x: 6.1, y: 3.05, width: 0.55, height: 0.94, crop: "133 484 182 310" },
    { name: "instrument cart", sheet: room2MedicalSheet, x: 5.1, y: 5.15, width: 0.95, height: 0.79, crop: "511 541 232 193" },
    { name: "sink and towel", sheet: room2MedicalSheet, x: 1.03, y: 1.03, width: 0.94, height: 0.55, crop: "868 526 340 198" },
    { name: "medical supplies", sheet: room2MedicalSheet, x: 11.1, y: 1.05, width: 2, height: 0.95, crop: "56 967 335 159" },
    { name: "waste bin", sheet: room2MedicalSheet, x: 1.2, y: 2.1, width: 0.5, height: 0.59, crop: "566 963 122 145" },
    { name: "instrument tray", sheet: room2SurgerySheet, x: 9.2, y: 5.15, width: 0.55, height: 0.64, crop: "178 180 380 440" },
    { name: "stool", sheet: room2SurgerySheet, x: 6.2, y: 5.5, width: 0.5, height: 0.75, crop: "948 190 278 415" },
    { name: "oxygen cylinder", sheet: room2SurgerySheet, x: 10.2, y: 3.05, width: 0.4, height: 0.78, crop: "1652 90 285 555" }
  ],
  interactables: {
    36: "head",
    83: "leg",
    72: "table",
    73: "table"
  },
  exits: {
    136: { page: "room1.html", start: 24 },
    137: { page: "room1.html", start: 25 },
    138: { page: "room1.html", start: 25 },
    49: { page: "room3.html", start: 63 },
    65: { page: "room3.html", start: 79 },
    81: { page: "room3.html", start: 95 },
    64: { page: "room4.html", start: 49 },
    80: { page: "room4.html", start: 65 },
    96: { page: "room4.html", start: 81 }
  },
  onInteract: function (name) {
    if (room2PartTiles[name]) {
      room2PickUpPart(name);
    } else if (name === "table") {
      room2UseTable();
    }
  }
};

room2LoadProgress();
room2AllowWalkingOnIronDoors();

document.addEventListener("DOMContentLoaded", room2SetUp);

function room2LoadProgress() {
  const savedProgress = sessionStorage.getItem("room2Progress");

  if (savedProgress) {
    room2Progress = JSON.parse(savedProgress);
  }
}

function room2SaveProgress() {
  sessionStorage.setItem("room2Progress", JSON.stringify(room2Progress));
}

function room2AllowWalkingOnIronDoors() {
  walkableClasses.push("iron-door-left", "iron-door-middle", "iron-door-right");
}

function room2SetUp() {
  rooms.room2.furniture.forEach(function (furniture) {
    room2DrawFurniture(furniture);
    room2BlockFurnitureTiles(furniture);
  });

  Object.keys(room2PartTiles).forEach(room2AddPart);
  room2Progress.found.forEach(room2RemovePart);

  if (room2Progress.hasRobot) {
    room2AddRobot(player);
  } else if (room2Progress.powered) {
    room2BuildRobotOnBed();
  }

  if (room2Progress.found.length === 0) {
    room2ShowMessage("Find the head, leg and arm, then bring them to the operating bed. Press E to use things.");
  }
}

function room2ShowMessage(text) {
  openModal(text);
  document.getElementById("board").classList.add("hidden");
}

function room2PlaceOnGrid(element, column, row) {
  element.style.left = (column / columns) * 100 + "%";
  element.style.top = (row / rows) * 100 + "%";
}

function room2AddDiv(parent, className) {
  const div = document.createElement("div");
  div.className = className;
  parent.appendChild(div);
  return div;
}

function room2DrawFurniture(furniture) {
  const svgNamespace = "http://www.w3.org/2000/svg";

  const picture = document.createElementNS(svgNamespace, "svg");
  picture.setAttribute("class", "prop");
  picture.setAttribute("viewBox", furniture.crop);
  picture.setAttribute("preserveAspectRatio", "none");

  const sheetImage = document.createElementNS(svgNamespace, "image");
  sheetImage.setAttribute("href", furniture.sheet);
  picture.appendChild(sheetImage);

  picture.style.width = (furniture.width / columns) * 100 + "%";
  picture.style.height = (furniture.height / rows) * 100 + "%";
  room2PlaceOnGrid(picture, furniture.x, furniture.y);

  document.getElementById("room").appendChild(picture);
}

function room2BlockFurnitureTiles(furniture) {
  const row = Math.floor(furniture.y);

  for (let column = Math.floor(furniture.x); column < furniture.x + furniture.width; column++) {
    blockedTiles.push(row * columns + column + 1);
  }
}

function room2AddPart(name) {
  const tile = room2PartTiles[name];
  const part = room2AddDiv(document.getElementById("room"), "part " + name);

  part.id = "part-" + name;
  room2PlaceOnGrid(part, (tile - 1) % columns, Math.floor((tile - 1) / columns));
  blockedTiles.push(tile);
}

function room2RemovePart(name) {
  const tile = room2PartTiles[name];

  document.getElementById("part-" + name).remove();
  delete rooms.room2.interactables[tile];
  blockedTiles.splice(blockedTiles.indexOf(tile), 1);
}

function room2PartCount() {
  return room2Progress.found.length + (hasItem("arm") ? 1 : 0);
}

function room2PickUpPart(name) {
  room2RemovePart(name);
  room2Progress.found.push(name);
  room2SaveProgress();
  addItem(name);
  room2ShowMessage("You picked up the " + name + " (" + room2PartCount() + "/3).");
}

function room2UseTable() {
  if (!room2Progress.powered && room2PartCount() < 3) {
    room2ShowMessage("Find all 3 robot parts first (" + room2PartCount() + "/3).");
  } else if (!room2Progress.powered) {
    room2OpenWirePuzzle();
  } else if (!room2Progress.hasRobot) {
    room2PickUpRobot();
  } else {
    room2ShowMessage("The table is empty.");
  }
}

function room2OpenWirePuzzle() {
  openModal("Click the tiles to connect the wire from the left of the top row to the right of the bottom row, using all 9.");
  document.getElementById("board").classList.remove("hidden");
  room2DrawWireBoard();
}

function room2DrawWireBoard() {
  const board = document.getElementById("board");
  board.innerHTML = "";

  room2Wires.forEach(function (wire, index) {
    const button = document.createElement("button");
    button.textContent = wire;
    button.onclick = function () {
      room2TurnWire(index);
    };
    board.appendChild(button);
  });
}

function room2TurnWire(index) {
  room2Wires[index] = room2WireTurnedInto[room2Wires[index]];
  room2DrawWireBoard();

  if (room2Wires.join("") === room2CorrectWires) {
    room2Progress.powered = true;
    room2SaveProgress();
    // The parts are now built into the robot
    ["head", "leg", "arm"].forEach(removeItem);
    room2BuildRobotOnBed();
    room2ShowMessage("Power restored! Press E at the table again to take the robot.");
  }
}

function room2AddRobot(parent) {
  const robot = room2AddDiv(parent, "robot");
  room2AddDiv(robot, "arm");
  room2AddDiv(robot, "leg");
  room2AddDiv(robot, "head");
  return robot;
}

function room2BuildRobotOnBed() {
  const robot = room2AddRobot(document.getElementById("room"));
  robot.id = "robot-on-bed";
  room2PlaceOnGrid(robot, 7, 4);
}

function room2PickUpRobot() {
  room2Progress.hasRobot = true;
  room2SaveProgress();
  addItem("robot");
  document.getElementById("robot-on-bed").remove();
  room2AddRobot(player);
  room2ShowMessage("You picked up the robot.");
}