// A small 360° view for the home page and the listing cards: one room, up to four times of day, and a
// sun that can stand anywhere between two of them. Plain WebGL 2 instead of three.js, so that the page
// does not have to load the tour's code. The pictures: client/public/home/look-<time>.webp (-8192 for computers) and
// client/public/tours/peek/*.webp, a band of a 360° picture (BAND).
//
// large: true for pictures of 8192 dots around the room
//
//   const view = new RoomPano(canvas, { url: (i) => "/home/look-0.webp", count: 4, yaw: 1.2 });
//   await view.start(0);  view.setTime(1.4);  view.turn(dx, dy);  view.show(true);  view.destroy();
//   view.lookTo(yaw, pitch);   glides there and stops (a card that follows the mouse)
//
// setTime(1.4): between picture 1 and picture 2. The light of both is added up, as two lamps would.
// round: true: after the last picture comes the first one again, setTime(3.5) of four lies between them.

const BAND = (110 * Math.PI) / 180; // height of the pictures as an angle, the horizon in the middle
const MAX_PITCH = (13 * Math.PI) / 180;
const STRIP = 128; // rows of a large picture that go to the graphics card at a time
const DRIFT = 0.035; // radians in a second, until somebody takes over

const VERTEX = `#version 300 es
in vec2 at; out vec2 p;
void main() { p = at; gl_Position = vec4(at, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D now, next; uniform float part, yaw, pitch, aspect, reach;
in vec2 p; out vec4 color;
const float PI = 3.14159265358979;
void main() {
  vec3 d = normalize(vec3(p.x * aspect * reach, p.y * reach, -1.0));
  float c = cos(pitch), s = sin(pitch);
  d = vec3(d.x, d.y * c - d.z * s, d.y * s + d.z * c);
  vec2 uv = vec2((atan(d.x, -d.z) + yaw) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / ${BAND.toFixed(6)});
  vec3 a = texture(now, uv).rgb, b = texture(next, uv).rgb;
  color = vec4(sqrt(mix(a * a, b * b, part)), 1.0);
}`;

// wide: how many dots the picture goes around the room
export const canShowPano = (wide = 4096) => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const limit = gl?.getParameter(gl.MAX_TEXTURE_SIZE) ?? 0;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return limit >= wide;
  } catch {
    return false;
  }
};

export class RoomPano {
  constructor(
    canvas,
    { url, large = false, count, yaw = 0, pitch = 0, drift = true, round = false },
  ) {
    this.canvas = canvas;
    this.url = url;
    this.large = large;
    this.count = count;
    this.yaw = yaw;
    this.pitch = pitch;
    this.drifts = drift;
    this.last = round ? count : count - 1;
    this.time = 0;
    this.speed = { yaw: 0, pitch: 0 };
    this.textures = [];
    this.loading = [];
    this.visible = false;
    this.frame = 0;
    this.stamp = 0;
    this.tick = this.tick.bind(this);
    const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    this.build();
    this.sizes = new ResizeObserver(() => this.resize());
    this.sizes.observe(canvas);
  }

