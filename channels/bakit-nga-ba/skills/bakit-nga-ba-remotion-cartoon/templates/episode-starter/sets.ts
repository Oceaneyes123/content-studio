// Starter StageSets Builder: copy to `src/videos/<slug>/sets.ts`
// and change the engine import below to `../../engine`.
import * as THREE from "three";
import {
  StageSetHandle,
  Batch,
  texCobble,
  texGround,
  texWoodPlanks,
  makeToonMaterial,
  PracticalLightSample,
  buildInteriorRoom,
  addHeritageHouse,
  addSwayingBanderitas,
  addStylizedTree,
  addStreetLamp,
  makeSignboardMesh,
  makeHandwritingReveal,
  makeDocumentProp,
} from "../../../../src/engine";

export function buildEpisodeSets(): StageSetHandle[] {
  // 1. Exterior 3-Plane Plaza Set
  const plazaGroup = new THREE.Group();
  const plazaPracticals: PracticalLightSample[] = [];
  const plazaBatch = new Batch();

  const cobbleMat = makeToonMaterial({ map: texCobble("#8b7d75", "#4c413d", 6, 6, 101), blotch: 0.06 });
  const grassMat = makeToonMaterial({ map: texGround("#5b8f47", "#487536", 8, 8, 202), blotch: 0.08 });
  plazaBatch.box(grassMat, 64, 0.3, 64, 0, -0.18, -5, 0, 0, { uvMode: "preserve" });
  plazaBatch.box(cobbleMat, 16, 0.12, 18, 0, -0.05, 1, 0, 0, { uvMode: "preserve" });

  addHeritageHouse(plazaBatch, plazaGroup, { x: -7.5, z: -4.2, yaw: 0.5, litWindows: true });
  addHeritageHouse(plazaBatch, plazaGroup, { x: 7.8, z: -4.6, yaw: -0.5, litWindows: true });
  addStylizedTree(plazaBatch, plazaGroup, -5.5, -8.0, 1.15);
  addStylizedTree(plazaBatch, plazaGroup, 5.8, -8.5, 1.2);
  addStreetLamp(plazaBatch, plazaGroup, plazaPracticals, -4.5, 1.6, true);
  addStreetLamp(plazaBatch, plazaGroup, plazaPracticals, 4.5, 1.6, true);
  plazaBatch.flush(plazaGroup);

  addSwayingBanderitas(plazaGroup, [-5, 4.2, 3.6], [5, 4.2, 3.6], 0.5);

  const plazaSign = makeSignboardMesh({
    title: "PLAZA MAYOR",
    subtitle: "EPISODE STARTER",
    widthM: 2.6,
    heightM: 0.9,
  });
  fiestaSignPos(plazaSign, -4.1, 2.3, -1.5, 0.32);
  plazaGroup.add(plazaSign);

  const heroLandmark = new THREE.Object3D();
  heroLandmark.position.set(0, 2.8, -1.8);
  plazaGroup.add(heroLandmark);

  // 2. Enclosed Workshop Interior Set
  const workshopGroup = new THREE.Group();
  const workshopPracticals: PracticalLightSample[] = [];
  const { batch: roomBatch } = buildInteriorRoom(workshopGroup, workshopPracticals, {
    width: 7.4,
    depth: 6.4,
    height: 4.4,
    floorStyle: "wood",
    hasBackWindow: true,
    pendantLampPos: [0, 3.35, -0.3],
  });

  const woodMat = makeToonMaterial({ map: texWoodPlanks("#7a4b2a", 2, 2, 303), blotch: 0.05 });
  roomBatch.box(woodMat, 1.8, 0.11, 0.9, 0, 0.86, -0.45);
  roomBatch.box(woodMat, 0.12, 0.86, 0.12, -0.75, 0.43, -0.8);
  roomBatch.box(woodMat, 0.12, 0.86, 0.12, 0.75, 0.43, -0.8);
  roomBatch.box(woodMat, 0.12, 0.86, 0.12, -0.75, 0.43, -0.1);
  roomBatch.box(woodMat, 0.12, 0.86, 0.12, 0.75, 0.43, -0.1);
  roomBatch.flush(workshopGroup);

  const ledger = makeDocumentProp({
    title: "WORKSHOP LOG",
    lines: ["1. Build base frame", "2. Check contact", "3. Test lighting"],
    stampText: "APPROVED",
    clipboard: true,
    widthM: 0.56,
    heightM: 0.7,
  });
  ledger.position.set(-0.35, 0.95, -0.42);
  ledger.rotation.x = -Math.PI / 2 + 0.15;
  workshopGroup.add(ledger);

  const noteBoard = makeHandwritingReveal({
    text: "Key Clue",
    subtitle: "WORKSHOP NOTE:",
    widthM: 1.5,
    heightM: 0.75,
  });
  noteBoard.group.position.set(0.3, 1.95, -2.95);
  workshopGroup.add(noteBoard.group);

  const workbenchSocket = new THREE.Object3D();
  workbenchSocket.position.set(0.15, 0.96, -0.45);
  workshopGroup.add(workbenchSocket);

  return [
    {
      id: "plaza",
      group: plazaGroup,
      practicals: plazaPracticals,
      sockets: { heroLandmark },
    },
    {
      id: "workshop",
      group: workshopGroup,
      practicals: workshopPracticals,
      sockets: {
        workbenchSocket,
        penTipSocket: noteBoard.penSocket,
      },
      onTick: (tSec) => {
        const writeP = Math.max(0, Math.min(1, (tSec - 12.2) / 2.4));
        noteBoard.setProgress(writeP);
      },
    },
  ];
}

function fiestaSignPos(m: THREE.Object3D, x: number, y: number, z: number, ry: number): void {
  m.position.set(x, y, z);
  m.rotation.y = ry;
}
