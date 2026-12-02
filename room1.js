
const room1CorrectWires = {
  1: "yellow",
  2: "red",
  3: "blue"
};

let room1SelectedWire = "";
let room1ConnectedBoxes = [];

rooms.room1 = {
  playerStart: 72,
  doorTiles: {
    8: "iron-door-left",
    9: "iron-door-right",
    136: "iron-door-left",
    137: "iron-door-right",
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
    18: "fuse-box"
  },
  objects: {},
  interactables: {
    31: "fuse-box",
    71: "fuse-box",
    18: "fuse-box"
  },
  exits: {
    8: {page: "room2.html", start: 136},
    9: {page: "room2.html", start: 137},
  },
  onInteract: function (name) {
    if (name === "fuse-box") {
      room1OpenFuseBox();
    }
  }
};

function room1FuseBox() {
  room1SelectedWire = "";
  room1ShowMessage("Choose a wire, then choose the box it belongs to.");
  openModal("", null);
  document.getElementById("room1-puzzle").classList.remove("hidden");
}

function room1OpenFuseBox() {
  room1FuseBox();
}

function room1ShowMessage(message) {
  document.getElementById("room1-message").textContent = message;
}

function room1ChooseWire(color) {
  room1SelectedWire = color;
  room1ShowMessage("You picked the " + color + " wire. Now choose a fuse box.");
}

function room1ConnectWire(boxNumber) {
  if (!room1SelectedWire) {
    room1ShowMessage("Pick a wire first.");
    return;
  }

  if (room1ConnectedBoxes.includes(boxNumber)) {
    room1ShowMessage("That fuse box already has a wire.");
    return;
  }

  if (room1CorrectWires[boxNumber] === room1SelectedWire) {
    room1ConnectedBoxes.push(boxNumber);
    document.getElementById("room1-box-" + boxNumber).classList.add("connected");
    document.getElementById("room1-wire-" + room1SelectedWire).disabled = true;
    room1SelectedWire = "";

    if (room1ConnectedBoxes.length === 3) {
      room1ShowMessage("All three wires are connected. The power is back on!");
    } else {
      room1ShowMessage("Correct! Pick another wire.");
    }
  } else {
    room1ShowMessage("That wire does not go to this box. Try another box.");
  }
}

document.getElementById("room1-wire-red").addEventListener("click", function () {
  room1ChooseWire("red");
});
document.getElementById("room1-wire-blue").addEventListener("click", function () {
  room1ChooseWire("blue");
});
document.getElementById("room1-wire-yellow").addEventListener("click", function () {
  room1ChooseWire("yellow");
});

document.getElementById("room1-box-1").addEventListener("click", function () {
  room1ConnectWire(1);
});
document.getElementById("room1-box-2").addEventListener("click", function () {
  room1ConnectWire(2);
});
document.getElementById("room1-box-3").addEventListener("click", function () {
  room1ConnectWire(3);
});
