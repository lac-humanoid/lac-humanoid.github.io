import { ROBOT_NAMES, DEFAULT_ROBOT } from './constants.js';

// Robot of this page: ?robot=<name> if it is one of ROBOT_NAMES, else the default robot.
export function robotFromLocation(loc = window.location) {
  const name = new URLSearchParams(loc.search).get('robot');
  return ROBOT_NAMES.includes(name) ? name : DEFAULT_ROBOT;
}

// Load /examples/robots/<name>.json and add the indices the demo needs.
//   policy_joint_names       policy (action) order = order of default_joint_pos, action_scale, kp, kd
//   isaac_joint_names        order of the joint_pos_rel / joint_vel_rel observation terms
//   waist_joint_names        command_waist term (waist yaw; 29 DoF: yaw, roll, pitch)
//   arm_joint_names          ref_upper_dof_pos term (left arm, then right arm)
//   term_order / term_dims   per-frame observation layout (frame_dim in total)
export async function loadRobot(name) {
  const r = await fetch(`/examples/robots/${name}.json`);
  if (!r.ok) throw new Error(`Failed to load robot table ${name}: ${r.status}`);
  const t = await r.json();
  const n = t.num_joints;
  for (const k of ['policy_joint_names', 'isaac_joint_names', 'default_joint_pos', 'default_joint_pos_isaac',
    'action_scale', 'kp', 'kd']) {
    if (!Array.isArray(t[k]) || t[k].length !== n) throw new Error(`robot ${name}: ${k} must have ${n} entries`);
  }
  let frame = 0;
  for (const k of t.term_order) frame += t.term_dims[k];
  if (frame !== t.frame_dim) throw new Error(`robot ${name}: observation terms sum to ${frame}, not ${t.frame_dim}`);
  const index = (names) => names.map((jn) => {
    const i = t.policy_joint_names.indexOf(jn);
    if (i < 0) throw new Error(`robot ${name}: unknown joint ${jn}`);
    return i;
  });
  t.legIndex = index(t.leg_joint_names);
  t.waistIndex = index(t.waist_joint_names);
  t.armIndex = index(t.arm_joint_names);
  // default upper-body command = the default pose of those joints
  t.defaultWaist = t.waistIndex.map((i) => t.default_joint_pos[i]);
  t.defaultArm = t.armIndex.map((i) => t.default_joint_pos[i]);
  return t;
}