  build() {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || "The 360° view could not be built");
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "at");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(
      ["now", "next", "part", "yaw", "pitch", "aspect", "reach"].map((name) => [
        name,
        gl.getUniformLocation(program, name),
      ]),
    );
    gl.uniform1i(this.u.now, 0);
    gl.uniform1i(this.u.next, 1);
  }

  // The picture of one time of day. Loaded once; the promise is kept.
  load(i) {
    this.loading[i] ??= (async () => {
      const image = await (this.large ? this.unpack(i) : this.picture(i));
      if (this.gone) return;
      const { gl } = this;
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      await this.fill(texture, image);
      if (this.gone) return;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.textures[i] = texture;
      if (this.visible) this.changed();
      else this.draw(); // standing still, but not empty
    })();
    return this.loading[i];
  }

  async picture(i) {
    const image = new Image();
    image.src = this.url(i);
    await image.decode();
    return image;
  }

  // A large picture is unpacked once and in the background, not while the page draws
  async unpack(i) {
    const answer = await fetch(this.url(i));
    if (!answer.ok) throw new Error("The picture could not be loaded");
    return createImageBitmap(await answer.blob());
  }

  // It goes to the graphics card in strips, one with each drawn picture: at once it would stop the page
  async fill(texture, image) {
    const { gl } = this;
    const bind = () => {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    };
    if (!this.large) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      return;
    }
    const { width, height } = image;
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
    for (let y = 0; y < height; y += STRIP) {
      const part = await createImageBitmap(image, 0, y, width, Math.min(STRIP, height - y));
      if (this.gone) return;
      bind();
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, part);
      part.close();
      await new Promise((next) => requestAnimationFrame(next));
    }
    image.close();
    bind();
  }

  // Shows the picture of this time first, then fetches the others
  async start(time) {
    this.time = time;
    await this.load(Math.round(time));
    this.resize();
    this.loadOthers(Math.round(time)); // in the background
  }

  // Large ones one after the other, so that turning the room stays smooth meanwhile
  async loadOthers(first) {
    for (let i = 1; i < this.count; i++) {
      const next = this.load((first + i) % this.count).catch(() => {});
      if (this.large) await next;
    }
  }

  setTime(time) {
    this.time = Math.min(this.last, Math.max(0, time));
    this.changed();
  }

  has(i) {
    return Boolean(this.textures[i]);
  }

  // The pointer moved by so many pixels: the room follows it
  turn(dx, dy) {
    this.drifts = false;
    this.goal = null;
    const angle = (2 * Math.atan(this.reach())) / this.canvas.clientHeight;
    this.speed = { yaw: -dx * angle, pitch: dy * angle };
    this.move();
    this.changed();
  }

  lookTo(yaw, pitch) {
    this.drifts = false;
    this.goal = { yaw, pitch };
    this.changed();
  }

  move() {
    this.yaw += this.speed.yaw;
    this.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.pitch + this.speed.pitch));
  }

  // While a finger holds the room it does not glide on
  hold(held) {
    this.held = held;
    if (held) this.speed = { yaw: 0, pitch: 0 };
    this.changed();
  }

  show(visible) {
    this.visible = visible;
    this.changed();
  }

  // Tangent of half the height of the view: wide on computers, not too narrow on phones
  reach() {
    const aspect = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
    return aspect > 1.2 ? 0.66 : 0.86;
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(this.canvas.clientWidth * ratio);
    const height = Math.round(this.canvas.clientHeight * ratio);
    if (!width || !height || (this.canvas.width === width && this.canvas.height === height)) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.gl.viewport(0, 0, width, height);
    this.draw(); // at once: a resized canvas is empty
  }

  // Draws only while something moves
  changed() {
    if (this.gone || this.frame || !this.visible) return;
    this.stamp = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  tick(stamp) {
    this.frame = 0;
    const seconds = this.stamp ? Math.min(0.05, (stamp - this.stamp) / 1000) : 0;
    this.stamp = stamp;
    let moving = false;
    if (this.drifts) {
      this.yaw += DRIFT * seconds;
      moving = true;
    } else if (this.goal) {
      const [yaw, pitch] = [this.goal.yaw - this.yaw, this.goal.pitch - this.pitch];
      const part = 1 - Math.exp(-4.5 * seconds);
      this.speed = { yaw: yaw * part, pitch: pitch * part };
      this.move();
      this.speed = { yaw: 0, pitch: 0 };
      moving = Math.abs(yaw) + Math.abs(pitch) > 0.002;
    } else if (!this.held && Math.abs(this.speed.yaw) + Math.abs(this.speed.pitch) > 0.00005) {
      const calm = Math.exp(-6 * seconds);
      this.speed = { yaw: this.speed.yaw * calm, pitch: this.speed.pitch * calm };
      if (seconds) this.move();
      moving = true;
    }
    this.draw();
    if (moving && this.visible && !this.gone) this.frame = requestAnimationFrame(this.tick);
  }

  draw() {
    const { gl, u } = this;
    // Between two pictures; until the second one is here, only the first
    const whole = Math.floor(this.time);
    const first = whole % this.count;
    const second = (first + 1) % this.count;
    const known = this.textures.find(Boolean);
    const now = this.textures[first] ?? this.textures[second] ?? known;
    const next = this.textures[second] ?? now;
    if (!now) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, now);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, next);
    gl.uniform1f(u.part, this.time - whole);
    gl.uniform1f(u.yaw, this.yaw);
    gl.uniform1f(u.pitch, this.pitch);
    gl.uniform1f(u.aspect, this.canvas.width / Math.max(1, this.canvas.height));
    gl.uniform1f(u.reach, this.reach());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  destroy() {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.sizes.disconnect();
    this.textures.forEach((texture) => this.gl.deleteTexture(texture));
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
