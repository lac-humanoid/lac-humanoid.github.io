// LAC demo constants shared by both robots.
// Per-robot tables (joint orders, default pose, action scale, PD gains, observation sizes, scene
// files, policy) live in /examples/robots/<robot>.json, generated from lac-code's robot
// specifications (see robot.js).

// Robots of the demo; the first one opens by default (/demo), the other with /demo?robot=<name>.
export const ROBOT_NAMES = ['g1_29dof', 'g1_23dof'];
export const DEFAULT_ROBOT = 'g1_29dof';
// labels of the robot switch on the demo page, in display order
export const ROBOT_LABELS = { g1_23dof: 'G1 23 DoF', g1_29dof: 'G1 29 DoF' };

// ---- command defaults (the DEMO-mode stance) ----
export const DEFAULT_BASE_HEIGHT = 0.78;     // DEMO stance height (teleop node used 0.74); clamp [0.56, 0.78]
export const HEIGHT_MIN = 0.56;
export const HEIGHT_MAX = 0.78;
export const VEL_MAX = 0.5;                   // training range [-0.5, 0.5] for vx/vy/yaw
// stiffness command = [K_lin_la, K_lin_ra, K_lin_to, K_ang_la, K_ang_ra] (RAW, 5-D).
// Web boot values sit near the LOG midpoint of each range so the sliders start centered,
// rounded to whole numbers (the real-robot deploy node boots
// [250,250,250,55,55] instead): linear ~sqrt(10*500)≈70.7 → 70, angular ~31.6 → 30.
export const DEFAULT_STIFFNESS_5 = [70.0, 70.0, 70.0, 30.0, 30.0];
export const STIFFNESS_LIN_RANGE = [10.0, 500.0];
export const STIFFNESS_ANG_RANGE = [10.0, 100.0];
