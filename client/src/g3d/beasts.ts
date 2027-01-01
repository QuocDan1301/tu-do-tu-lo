/* Mọi con vật trong làng: chọn đúng khuôn theo tên loài. */
import type * as THREE from "three";
import { CattleRig, cattleShape, isCattle } from "./cattle";
import { CritterRig, critterShape, isCritter } from "./critters";
import { FowlRig, fowlShape, type Fowl } from "./fowl";
import { still, type LiveRig } from "./rig";

/** Con đang sống, có khớp. */
export const liveBeast = (kind: string): LiveRig => (isCattle(kind) ? new CattleRig(kind) : isCritter(kind) ? new CritterRig(kind) : new FowlRig(kind as Fowl));
/** Con đứng yên để bày (chuồng, thúng ở chợ). */
export const stillBeast = (p: THREE.Object3D, kind: string) => still(p, isCattle(kind) ? cattleShape(kind) : isCritter(kind) ? critterShape(kind) : fowlShape(kind as Fowl));
export const liveOf = (o: THREE.Object3D) => o.userData.live as LiveRig | undefined;
