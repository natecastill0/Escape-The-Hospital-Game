//mark js
//maybe make something in the corner that falls over and gas expands and then you have to be quick to escape
let hasRun = false;
let vaccinated = false;
let dialogueTimer = null;
let counter = 0;
let timedOut = false;
const room4Vaccines = ["redVaccine", "greenVaccine", "blueVaccine", "orangeVaccine"];
const room4Supplies = ["scalpel", ...room4Vaccines];
let correctVaccine;
function room4Done() {
  return sessionStorage.getItem("room4") === "done";
}

rooms.room4 = {
  playerStart: 66,
  doorTiles: {
    49: "wood-door-left",
    65: "wood-door-middle",
    81: "wood-door-right",
    43: "floorBlood"
  },
  objects: {
    21: "tiles/objects/vaccine_cabinet.png",
    27: "overlay/Guy_With_Leg.png",
    18: "tiles/objects/left_table.png",
    19: "tiles/objects/right_table.png",
    91: "tiles/objects/makebead-32x32 (14).png",
    92: "tiles/objects/makebead-32x32 (15).png",
    114: "overlay/clipboard.png"
  },
  interactables: {
    21: "vaccine_cabinet",
    27: "Guy_With_Leg",
    18: "left_table",
    19: "right_table",
    114: "clipboard"
  },
  exits: {
    49: {page: "room2.html", start: 79},
    65: {page: "room2.html", start: 79},
    81: {page: "room2.html", start: 79}
  },
  onInteract: function (name) {
    if (name === "vaccine_cabinet") {
      document.getElementById("t21").classList.remove("interactable");
      openSection("room4-cabinet");
    }
    else if (name == "Guy_With_Leg") {
      document.getElementById("t27").classList.remove("interactable");
      const equipped = getEquippedItem();

      if (room4Done()) {
        dialogueThing(listOfDialogue[4]);
      } else if (equipped == "scalpel" && vaccinated == false) {
        dialogueThing(listOfDialogue[1]);
      } else if (equipped == "scalpel") {
        document.getElementById("blackScreenCover").classList.remove("hidden");
        document.getElementById("SPLAT").play();
        setTimeout(() => {
          document.getElementById("blackScreenCover").classList.add("hidden");
          room4Supplies.forEach(removeItem);
          addItem("patientLeg");
          finishRoom4();
          sessionStorage.setItem("room4", "done");
        }, 1250);
      } else if (equipped == "blueVaccine") {
        dialogueThing(listOfDialogue[2]);
        vaccinated = true;
      } else if (room4Vaccines.includes(equipped)) {
        if (counter == 0) {
          timeLeft = Math.floor(timeLeft / 2);
          counter ++;
        } else {
          timeLeft = timeLeft - 20;
        }
        dialogueThing(listOfDialogue[3]);
      } else {
        // Nothing equipped, or an item that does nothing here
        dialogueThing(listOfDialogue[0]);
      }
    }
    else if (name == "left_table" || name == "right_table") {
      if (room4Done()) {
        return;
      } else {
        document.getElementById("equipSound").currentTime = 0;
        document.getElementById("equipSound").play();
        showHint("Scalpel equipped.");
        addItem("scalpel");
        equipItem("scalpel");
      }
    }
    else if (name == "clipboard") {
      openSection("room4-clipboard");
    }
  },
  onModalClose: function () {
    // The room starts over once you close the "time's up" message
    if (timedOut) {
      timedOut = false;
      document.getElementById("returnByDeath").currentTime = 0;
      document.getElementById("returnByDeath").play();
      resetRoom();
    }
  }
};

window.addEventListener("load", function() {
  document.getElementById("t21").classList.add("interactable");
  document.getElementById("t27").classList.add("interactable");
});

const listOfDialogue = ["Poor man... the doctors did this to him. I need that robotic leg, or I'll end up the same way.",
                        "I should vaccinate the area before I cut.",
                        "Done. Now I need the scalpel.",
                        "Wrong vaccine! I'm losing time.",
                        "I have the leg. Time to go."];


