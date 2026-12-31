// The plain ground a tour model stands on: invisible, except for the shadow that falls on it. The
// shadow fades out towards the edge, because in the morning and the evening it is very long.
import * as THREE from "three";

const RADIUS = 3.5; // times the longer side of the model
const FADE_FROM = 0.35; // share of the radius where the fading starts

// box: the model's bounding box (THREE.Box3)
export function makeShadowGround(box) {
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const radius = Math.max(size.x, size.z) * RADIUS;
  const material = new THREE.ShadowMaterial({ opacity: 0.4 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying float vFromMiddle;\nvoid main() {")
      .replace(
        "#include <fog_vertex>",
        "#include <fog_vertex>\nvFromMiddle = length(position.xy);",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying float vFromMiddle;\nvoid main() {")
      .replace(
        "#include <tonemapping_fragment>",
        `gl_FragColor.a *= 1.0 - smoothstep(${(radius * FADE_FROM).toFixed(3)}, ${radius.toFixed(3)}, vFromMiddle);
        #include <tonemapping_fragment>`,
      );
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(radius, 64, 0), material);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(center.x, box.min.y - 0.001, center.z);
  ground.receiveShadow = true;
  ground.userData.isGround = true;
  return ground;
}
