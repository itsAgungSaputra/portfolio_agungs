// Units are metres, measured from photos of the real room. It spans x -1.55..1.55 and z -1.75..1.75:
// the window wall is at -x, the desk wall at -z, the guitar and the head of the bed at +z, the door at +x.
// tools/room/bake.py reads every `position` here to work out what can be seen, so bake again after moving one.

export const LYING_POSE = { position: [0.72, 0.62, 1.42], lookAt: [0.3, 2.5, -0.6] };

export const stops = {
  bed: { position: [0.72, 1.02, 1.2], lookAt: [-0.32, 0.8, -1.75], yawLimit: 125 },
  desk: { position: [-0.78, 1.24, -0.52], lookAt: [-0.9, 0.9, -1.6], yawLimit: 135, marker: [-0.5, -0.5] },
  shelf: { position: [-0.05, 1.34, 0.62], lookAt: [-1.45, 0.98, 1.12], yawLimit: 135, marker: [-0.42, 0.95] },
  frames: { position: [0.1, 1.45, -0.72], lookAt: [-1.55, 1.42, -0.8], yawLimit: 135, marker: [0.35, -0.75] },
  music: { position: [-0.45, 1.42, 0.0], lookAt: [-0.55, 1.42, 1.75], yawLimit: 135, marker: [-0.4, 0.3] },
};

// `label` is where the floating name sits; from the bed, small things only get a dot.
// `close` is the camera pose while its panel is open.
export const roomObjects = {
  portfolio: {
    stop: "desk",
    label: [-1.08, 1.05, -1.64],
    close: { position: [-1.08, 1.0, -1.15], lookAt: [-1.08, 0.868, -1.587] },
  },
  cv: {
    stop: "desk",
    label: [-0.4, 1.1, -1.5],
    isSmall: true,
    close: { position: [-0.4, 1.46, -1.2], lookAt: [-0.4, 0.98, -1.5] },
  },
  experience: {
    stop: "shelf",
    label: [-1.0, 1.52, 0.93],
    close: { position: [-0.45, 1.27, 0.93], lookAt: [-1.05, 1.22, 0.93] },
  },
  skills: {
    stop: "shelf",
    label: [-1.12, 1.3, 1.47],
    close: { position: [-0.52, 1.12, 1.4], lookAt: [-1.12, 0.92, 1.46] },
  },
  education: {
    stop: "frames",
    label: [-1.5, 1.97, -0.88],
    close: { position: [-0.32, 1.56, -0.88], lookAt: [-1.55, 1.56, -0.88] },
  },
  contact: {
    stop: "bed",
    label: [0.4, 0.5, 0.02],
    close: { position: [0.52, 0.9, 0.42], lookAt: [0.41, 0.42, 0.0] },
  },
  guitar: {
    stop: "music",
    label: [-0.62, 2.2, 1.64],
    close: { position: [-0.62, 1.6, 0.62], lookAt: [-0.62, 1.58, 1.75] },
  },
  music: {
    stop: "desk",
    label: [-1.45, 0.98, -1.52],
    isSmall: true,
    close: { position: [-1.22, 0.98, -1.12], lookAt: [-1.42, 0.86, -1.6] },
  },
};

export const objectIds = Object.keys(roomObjects);
