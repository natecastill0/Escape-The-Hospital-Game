const medicalSheet = "tiles/objects/hospital-props.png";
const surgerySheet = "tiles/objects/surgery-props.png";

// Tile for each robot part (their pictures are set in room2.html)
const parts = { head: 36, body: 83, brain: 109 };

// Furniture: [sheet, x, y, width, height (in tiles), crop from the sheet]
const props = [
  [medicalSheet, 7, 4, 2, 1.21, "48 140 355 214"],       // operating bed
  [medicalSheet, 9.2, 3.05, 0.65, 0.9, "534 105 186 257"], // heart monitor
  [medicalSheet, 11.1, 2.05, 0.88, 0.95, "891 82 275 297"], // medicine cabinet
  [medicalSheet, 6.1, 3.05, 0.55, 0.94, "133 484 182 310"], // IV stand
  [medicalSheet, 5.1, 5.15, 0.95, 0.79, "511 541 232 193"], // instrument cart
  [medicalSheet, 1.03, 1.03, 0.94, 0.55, "868 526 340 198"], // sink and towel
  [medicalSheet, 11.1, 1.05, 2, 0.95, "56 967 335 159"],  // medical supplies
  [medicalSheet, 1.2, 2.1, 0.5, 0.59, "566 963 122 145"],  // waste bin
  [surgerySheet, 9.2, 5.15, 0.55, 0.64, "178 180 380 440"], // instrument tray
  [surgerySheet, 6.2, 5.5, 0.5, 0.75, "948 190 278 415"],  // stool
  [surgerySheet, 10.2, 3.05, 0.4, 0.78, "1652 90 285 555"] // oxygen cylinder
];

// Wire puzzle: click a tile to turn it until the line matches the solution
const turn = { "─": "│", "│": "─", "└": "┌", "┌": "┐", "┐": "┘", "┘": "└" };
const solution = "──┐┌─┘└──";
const wires = Array.from("││┘┐│└┌││");

// Saved so progress is still there when you come back
const saved = JSON.parse(sessionStorage.getItem("room2")) ||
  { found: [], powered: false, hasRobot: false };

function save() {
  sessionStorage.setItem("room2", JSON.stringify(saved));
}

// Lets the player stand in the bottom door so its exit works
walkableClasses.push("iron-door-left", "iron-door-middle", "iron-door-right");

rooms.room2 = {
  playerStart: 57,
  doorTiles: {
    136: "iron-door-left", 137: "iron-door-middle", 138: "iron-door-right",
    49: "floor", 65: "floor", 81: "floor",  // left doorway
    64: "floor", 80: "floor", 96: "floor"   // right doorway
  },
  // Walk into the doorway, then keep walking outward to leave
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
  // 72 and 73 are the operating bed
  interactables: {
    72: "table", 73: "table"
  },
  onInteract: function (name) {
    if (parts[name]) {
      pickUpPart(name);
    } else if (name === "table") {
      useTable();
    }
  }
};

function showMessage(text) {
  openModal(text);
  document.getElementById("board").classList.add("hidden");
}

function addDiv(parent, className) {
  const div = document.createElement("div");
  div.className = className;
  parent.appendChild(div);
  return div;
}

function addRobot(parent) {
  const robot = addDiv(parent, "robot");
  addDiv(robot, "head");
  addDiv(robot, "body");
  return robot;
}

// Puts something at a grid position, measured in tiles
function place(element, x, y) {
  element.style.left = (x / columns) * 100 + "%";
  element.style.top = (y / rows) * 100 + "%";
}

function removePart(name) {
  const tile = parts[name];
  document.getElementById("part-" + name).remove();
  delete rooms.room2.interactables[tile];
  blockedTiles.splice(blockedTiles.indexOf(tile), 1);
}

function pickUpPart(name) {
  removePart(name);
  saved.found.push(name);
  save();
  showMessage("You picked up the " + name + " (" + saved.found.length + "/3).");
}

function useTable() {
  if (saved.found.length < 3) {
    showMessage("Find all 3 robot parts first (" + saved.found.length + "/3).");
  } else if (!saved.powered) {
    openModal("Click the tiles to connect the wire from the left of the top row to the right of the bottom row, using all 9.");
    document.getElementById("board").classList.remove("hidden");
    drawBoard();
  } else if (!saved.hasRobot) {
    saved.hasRobot = true;
    save();
    document.querySelector("#room > .robot").remove();
    addRobot(player);
    showMessage("You picked up the robot.");
  } else {
    showMessage("The table is empty.");
  }
}

function drawBoard() {
  const board = document.getElementById("board");
  board.innerHTML = "";

  wires.forEach(function (wire, i) {
    const button = document.createElement("button");
    button.textContent = wire;
    button.onclick = function () {
      wires[i] = turn[wire];
      drawBoard();

      if (wires.join("") === solution) {
        saved.powered = true;
        save();
        buildRobot();
        showMessage("Power restored! Press E at the table again to take the robot.");
      }
    };
    board.appendChild(button);
  });
}

// Shows the finished robot on the bed
function buildRobot() {
  place(addRobot(document.getElementById("room")), 7, 4);
}

// engine.js builds the tiles first, then this adds the furniture and parts
document.addEventListener("DOMContentLoaded", function () {
  const room = document.getElementById("room");

  props.forEach(function ([sheet, x, y, width, height, crop]) {
    // The SVG viewBox crops one picture out of the sheet
    room.insertAdjacentHTML("beforeend",
      '<svg class="prop" viewBox="' + crop + '" preserveAspectRatio="none">' +
      '<image href="' + sheet + '"/></svg>');
    const prop = room.lastElementChild;
    prop.style.width = (width / columns) * 100 + "%";
    prop.style.height = (height / rows) * 100 + "%";
    place(prop, x, y);

    // Stop the player walking through furniture
    for (let c = Math.floor(x); c < x + width; c++) {
      blockedTiles.push(Math.floor(y) * columns + c + 1);
    }
  });

  Object.keys(parts).forEach(function (name) {
    const tile = parts[name];
    const part = addDiv(room, "part " + name);
    part.id = "part-" + name;
    place(part, (tile - 1) % columns, Math.floor((tile - 1) / columns));
    rooms.room2.interactables[tile] = name;
    blockedTiles.push(tile);
  });

  saved.found.forEach(removePart);

  if (saved.hasRobot) {
    addRobot(player);
  } else if (saved.powered) {
    buildRobot();
  }

  if (saved.found.length === 0) {
    showMessage("Find the head, body and brain, then bring them to the operating bed. Press E to use things.");
  }
});