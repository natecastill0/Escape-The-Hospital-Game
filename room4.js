//mark js
//maybe make something in the corner that falls over and gas expands and then you have to be quick to escape
//alert("Welcome to Room 4, use WASD to move, E to interact, you have 2 minutes, vaccinate the guy and take his limb! good luck!");
let hasRun = false;
let vaccinated = false;
let dialogueTimer = null;
let counter = 0;
const room4Vaccines = ["redVaccine", "greenVaccine", "blueVaccine", "orangeVaccine"];
const room4Supplies = ["scalpel", ...room4Vaccines];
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
      document.getElementById("vaccineModal").classList.remove("hidden");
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
          timeLeft = timeLeft / 2;
          counter ++;
        } else {
          timeLeft = timeLeft - 20;
        }
        dialogueThing(listOfDialogue[3]);
        Math.floor(timeLeft);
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
        addItem("scalpel");
        equipItem("scalpel");
        alert("Scalpel has been Equipped");
      }
    }
   else if (name == "clipboard") {
      openClipBoard();
   } 
  }
};

window.addEventListener("load", function() {
  document.getElementById("t21").classList.add("interactable");
  document.getElementById("t27").classList.add("interactable");
});

const listOfDialogue = ["It's unfortunate this guy passed away in this dump, though to not end up like this I must take his robotic leg!", 
                        "Before cutting his leg off, I must make sure to vaccinate the area!",
                        "I have done it! I now need the scalpel to cut off his leg and take it with me!",
                        "I injected the wrong vaccine! I am running out of time.",
                        "I now have his leg! I must leave now."];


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

function closeClipBoard() {
  document.getElementById("clipboardModal").classList.add("hidden");
}

function openClipBoard() {
  document.getElementById("clipboardModal").classList.remove("hidden");
}

let vaccineModal = true;

function closeModal() {
  if (vaccineModal == true) {
    document.getElementById("vaccineModal").classList.add("hidden");
  } else {
    document.getElementById("pigpenModal").classList.add("hidden");
  }
}

function nextModal() {
  if (vaccineModal == true) {
    vaccineModal = false;
    document.getElementById("vaccineModal").classList.add("hidden");
    document.getElementById("pigpenModal").classList.remove("hidden");
  } else if (vaccineModal == false) {
    vaccineModal = true;
    document.getElementById("pigpenModal").classList.add("hidden");
    document.getElementById("vaccineModal").classList.remove("hidden"); 
  }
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
  alert("Time's up!");
  document.getElementById("returnByDeath").currentTime = 0;
  document.getElementById("returnByDeath").play();
  resetRoom();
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

  // 6. Close modals and reset which one shows first
  document.getElementById("vaccineModal").classList.add("hidden");
  document.getElementById("pigpenModal").classList.add("hidden");
  vaccineModal = true;

  // 7. Put the player back at the start (variables come from engine.js)
  playerTile = rooms.room4.playerStart;
  document.getElementById("t" + playerTile).appendChild(player);
  facing = null;
  heldItem = null;
  updatePlayerSprite();

  // 8. Reset and restart the timer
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