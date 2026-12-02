// Deploy-side obs history for the LAC policy.
//
// Maintains ONE 64-deep ring buffer of RAW per-frame term vectors (oldest-first, newest at the
// back), reproducing IsaacLab's CircularBuffer semantics (first push fills all 64 slots;
// subsequent pushes drop the oldest and append at the back). The deploy builder's stride=1
// default makes it a plain ring.
//
// The exported ONNX takes this raw (1,64,frame) buffer and does log-stiffness + term-major
// flatten (-> policy 10 frames + policy_hist 64 frames) + both normalizers + adapt +
// student_actor INSIDE the graph. So this assembler only has to lay out the raw frame in
// TERM_ORDER and roll the buffer — no log / flatten / normalization here.
//
// Frame sizes come from the robot table: 95 (G1 23 DoF) or 119 (G1 29 DoF).

export const TERM_ORDER = [
  'base_ang_vel', 'projected_gravity', 'command_lin_vel', 'command_ang_vel',
  'command_waist', 'command_base_height', 'ref_upper_dof_pos', 'joint_pos_rel',
  'joint_vel_rel', 'last_action', 'stiffness',
];

export class LacObsAssembler {
  // termOrder / termDims: from the robot table (term_order must equal TERM_ORDER).
  constructor(termOrder, termDims, histLen = 64) {
    if (termOrder.length !== TERM_ORDER.length || termOrder.some((n, i) => n !== TERM_ORDER[i])) {
      throw new Error(`observation term order ${termOrder} != ${TERM_ORDER}`);
    }
    this.termDim = { ...termDims };
    this.histLen = histLen;
    this.col = {};                  // column offset of each term inside a frame
    let off = 0;
    for (const n of TERM_ORDER) { this.col[n] = off; off += this.termDim[n]; }
    this.frameDim = off;
    this.buf = null;                // Float32Array(histLen*frameDim) or null until first push
  }

  reset() { this.buf = null; }

  // terms: object with one entry per TERM_ORDER name, each an array/Float32Array of termDim[name].
  //   joint_pos_rel : ISAAC order, ALREADY minus the default pose
  //   joint_vel_rel : ISAAC order
  //   last_action   : policy order (raw previous policy output)
  //   stiffness     : 5, RAW (graph applies log)
  // Returns the (1,64,frame) buffer as a flat Float32Array(64*frame), oldest-first (newest last).
  pushAndBuild(terms) {
    const F = this.frameDim;
    const frame = new Float32Array(F);
    for (const n of TERM_ORDER) {
      const v = terms[n];
      if (v == null || v.length !== this.termDim[n]) {
        throw new Error(`obs term ${n}: expected length ${this.termDim[n]}, got ${v == null ? 'null' : v.length}`);
      }
      frame.set(v, this.col[n]);
    }

    if (this.buf === null) {
      // first push: replicate current frame across all histLen slots
      this.buf = new Float32Array(this.histLen * F);
      for (let t = 0; t < this.histLen; t++) this.buf.set(frame, t * F);
    } else {
      // roll: drop oldest (slot 0), shift left one frame, write newest into the last slot
      this.buf.copyWithin(0, F);
      this.buf.set(frame, (this.histLen - 1) * F);
    }
    return this.buf;
  }
}
