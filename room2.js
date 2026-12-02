
rooms.room2 = {
  playerStart: 57,

  doorTiles: {
    8: "wood-door-left",
    9: "wood-door-middle",
    10: "wood-door-right",
    136: "iron-door-left",
    137: "iron-door-middle",
    138: "iron-door-right"
  },

  objects: {},

  props: [
    { name: "Operating bed", x: 7, y: 4, width: 2, height: 1.206, sprite: { x: 48, y: 140, width: 355, height: 214 } },
    { name: "Heart monitor", x: 9.2, y: 3.05, width: 0.65, height: 0.898, sprite: { x: 534, y: 105, width: 186, height: 257 } },
    { name: "Medicine cabinet", x: 11.1, y: 2.05, width: 0.88, height: 0.95, sprite: { x: 891, y: 82, width: 275, height: 297 } },
    { name: "IV stand", x: 6.1, y: 3.05, width: 0.55, height: 0.937, sprite: { x: 133, y: 484, width: 182, height: 310 } },
    { name: "Instrument cart", x: 5.1, y: 5.15, width: 0.95, height: 0.79, sprite: { x: 511, y: 541, width: 232, height: 193 } },
    { name: "Sink and towel", x: 1.03, y: 1.03, width: 0.94, height: 0.547, sprite: { x: 868, y: 526, width: 340, height: 198 } },
    { name: "Medical supplies", x: 11.1, y: 1.05, width: 2, height: 0.949, sprite: { x: 56, y: 967, width: 335, height: 159 } },
    { name: "Waste bin", x: 1.2, y: 2.1, width: 0.5, height: 0.594, sprite: { x: 566, y: 963, width: 122, height: 145 } },
    { name: "Surgical instrument tray", x: 9.2, y: 5.15, width: 0.55, height: 0.637, sprite: { x: 178, y: 180, width: 380, height: 440 }, atlas: "Tiles/Objects/surgery-props.png", atlasWidth: 2172, atlasHeight: 724 },
    { name: "Surgeon stool", x: 6.2, y: 5.5, width: 0.5, height: 0.746, sprite: { x: 948, y: 190, width: 278, height: 415 }, atlas: "Tiles/Objects/surgery-props.png", atlasWidth: 2172, atlasHeight: 724 },
    { name: "Oxygen cylinder", x: 10.2, y: 3.05, width: 0.4, height: 0.779, sprite: { x: 1652, y: 90, width: 285, height: 555 }, atlas: "Tiles/Objects/surgery-props.png", atlasWidth: 2172, atlasHeight: 724 }
  ],

  interactables: {
    36: "head",
    83: "robot",
    109: "brain",
    72: "table",
    73: "table",
    88: "table",
    89: "table",
    136: "exit",
    137: "exit",
    138: "exit"
  },

  exits: {
    136: {page: "room1.html", start: 8},
    137: {page: "room1.html", start: 9},
    49: {page: "room3.html", start: 64},
    65: {page: "room3.html", start: 80},
    81: {page: "room3.html", start: 96},
    64: {page: "room4.html", start: 49},
    80: {page: "room4.html", start: 65},
    96: {page: "room4.html", start: 81},
  },

  onStart: function () {
    collected = [];
    assembled = false;
    robotCollected = false;

    parts.forEach(function (part) {
      const item = document.createElement("div");
      item.id = "part-" + part.id;
      item.classList.add("pickup", part.className);
      document.getElementById("t" + part.tile).appendChild(item);
    });
  },

  onInteract: function (name) {
    // Pick up parts
    const part = parts.find(p => p.id === name);

    if (part && !collected.includes(name)) {
      collected.push(name);
      document.getElementById("part-" + name).remove();
      return;
    }

    // Assemble and pick up robot
    if (name === "table") {
      if (collected.length === 3 && !assembled) {
        assembled = true;

        const robot = document.createElement("div");
        robot.id = "assembled-robot";
        robot.classList.add("assembled-robot");

        const head = document.createElement("div");
        head.classList.add("head-piece");

        const body = document.createElement("div");
        body.classList.add("robot-piece");

        robot.appendChild(head);
        robot.appendChild(body);

        document.getElementById("t72").appendChild(robot);
      } 
      else if (assembled && !robotCollected) {
        robotCollected = true;
        document.getElementById("assembled-robot").remove();
        player.classList.add("carrying-robot");
      }

      return;
    }

    // Leave room
    if (name === "exit" && robotCollected) {
      window.location.href = "room3.html";
    }
  }
};

// Robot parts
const parts = [
  { id: "head", tile: 36, className: "head-piece" },
  { id: "robot", tile: 83, className: "robot-piece" },
  { id: "brain", tile: 109, className: "brain-piece" }
];

let collected = [];
let assembled = false;
let robotCollected = false;

rooms.room1 = rooms.room2;