function dialogueThing(passedDialogue) {
  if (!hasRun) {
    hasRun = true;
    document.getElementById("dialogueBox").classList.remove("hidden");
    document.getElementById("dialogueText").textContent = passedDialogue;
    dialogueTimer = setTimeout(() => {
      document.getElementById("dialogueBox").classList.add("hidden");
      document.getElementById("dialogueText").textContent = "";
      hasRun = false;
    }, 5000);
  }
}

function skipDialogue() {
  clearTimeout(dialogueTimer);
  document.getElementById("dialogueBox").classList.add("hidden");
  document.getElementById("dialogueText").textContent = "";
  hasRun = false;
}

function pickUpVaccine(vaccine) {
  closeModal();

  if (room4Done()) {
    return;
  }

  const image = vaccine.getAttribute("src");
  const id = room4Vaccines.find(function (name) {
    return items[name].image === image;
  });

  document.getElementById("equipSound").currentTime = 0;
  document.getElementById("equipSound").play();
  showHint(items[id].name + " equipped.");
  addItem(id);
  equipItem(id);
}

let timeLeft = 120;
let timerInterval = null;

function startTimer() {
  if (timerInterval) return; // already running, don't start a second one

  timerInterval = setInterval(function () {
    timeLeft--;
    document.getElementById("timer").textContent = timeLeft;

    if (timeLeft <= 0) {
      document.getElementById("timer").textContent = 0;
      clearInterval(timerInterval);
      timeUp();
    }
  }, 1000);
}

function timeUp() {
  if (inventoryOpen) {
    toggleInventory();
  }

  timedOut = true;
  openModal("Time's up! Everything goes dark...");
}

function resetRoom() {
  // 1. Doors back (opposite of doorsToFloor)
  const doors = {
    49: "wood-door-left",
    65: "wood-door-middle",
    81: "wood-door-right"
  };

  for (const id in doors) {
    const tile = document.getElementById("t" + id);
    tile.classList.remove("floor");
    tile.classList.add(doors[id]);
  }

  // 2. Guy gets his leg back
  document.getElementById("t27").style.setProperty("--object-image", 'url("overlay/Guy_With_Leg.png")');

  // 3. Take away this room's items (parts from other rooms are kept)
  room4Supplies.forEach(removeItem);
  removeItem("patientLeg");

  // 4. Reset puzzle state
  vaccinated = false;

  // 5. Clear any dialogue
  clearTimeout(dialogueTimer);
  document.getElementById("dialogueBox").classList.add("hidden");
  document.getElementById("dialogueText").textContent = "";
  hasRun = false;

  // 6. Put the player back at the start (variables come from engine.js)
  playerTile = rooms.room4.playerStart;
  document.getElementById("t" + playerTile).appendChild(player);
  facing = null;
  heldItem = null;
  updatePlayerSprite();

  // 7. Reset and restart the timer
  clearInterval(timerInterval);
  timerInterval = null;
  timeLeft = 120;
  document.getElementById("timer").textContent = timeLeft;
  startTimer();
}

function doorsToFloor() {
  const doorClasses = ["wood-door-left", "wood-door-middle", "wood-door-right"];

  [49, 65, 81].forEach(function (id) {
    const tile = document.getElementById("t" + id);
    tile.classList.remove(...doorClasses);
    tile.classList.add("floor");
  });
}

// Leg taken: doors open and the timer stops
function finishRoom4() {
  removeLeg();
  doorsToFloor();
  clearInterval(timerInterval);
}

document.addEventListener("DOMContentLoaded", function () {
  if (sessionStorage.getItem("room4") === "done") {
    vaccinated = true;
    finishRoom4();
  } else {
    // A reload restarts the room, so its items go back too
    room4Supplies.forEach(removeItem);
  }
});

function removeLeg() {
  const tile = document.getElementById("t27");
  tile.style.setProperty("--object-image", 'url("overlay/Guy_Without_Leg.png")');
}

startTimer();