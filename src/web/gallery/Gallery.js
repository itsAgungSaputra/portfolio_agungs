import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } from "ogl";

const FIELD_OF_VIEW = 40;
const TURN = 0.5;

const vertex = /* glsl */ `
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec2 uSize;
uniform float uSpeed;
uniform float uRadius;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 spot = vec3(position.xy * uSize, 0.0);
  float across = sin(uv.x * 3.14159265);
  // The picture lies on the wheel it turns on, and billows like a sail when the wheel moves fast.
  spot.z -= spot.x * spot.x / (2.0 * uRadius) * min(1.0, abs(uSpeed) * 3.0);
  spot.z += across * abs(uSpeed) * uSize.x * 0.42;
  spot.x -= sin(uv.y * 3.14159265) * uSpeed * uSize.x * 0.2;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(spot, 1.0);
}`;

const fragment = /* glsl */ `
precision highp float;
uniform sampler2D uPicture;
uniform float uSpeed;
uniform float uFade;
uniform vec3 uGround;
varying vec2 vUv;
void main() {
  float split = uSpeed * 0.018;
  vec3 color = vec3(
    texture2D(uPicture, vUv + vec2(split, 0.0)).r,
    texture2D(uPicture, vUv).g,
    texture2D(uPicture, vUv - vec2(split, 0.0)).b
  );
  gl_FragColor = vec4(mix(color, uGround, uFade), 1.0);
}`;

/** Pictures on a slowly turning wheel. `progress` is the index of the picture that faces the viewer. */
export class Gallery {
  constructor(canvas, pictures) {
    this.canvas = canvas;
    this.renderer = new Renderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: true, dpr: Math.min(window.devicePixelRatio, 1.75) });
    const { gl } = this.renderer;
    this.camera = new Camera(gl, { fov: FIELD_OF_VIEW, near: 10, far: 12000 });
    this.scene = new Transform();
    this.progress = 0;
    this.speed = 0;
    this.pointer = { x: 0, y: 0 };
    this.lean = { x: 0, y: 0 };
    this.hiddenIndex = -1;
    const geometry = new Plane(gl, { widthSegments: 40, heightSegments: 16 });
    this.meshes = pictures.map((picture) => {
      const texture = new Texture(gl, { image: picture, anisotropy: 8 });
      const program = new Program(gl, {
        vertex,
        fragment,
        cullFace: false,
        uniforms: {
          uPicture: { value: texture },
          uSize: { value: [1, 1] },
          uRadius: { value: 1 },
          uSpeed: { value: 0 },
          uFade: { value: 0 },
          uGround: { value: [1, 1, 1] },
        },
      });
      const mesh = new Mesh(gl, { geometry, program });
      mesh.ratio = picture.naturalWidth / picture.naturalHeight;
      mesh.setParent(this.scene);
      return mesh;
    });
    this.resize();
  }

  setGround(color) {
    this.meshes.forEach(({ program }) => { program.uniforms.uGround.value = color; });
  }

  /** The frame in the page says where the facing picture goes; one unit in the scene is one pixel. */
  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas.parentElement;
    const frame = this.canvas.parentElement.querySelector("[data-frame]");
    this.renderer.setSize(width, height);
    this.camera.perspective({ aspect: width / height });
    this.camera.position.z = height / 2 / Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
    this.size = [frame.offsetWidth, frame.offsetHeight];
    this.center = [frame.offsetLeft + this.size[0] / 2 - width / 2, height / 2 - frame.offsetTop - this.size[1] / 2];
    this.radius = Math.max(this.size[0] * 2.3, 700);
    this.meshes.forEach(({ ratio, program: { uniforms } }) => {
      uniforms.uSize.value = [this.size[0], this.size[0] / ratio];
      uniforms.uRadius.value = this.radius;
    });
  }

  setProgress(progress) {
    this.speed += progress - this.progress;
    this.progress = progress;
  }

  render(seconds) {
    this.speed *= 0.88;
    const speed = Math.max(-0.42, Math.min(0.42, this.speed));
    this.lean.x += (this.pointer.x - this.lean.x) * 0.07;
    this.lean.y += (this.pointer.y - this.lean.y) * 0.07;
    this.meshes.forEach((mesh, index) => {
      const offset = index - this.progress;
      const angle = offset * TURN;
      const facing = Math.max(0, 1 - Math.abs(offset));
      mesh.visible = Math.abs(offset) < 2.4 && index !== this.hiddenIndex;
      mesh.position.set(
        this.center[0] + Math.sin(angle) * this.radius,
        this.center[1] + Math.sin(seconds * 0.8 + index * 1.7) * 5,
        (Math.cos(angle) - 1) * this.radius,
      );
      mesh.rotation.y = angle + this.lean.x * 0.13 * facing;
      mesh.rotation.x = this.lean.y * 0.1 * facing;
      mesh.program.uniforms.uSpeed.value = speed;
      mesh.program.uniforms.uFade.value = Math.min(0.72, Math.abs(offset) * 0.42);
    });
    this.renderer.render({ scene: this.scene, camera: this.camera });
  }

  destroy() {
    this.renderer.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
