import { Bone, Matrix4, SkinnedMesh, Vector3 } from "three";

/** Joints of one leg from the body outward, in the model's rest pose. */
interface LegPlan {
  joints: string[];
  side: 1 | -1;
  front: boolean;
}

const LEGS: LegPlan[] = [
  { joints: ["drgon_0155", "drgon_0156", "drgon_0157"], side: 1, front: true },
  { joints: ["drgon_0176", "drgon_0177", "drgon_0178"], side: -1, front: true },
  { joints: ["drgon_0235", "drgon_0236", "drgon_0237", "drgon_0238"], side: 1, front: false },
  { joints: ["drgon_0254", "drgon_0255", "drgon_0256", "drgon_0257"], side: -1, front: false },
];

/** The painting shows a single pale foot. The rest are folded out of sight by sculpt(). */
export const SHOWN_LEG = 0;
export const LEG_ROOTS = LEGS.map((l) => l.joints[0]);
/** It hangs from the middle of the body rather than the shoulder, in rest-pose units along the spine. */
const HANGS_FROM = 738;
const LEG_SCALE = 0.5;

interface Part {
  bone: Bone;
  bind: Matrix4;
  /** Which joint of the leg moves it. */
  joint: number;
  /** Set for the first bone of each toe, which also curls around its own knuckle. */
  knuckle: Vector3 | null;
  toeOf: number;
}

interface Leg extends LegPlan {
  pivots: Vector3[];
  parts: Part[];
  tuck: number;
  tuckVel: number;
}

const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);

/**
 * The stock clip swings the hips through 150 degrees, which reads as flailing. The legs are posed here instead:
 * half-folded and gripping at the air while the dragon hangs, swept back against the body when it flies.
 */
export class Limbs {
  readonly names = new Set<string>();
  private readonly legs: Leg[] = [];
  private readonly turns = Array.from({ length: 4 }, () => new Matrix4());

  constructor(body: SkinnedMesh) {
    const { bones, boneInverses } = body.skeleton;
    const bindOf = (b: Bone) => {
      const i = bones.indexOf(b);
      return i < 0 ? null : boneInverses[i].clone().invert();
    };
    for (const plan of [LEGS[SHOWN_LEG]]) {
      const chain = plan.joints.map((n) => bones.find((b) => b.name === n));
      if (chain.some((b) => !b)) continue;
      const pivots = chain.map((b) => new Vector3().setFromMatrixPosition(bindOf(b!)!));
      const parts: Part[] = [];
      const last = chain.length - 1;
      const visit = (bone: Bone, joint: number, toeOf: number) => {
        const at = chain.indexOf(bone);
        const j = at >= 0 ? at : joint;
        this.names.add(bone.name);
        const bind = bindOf(bone);
        let toe = toeOf;
        if (bind) {
          const isToe = at < 0 && j === last && toeOf < 0;
          if (isToe) toe = parts.length;
          bone.matrixAutoUpdate = false;
          parts.push({
            bone,
            bind,
            joint: j,
            knuckle: isToe ? new Vector3().setFromMatrixPosition(bind) : null,
            toeOf: toe,
          });
        }
        bone.children.forEach((c) => (c as Bone).isBone && visit(c as Bone, j, toe));
      };
      visit(chain[0]!, 0, -1);
      this.legs.push({ ...plan, pivots, parts, tuck: 0, tuckVel: 0 });
    }
  }

  /** bodyFrame maps rest-pose space around a station onto the world, as the spine does. */
  pose(dt: number, time: number, rush: number, bodyFrame: (z: number, out: Matrix4) => void) {
    this.legs.forEach((leg, n) => {
      // The legs answer a change of speed a beat late, each by its own amount.
      const w = 3.2 - n * 0.35;
      leg.tuckVel += ((rush - leg.tuck) * w * w - leg.tuckVel * 1.7 * w) * dt;
      leg.tuck = Math.min(1.1, Math.max(-0.1, leg.tuck + leg.tuckVel * dt));
      const t = leg.tuck;
      const slow = Math.sin(time * 0.8 + n * 1.9);
      const grip = Math.sin(time * 0.55 + n * 2.7);
      const mix = (hang: number, fly: number) => hang + (fly - hang) * t;

      // Positive angles sweep a joint back toward the tail.
      const bend = leg.front
        ? [mix(0.35, 1.05) + slow * 0.05, mix(-0.35, 0.3) + slow * 0.05, mix(0.1, 0.45)]
        : [mix(0.15, 1.0) + slow * 0.07, mix(-0.1, 0.35), mix(0.3, 0.25) + slow * 0.05, mix(0.2, 0.7)];
      const splay = leg.side * (mix(leg.front ? 0.3 : 0.5, 0.2) + grip * 0.03);

      bodyFrame(HANGS_FROM, _frame);
      _frame.multiply(_a.makeTranslation(0, 0, HANGS_FROM - leg.pivots[0].z));
      leg.pivots.forEach((pivot, j) => {
        const turn = this.turns[j];
        if (j === 0) turn.copy(_frame);
        else turn.copy(this.turns[j - 1]);
        turn.multiply(_a.makeTranslation(pivot.x, pivot.y, pivot.z));
        if (j === 0) turn.multiply(_a.makeRotationAxis(Z, splay)).multiply(_a.makeScale(LEG_SCALE, LEG_SCALE, LEG_SCALE));
        turn.multiply(_a.makeRotationAxis(X, bend[j]));
        turn.multiply(_a.makeTranslation(-pivot.x, -pivot.y, -pivot.z));
      });

      const curl = mix(0.28, 0.75) + grip * 0.12;
      leg.parts.forEach((part) => {
        _world.copy(this.turns[part.joint]);
        const toe = part.toeOf >= 0 ? leg.parts[part.toeOf].knuckle : null;
        if (toe) {
          _world
            .multiply(_a.makeTranslation(toe.x, toe.y, toe.z))
            .multiply(_a.makeRotationAxis(X, curl))
            .multiply(_a.makeTranslation(-toe.x, -toe.y, -toe.z));
        }
        _world.multiply(part.bind);
        const { bone } = part;
        bone.parent!.updateWorldMatrix(false, false);
        bone.matrix.copy(bone.parent!.matrixWorld).invert().multiply(_world);
        bone.matrixWorld.copy(_world);
      });
    });
  }
}

const _frame = new Matrix4();
const _world = new Matrix4();
const _a = new Matrix4();
