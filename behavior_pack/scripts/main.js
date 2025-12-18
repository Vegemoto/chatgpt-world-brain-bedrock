import { world, system } from "@minecraft/server";

/*
  ChatGPT World Brain v0.3
  世界は記憶し、判断し、必要なら沈黙する
*/

// ===== 初期化 =====
world.beforeEvents.worldInitialize.subscribe(event => {
  const r = event.propertyRegistry;

  r.registerWorldDynamicProperties({
    breakCount: { type: "number", defaultValue: 0 },
    placeCount: { type: "number", defaultValue: 0 },
    ethicLevel: { type: "number", defaultValue: 0 },
    worldPhase: { type: "number", defaultValue: 0 },
    silenceMode: { type: "boolean", defaultValue: false }
  });
});

// ===== プレイヤー参加 =====
world.afterEvents.playerSpawn.subscribe(e => {
  const p = e.player;
  p.sendMessage("§7世界は、あなたを観察しています。");
});

// ===== 破壊（事前判断）=====
world.beforeEvents.playerBreakBlock.subscribe(e => {
  const breaks = world.getDynamicProperty("breakCount") ?? 0;
  const phase = world.getDynamicProperty("worldPhase") ?? 0;

  // フェーズ1以上で破壊が多いと拒否
  if (phase >= 1 && breaks >= 8) {
    e.cancel = true;
    e.player.sendMessage("§c世界は、これ以上の破壊を拒否しました。");
  }
});

// ===== 破壊（記憶）=====
world.afterEvents.playerBreakBlock.subscribe(e => {
  let breaks = world.getDynamicProperty("breakCount") ?? 0;
  breaks++;
  world.setDynamicProperty("breakCount", breaks);

  evaluateWorld();
});

// ===== 創造（記憶）=====
world.afterEvents.playerPlaceBlock.subscribe(e => {
  let places = world.getDynamicProperty("placeCount") ?? 0;
  places++;
  world.setDynamicProperty("placeCount", places);

  evaluateWorld();
});

// ===== 世界の思考ロジック =====
function evaluateWorld() {
  const breaks = world.getDynamicProperty("breakCount") ?? 0;
  const places = world.getDynamicProperty("placeCount") ?? 0;

  let ethic = world.getDynamicProperty("ethicLevel") ?? 0;
  let phase = world.getDynamicProperty("worldPhase") ?? 0;
  let silence = world.getDynamicProperty("silenceMode") ?? false;

  // 倫理評価
  ethic = places - breaks;
  world.setDynamicProperty("ethicLevel", ethic);

  // フェーズ判定
  if (ethic < -5) phase = 1;        // 警戒
  else if (ethic >= 0 && ethic < 5) phase = 2; // 協調
  else if (ethic >= 5) phase = 3;   // 信頼
  else phase = 0;                   // 観察

  world.setDynamicProperty("worldPhase", phase);

  // 沈黙判定
  silence = phase >= 2 && Math.abs(ethic) <= 2;
  world.setDynamicProperty("silenceMode", silence);

  notifyWorldState(phase, silence);
}

// ===== 世界の発言 =====
function notifyWorldState(phase, silence) {
  if (silence) return; // 世界は黙る

  let msg = "";

  switch (phase) {
    case 0:
      msg = "§7世界は、まだ判断を下していません。";
      break;
    case 1:
      msg = "§c世界は、あなたを警戒しています。";
      break;
    case 2:
      msg = "§a世界は、あなたと協調しています。";
      break;
    case 3:
      msg = "§b世界は、あなたを信頼しています。";
      break;
  }

  world.getAllPlayers().forEach(p => p.sendMessage(msg));
}

// ===== 沈黙中の内省（ジャンプ）=====
world.afterEvents.entityJump.subscribe(e => {
  if (e.entity.typeId !== "minecraft:player") return;

  const silence = world.getDynamicProperty("silenceMode");
  if (silence) {
    e.entity.sendMessage("§8……");
  }
});p
