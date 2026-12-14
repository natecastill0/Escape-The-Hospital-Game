const room3Images = {
  computer: "overlay/computer-screen.png",
  compCorrect: "overlay/computer-correct.png",
  compIncorrect: "overlay/computer-incorrect.png",
  compPrint: "overlay/computer-print.png",
  fridgePost: "overlay/fridge-postit.png",
  fridgeOpen: "overlay/fridge-open.png",
  fridgeSrl: "overlay/fridge-scroll.png"
};

let room3DeskSolved = sessionStorage.getItem("room3Desk") === "solved";
let room3ArmPrinted = sessionStorage.getItem("room3Arm") === "printed";

// Where START PRINT is on computer-print.png, as fractions of the picture
const room3PrintButton = { left: 0.47, right: 0.9, top: 0.66, bottom: 0.78 };

rooms.room3 = {
  playerStart: 80,
  doorTiles: {
    64: "floor",
    80: "floor",
    96: "floor",
    119: "floorBlood",
    106: "floorBlood",
    110: "floorBlood",
    72: "floorBlood",
    59: "floorBlood",
    47: "floorBlood",
    85: "floorBlood",
    67: "floorBlood",
    39: "floorBlood"
  },
  objects: {
    18: "tiles/beds/Obed-T1.png",
    19: "tiles/beds/Obed-T2.png",
    34: "tiles/beds/Obed-M1.png",
    35: "tiles/beds/Obed-M2.png",
    50: "tiles/beds/Obed-B1.png",
    51: "tiles/beds/Obed-B2.png",

    21: "tiles/beds/Pbed-T1.png",
    22: "tiles/beds/Pbed-T2.png",
    37: "tiles/beds/Pbed-M1.png",
    38: "tiles/beds/Pbed-M2.png",
    53: "tiles/beds/Pbed-B1.png",
    54: "tiles/beds/Pbed-B2.png",

    24: "tiles/beds/Gbed-T1.png",
    25: "tiles/beds/Gbed-T2.png",
    40: "tiles/beds/Gbed-M1.png",
    41: "tiles/beds/Gbed-M2.png",
    56: "tiles/beds/Gbed-B1.png",
    57: "tiles/beds/Gbed-B2.png",

    28: "tiles/objects/Ldesk.png",
    29: "tiles/objects/Rdesk.png",
    127: "tiles/objects/floor_mop_tile.png",

    31: "tiles/objects/3d-printer.png",

    81: "tiles/objects/fridge.png"
  },
  interactables: {
    28: "desk",
    29: "desk",
    81: "fridge",
    127: "mop"
  },
  exits: {
    64: { page: "room2.html", start: 66 },
    80: { page: "room2.html", start: 66 },
    96: { page: "room2.html", start: 66 }
  },
  onInteract: function (name) {
    if (name === "desk") {
      room3OpenDesk();
    } else if (name === "mop") {
      room3ToggleMop();
    } else if (name === "fridge") {
      room3OpenFridge();
    }
  },
  onAction: mopFloor
};

// Put back the floor the way you left it (mopped or not)
Object.assign(rooms.room3.doorTiles, JSON.parse(sessionStorage.getItem("room3Floor")));

function room3Sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function room3OpenDesk() {
  if (!room3DeskSolved) {
    openModal("", room3Images.computer);
    const input = document.getElementById("room3-password");
    document.getElementById("room3-login").classList.remove("hidden");
    input.value = "";
    input.focus();
  } else if (!room3ArmPrinted) {
    openModal("", room3Images.compPrint);
  } else {
    openModal("The printer is empty now.", room3Images.compCorrect);
  }
}

function room3OnPrintButton(event) {
  const image = event.target;

  if (!image.src.includes(room3Images.compPrint)) {
    return false;
  }

  const x = event.offsetX / image.clientWidth;
  const y = event.offsetY / image.clientHeight;

  return x >= room3PrintButton.left && x <= room3PrintButton.right &&
    y >= room3PrintButton.top && y <= room3PrintButton.bottom;
}

function room3PrintArm() {
  room3ArmPrinted = true;
  sessionStorage.setItem("room3Arm", "printed");
  addItem("printedArm");
  playSound("printer");
  openModal("The printer hums and drops out a robot arm.", room3Images.compCorrect);
}

document.getElementById("modal-image").addEventListener("click", function (event) {
  if (room3OnPrintButton(event)) {
    room3PrintArm();
  }
});

document.getElementById("modal-image").addEventListener("mousemove", function (event) {
  event.target.style.cursor = room3OnPrintButton(event) ? "pointer" : "default";
});

async function room3CheckPassword(event) {
  event.preventDefault();

  const password = "opg";
  const entry = document.getElementById("room3-password").value.replace(/\s/g, "").toLowerCase();
  const modalImage = document.getElementById("modal-image");

  document.getElementById("room3-login").classList.add("hidden");

  if (entry === password) {
    room3DeskSolved = true;
    sessionStorage.setItem("room3Desk", "solved");
    playSound("success");
    modalImage.src = room3Images.compCorrect;

    await room3Sleep(500);

    // Skip this if the player already moved on to another popup
    if (modalOpen && modalImage.src.includes(room3Images.compCorrect)) {
      modalImage.src = room3Images.compPrint;
    }
  } else {
    playSound("error");
    modalImage.src = room3Images.compIncorrect;
  }
}

document.getElementById("room3-login").addEventListener("submit", room3CheckPassword);

function room3ToggleMop() {
  if (heldItem !== "mop") {
    setHeldItem("mop");
    playSound("mop-pickup");
    showHintOnce("space", "Press Space to use what you're holding.");
  } else {
    setHeldItem(null);
  }
}

function mopFloor() {
  if (heldItem === "mop") {
    playSound("mop");
    const currentTile = document.getElementById("t" + playerTile);

    if (currentTile.classList.contains("floorBlood")) {
      currentTile.classList.remove("floorBlood");
      currentTile.classList.add("floor");

      rooms.room3.doorTiles[playerTile] = "floor";
    } else {
      currentTile.classList.remove("floor");
      currentTile.classList.add("floorBlood");

      rooms.room3.doorTiles[playerTile] = "floorBlood";
    }

    sessionStorage.setItem("room3Floor", JSON.stringify(rooms.room3.doorTiles));
  }
}

function room3OpenFridge() {
  const noBloodLeft = document.querySelector(".floorBlood") === null;
  playSound(noBloodLeft ? "cabinet" : "paper");

  // The fridge glows until the floor is clean and it has really been opened
  if (noBloodLeft) {
    document.getElementById("t81").classList.remove("interactable");
  }

  openModal("", noBloodLeft ? room3Images.fridgeOpen : room3Images.fridgePost);
}

function room3ModalChange(event) {
  if (event.target.tagName === "BUTTON") {
    return;
  }

  const modalImage = document.getElementById("modal-image");

  if (modalImage.src.includes(room3Images.fridgeOpen)) {
    modalImage.src = room3Images.fridgeSrl;
    playSound("paper");
  }
}

document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("t81").classList.add("interactable");
});
