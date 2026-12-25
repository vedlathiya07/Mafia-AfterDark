const { io } = require("socket.io-client");

function parseArgs(argv) {
  const args = {
    room: "",
    count: 4,
    server: process.env.MAFIA_SERVER_URL || "http://127.0.0.1:3000",
    behavior: "normal",
    rematchReady: true,
    chat: false,
  };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--room" && argv[i + 1]) args.room = argv[++i];
    else if (a === "--count" && argv[i + 1]) args.count = Number(argv[++i]);
    else if (a === "--server" && argv[i + 1]) args.server = argv[++i];
    else if (a === "--behavior" && argv[i + 1]) args.behavior = argv[++i];
    else if (a === "--no-rematch-ready") args.rematchReady = false;
    else if (a === "--chat") args.chat = true;
    else if (!a.startsWith("-")) positional.push(a);
  }
  if (!args.room && positional[0]) args.room = positional[0];
  if (positional[1]) args.count = Number(positional[1]);
  return args;
}

const opts = parseArgs(process.argv.slice(2));
const ROOM = opts.room;
const COUNT = opts.count || 4;
const SERVER = opts.server;

if (!ROOM || !Number.isInteger(COUNT) || COUNT < 1 || COUNT > 30) {
  console.log("Usage: node qa-players.cjs ROOMCODE 4");
  console.log("   or: npm run qa:players -- --room ROOMCODE --count 4 [--behavior normal|tie|abstain|delayed-ready]");
  process.exit(1);
}

const names = [
  "Aryan", "Meet", "Jay", "Dev",
  "Harsh", "Kunj", "Ravi", "Dhruv",
  "Yash", "Manav", "Raj", "Neel"
];

const botAvatars = [
  "stranger", "guardian", "monarch", "judge",
  "watcher", "marksman", "keeper", "ace",
  "duelist", "reaper", "champion", "detective"
];

const clients = [];
const pick = list =>
  list[Math.floor(Math.random() * list.length)];

console.log("Room:", ROOM);
console.log("Starting", COUNT, "automated players...");

for (let i = 0; i < COUNT; i++) {
  const name = names[i] || `Player${i + 1}`;
  const botAvatar = botAvatars[i % botAvatars.length];
  let playerId;
  let alive = true;

  const socket = io(SERVER, {
    transports: ["websocket", "polling"],
    reconnection: false,
    autoConnect: false,
    forceNew: true
  });

  clients.push(socket);

  socket.on("connect", () => {
    console.log(name, "connected");

    socket.emit("room:join", {
      code: ROOM,
      nickname: name,
      avatar: botAvatar
    });
  });

  socket.on("room:joined", ({ player }) => {
    playerId = player.id;
    console.log(name, "joined successfully");

    const readyDelay = opts.behavior === "delayed-ready" ? (i + 1) * 1200 : 150;
    setTimeout(() => {
      socket.emit("room:toggle-ready");
      console.log(name, "requested ready status");
    }, readyDelay);
  });

  socket.on("game:role-reveal", () => {
    alive = true;
    console.log(name, "received role");
  });

  socket.on("game:phase-changed", ({ phase, round }) => {
    if (i === 0) {
      console.log("\n-----------------------------");
      console.log("Round:", round, "| Phase:", phase);
      console.log("-----------------------------");
    }
  });

  socket.on("game:night-action-request", data => {
    if (!alive || !playerId) return;

    const type = data.actions?.[0];
    const targetId = pick(data.validTargets || []);

    if (!type || !targetId) return;

    socket.emit("game:night-action", {
      type,
      actorId: playerId,
      targetId,
      timestamp: Date.now(),
      resolved: false
    });

    console.log(name, "submitted night action");
  });

  socket.on("game:night-action-confirmed", () => {
    console.log(name, "night action accepted");
  });

  socket.on("game:voting-start", ({ candidates }) => {
    if (!alive || !playerId) return;

    const eligible = (candidates || []).filter(
      id => id !== playerId
    );

    let targetId = "abstain";
    if (opts.behavior === "abstain") {
      targetId = "abstain";
    } else if (opts.behavior === "tie" && eligible.length >= 2) {
      targetId = eligible[i % 2];
    } else {
      targetId = pick(eligible) || "abstain";
    }

    socket.emit("game:vote", { targetId });
    console.log(name, "submitted vote:", targetId);
  });

  socket.on("game:vote-cast", ({ voterId }) => {
    if (voterId === playerId) {
      socket.emit("game:confirm-vote");
    }
  });

  socket.on("game:morning-announcement", data => {
    if (data.eliminated?.includes(playerId)) {
      alive = false;
      console.log(name, "eliminated at night");
    }
  });

  socket.on("game:elimination", data => {
    if (data.playerId === playerId) {
      alive = false;
      console.log(name, "eliminated by vote");
    }
  });

  socket.on("game:win", ({ winningFaction }) => {
    if (i === 0) {
      console.log("Winner:", winningFaction);
    }
  });

  socket.on("game:draw", () => {
    if (i === 0) console.log("Match drawn");
  });

  socket.on("game:rematch", () => {
    alive = true;
    console.log(name, "rematch initiated");
    if (opts.rematchReady) {
      setTimeout(() => {
        socket.emit("room:toggle-ready");
        console.log(name, "ready for rematch");
      }, 300 + i * 200);
    }
  });

  socket.on("room:error", error => {
    console.error(name, "room error:", error);
  });

  socket.on("system:error", error => {
    console.error(name, "server error:", error);
  });

  socket.on("connect_error", error => {
    console.error(name, "connection failed:", error.message);
  });

  socket.on("disconnect", reason => {
    console.log(name, "disconnected:", reason);
  });

  setTimeout(() => socket.connect(), i * 500);
}

process.on("SIGINT", () => {
  console.log("Removing automated players...");

  for (const socket of clients) {
    if (socket.connected) socket.emit("room:leave");
  }

  setTimeout(() => {
    clients.forEach(socket => socket.disconnect());
    process.exit(0);
  }, 500);
});
