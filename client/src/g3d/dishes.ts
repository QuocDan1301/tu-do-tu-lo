/* Món ăn bày ra bàn: tô, đĩa, ly, đồ cầm tay. Phần ăn được nằm trong nhóm "an" để vơi dần khi ăn. */
import * as THREE from "three";
import { ball, box, cone, cyl, lathe, mat, mergeStatic, ring, rod } from "./core";
import { bush, limb } from "./shapes";
import { DISH, type DishId } from "../../../shared/food";

type G = THREE.Group;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rnd = (i: number) => {
  const v = Math.sin(i * 45.1 + 7.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Món có dáng riêng: dựng xong thì trả về true. */
function special(id: DishId, food: G, ware: G): boolean {
  const { mix } = DISH[id];
  const plate = () => lathe(ware, [[0, 0], [0.08, 0], [0.15, 0.018], [0.155, 0.024], [0.08, 0.012], [0, 0.01]], "#f4efe2", 0, 0, 0, 28);
  const bowl = () => lathe(ware, [[0, 0], [0.055, 0], [0.12, 0.05], [0.14, 0.095], [0.13, 0.095], [0.1, 0.045], [0, 0.03]], "#fbf8ee", 0, 0, 0, 26);
  const heap = (n: number, r: number, put: (x: number, y: number, z: number, i: number) => void) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = r * Math.sqrt((i + 0.5) / n);
      put(Math.cos(a) * d, 0.028 + (1 - d / r) * 0.055, Math.sin(a) * d, i);
    }
  };
  const herb = (x: number, z: number) => bush(food, 0.03, 0.02, 0.028, mix[2], x, 0.045, z, 2);
  switch (id) {
    case "oc_luoc": case "oc_len": case "oc_huong":
      plate();
      heap(20, 0.11, (x, y, z, i) => {
        ball(food, 0.024, 0.02, 0.022, i % 3 ? mix[0] : mix[1], x, y, z, 1);
        const c = cone(food, 0.015, 0.036, i % 3 ? mix[0] : mix[1], x, y, z, 7);
        c.rotation.set(0, 0, i * 1.7);
        c.position.set(x + Math.cos(i * 1.7 + 1.57) * 0.02, y + 0.004, z + 0.004);
      });
      if (id === "oc_len") cyl(food, 0.115, 0.1, 0.012, "#f4ecd6", 0, 0.018, 0, 24);
      herb(0.09, 0.07);
      ball(food, 0.02, 0.01, 0.012, mix[3], -0.09, 0.05, 0.06, 0);
      return true;
    case "ngheu_hap":
      bowl();
      cyl(food, 0.12, 0.1, 0.03, "#e8dcb8", 0, 0.035, 0, 24);
      heap(13, 0.09, (x, y, z, i) => {
        for (const s of [-1, 1]) ball(food, 0.03, 0.008, 0.024, i % 2 ? mix[0] : mix[2], x, y + 0.045 + s * 0.007, z, 1).rotation.set(s * 0.45, i, 0);
        ball(food, 0.014, 0.007, 0.012, "#f0b878", x, y + 0.046, z, 0);
      });
      for (let i = 0; i < 3; i++) rod(food, V(-0.07 + i * 0.05, 0.1, -0.06), V(-0.03 + i * 0.05, 0.11, 0.05), 0.007, "#b8cf7a", 6);
      return true;
    case "ga_nuong":
      plate();
      for (const [x, z, r] of [[-0.06, -0.03, 0.5], [0.05, -0.05, -0.6], [0.0, 0.05, 2.6]]) {
        const g = new THREE.Group();
        limb(g, [V(0, 0, -0.05), V(0, 0.012, 0), V(0, 0, 0.055)], [0.026, 0.038, 0.014], mix[0]);
        rod(g, V(0, 0, 0.05), V(0, 0.004, 0.092), 0.008, "#f4ead2", 7);
        ball(g, 0.012, 0.012, 0.012, "#f4ead2", 0, 0.004, 0.094);
        g.position.set(x, 0.045, z);
        g.rotation.y = r;
        food.add(g);
      }
      for (let i = 0; i < 3; i++) cyl(food, 0.026, 0.026, 0.006, i % 2 ? "#8fbf6a" : mix[3], 0.09, 0.024 + i * 0.006, 0.05 - i * 0.03, 14);
      herb(-0.1, 0.06);
      return true;
    case "ba_chi_nuong": case "muc_nuong": case "muc_kho":
      plate();
      for (let i = 0; i < 8; i++) {
        const x = -0.075 + (i % 4) * 0.045, z = i < 4 ? -0.04 : 0.03;
        if (id === "ba_chi_nuong") for (const [k, c] of [mix[0], "#f0d2b0", mix[0]].entries()) box(food, 0.034, 0.012, 0.016, c, x, 0.028 + (i % 2) * 0.008, z + (k - 1) * 0.016, 0.12, 0.2);
        else if (id === "muc_nuong") ring(food, 0.02, 0.009, i % 2 ? mix[0] : mix[1], x, 0.04 + (i % 2) * 0.006, z).rotation.x = Math.PI / 2;
        else box(food, 0.075, 0.007, 0.014, i % 2 ? mix[0] : mix[1], x + 0.02, 0.028 + (i % 3) * 0.008, z, 0, i * 0.7);
      }
      lathe(ware, [[0, 0], [0.026, 0], [0.034, 0.018], [0.03, 0.018]], "#fbf8ee", 0.1, 0.016, 0.055, 14);
      cyl(food, 0.028, 0.028, 0.004, "#d8433a", 0.1, 0.029, 0.055, 14);
      if (id !== "muc_kho") herb(-0.09, 0.08);
      return true;
    case "nem_ran": case "dau_hanh":
      plate();
      for (let i = 0; i < 9; i++) {
        const l = i < 6 ? 0 : 1, x = l ? -0.045 + (i - 6) * 0.045 : -0.065 + (i % 3) * 0.055, z = l ? -0.005 : i < 3 ? -0.05 : 0.03;
        if (id === "nem_ran") limb(food, [V(x, 0.034 + l * 0.026, z - 0.032), V(x, 0.037 + l * 0.026, z), V(x, 0.034 + l * 0.026, z + 0.032)], [0.013, 0.016, 0.013], i % 2 ? mix[0] : mix[1]);
        else box(food, 0.042, 0.03, 0.042, i % 2 ? mix[0] : mix[1], x, 0.018 + l * 0.03, z, 0, i * 0.3);
      }
      if (id === "dau_hanh") for (let i = 0; i < 16; i++) ball(food, 0.006, 0.005, 0.009, mix[2], (rnd(i) - 0.5) * 0.17, 0.056 + rnd(i + 5) * 0.02, (rnd(i + 9) - 0.5) * 0.13, 0);
      else lathe(ware, [[0, 0], [0.026, 0], [0.034, 0.018], [0.03, 0.018]], "#fbf8ee", 0.1, 0.016, 0.04, 14), cyl(food, 0.028, 0.028, 0.004, "#d8433a", 0.1, 0.029, 0.04, 14);
      return true;
    case "lac_luoc":
      plate();
      heap(26, 0.105, (x, y, z, i) => limb(food, [V(x - Math.cos(i) * 0.016, y - 0.004, z - Math.sin(i) * 0.016), V(x, y - 0.006, z), V(x + Math.cos(i) * 0.016, y - 0.004, z + Math.sin(i) * 0.016)], [0.012, 0.009, 0.012], mix[i % 4], { seg: 6 }));
      return true;
    case "hoa_qua_dam":
      bowl();
      cyl(food, 0.122, 0.1, 0.045, mix[0], 0, 0.035, 0, 24);
      heap(15, 0.095, (x, y, z, i) => (i % 3 ? box(food, 0.03, 0.026, 0.03, mix[1 + (i % 3)], x, y + 0.04, z, 0.3 * i, i) : ball(food, 0.02, 0.02, 0.02, mix[3], x, y + 0.055, z, 1)));
      return true;
    case "lau_ga": case "lau_rieu": case "lau_nam":
      box(ware, 0.27, 0.045, 0.22, "#3f4a52", 0, 0, 0);
      cyl(ware, 0.075, 0.09, 0.012, "#4a9ae0", 0, 0.045, 0, 16);
      lathe(ware, [[0, 0], [0.1, 0], [0.125, 0.015], [0.135, 0.075], [0.146, 0.08], [0.128, 0.076], [0.12, 0.02], [0, 0.012]], "#c9d0d4", 0, 0.057, 0, 28);
      for (const s of [-1, 1]) ring(ware, 0.022, 0.006, "#8d959b", s * 0.15, 0.115, 0);
      cyl(food, 0.126, 0.118, 0.05, mix[0], 0, 0.07, 0, 26);
      heap(15, 0.1, (x, _y, z, i) => ball(food, 0.024, 0.012, 0.019, mix[1 + (i % 3)], x, 0.124, z, 1));
      if (id === "lau_nam") for (let i = 0; i < 6; i++) cyl(food, 0.006, 0.007, 0.03, "#f4ead2", Math.cos(i * 1.1) * 0.07, 0.118, Math.sin(i * 1.1) * 0.07, 6), ball(food, 0.018, 0.012, 0.018, i % 2 ? mix[2] : mix[1], Math.cos(i * 1.1) * 0.07, 0.15, Math.sin(i * 1.1) * 0.07, 1);
      bush(food, 0.035, 0.018, 0.03, "#6fae48", 0.05, 0.13, -0.05, 3);
      return true;
    case "bia_hoi": {
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.15, 12, 1, true), mat("#e4f0ee", { opacity: 0.24, side: THREE.DoubleSide }));
      glass.position.y = 0.075;
      ware.add(glass);
      cyl(ware, 0.05, 0.05, 0.012, "#d6e4e2", 0, 0, 0, 18);
      cyl(food, 0.051, 0.047, 0.108, mix[0], 0, 0.012, 0, 18);
      cyl(food, 0.053, 0.052, 0.022, mix[1], 0, 0.12, 0, 18);
      for (let i = 0; i < 7; i++) ball(food, 0.02, 0.013, 0.02, mix[1], Math.cos(i * 0.9) * 0.03, 0.144, Math.sin(i * 0.9) * 0.03);
      return true;
    }
    case "bia_chai": case "ruou_gao": {
      // chai thuỷ tinh nhìn thấy mực rượu bia bên trong
      const beer = id === "bia_chai", body = beer ? [[0, 0], [0.033, 0], [0.036, 0.008], [0.036, 0.125], [0.03, 0.158], [0.0155, 0.19], [0.0135, 0.238], [0.0135, 0.246]] : [[0, 0], [0.036, 0], [0.039, 0.008], [0.039, 0.15], [0.031, 0.176], [0.0145, 0.2], [0.013, 0.24], [0.013, 0.246]];
      const shell = (k: number, top: number) => body.filter(([, y]) => y <= top).map(([r, y]) => new THREE.Vector2(Math.max(0, r - k), y + (y ? 0 : k)));
      const glass = new THREE.Mesh(new THREE.LatheGeometry(shell(0, 1), 20), mat(beer ? "#7a3d12" : "#d3ecea", { opacity: beer ? 0.62 : 0.3, side: THREE.DoubleSide }));
      const fill = new THREE.Mesh(new THREE.LatheGeometry([...shell(0.004, beer ? 0.16 : 0.18), new THREE.Vector2(0, beer ? 0.158 : 0.176)], 18), mat(mix[0]));
      glass.renderOrder = 1;
      ware.add(glass);
      food.add(fill);
      cyl(ware, 0.0155, 0.0155, 0.008, beer ? "#d9b24a" : "#cfe4e0", 0, 0.236, 0, 16);
      if (beer) {
        cyl(ware, 0.0368, 0.0368, 0.056, "#f3e3b4", 0, 0.045, 0, 20);
        cyl(ware, 0.0372, 0.0372, 0.016, "#c23a2c", 0, 0.065, 0, 20);
      } else cyl(ware, 0.0397, 0.0397, 0.046, "#f6efdc", 0, 0.055, 0, 20), cyl(ware, 0.0401, 0.0401, 0.01, "#7a9a4a", 0, 0.073, 0, 20);
      return true;
    }
    case "ruou_nep":
      // nậm sành thắt eo
      lathe(ware, [[0, 0], [0.032, 0], [0.046, 0.03], [0.048, 0.055], [0.036, 0.09], [0.0165, 0.112], [0.022, 0.13], [0.02, 0.145], [0.0125, 0.158], [0.0155, 0.17], [0.011, 0.17]], "#5f8fb0", 0, 0, 0, 24);
      ring(ware, 0.0475, 0.0026, "#e9f1f4", 0, 0.06, 0);
      ring(ware, 0.0185, 0.0032, "#c8433a", 0, 0.114, 0);
      cyl(food, 0.0115, 0.0115, 0.004, mix[0], 0, 0.164, 0, 12);
      return true;
    case "tra_gung":
      lathe(ware, [[0, 0], [0.04, 0], [0.05, 0.03], [0.052, 0.12], [0.048, 0.12]], "#8a4a34", 0, 0, 0, 20);
      cyl(food, 0.047, 0.045, 0.02, mix[0], 0, 0.092, 0, 18);
      for (let i = 0; i < 3; i++) cyl(food, 0.013, 0.013, 0.004, "#f0d27a", Math.cos(i * 2.1) * 0.022, 0.113, Math.sin(i * 2.1) * 0.022, 10);
      return true;
    case "banh_trang":
      cyl(food, 0.1, 0.1, 0.008, mix[0], 0, 0, 0.02, 26);
      cyl(food, 0.085, 0.085, 0.005, mix[1], 0, 0.008, 0.02, 24);
      for (let i = 0; i < 16; i++) ball(food, 0.011, 0.006, 0.011, i % 3 ? mix[2] : "#d8433a", Math.cos(i * 2.4) * 0.07 * rnd(i + 1), 0.016, 0.02 + Math.sin(i * 2.4) * 0.07, 0);
      box(ware, 0.11, 0.006, 0.09, "#f4efe2", 0, -0.008, -0.05);
      return true;
    case "trung_cut": case "xien_nuong":
      rod(ware, V(0, 0, -0.17), V(0, 0, 0.13), 0.005, "#d8b968", 6);
      for (let i = 0; i < 5; i++) {
        if (id === "trung_cut") ball(food, 0.022, 0.022, 0.026, i % 2 ? mix[0] : mix[1], 0, 0, -0.07 + i * 0.045);
        else box(food, 0.04, 0.03, 0.034, i % 2 ? mix[0] : mix[1], 0, -0.015, -0.07 + i * 0.045, 0, 0, i * 0.5);
      }
      for (let i = 0; i < 8; i++) ball(food, 0.006, 0.005, 0.006, "#6fae48", (rnd(i) - 0.5) * 0.03, 0.02, -0.08 + i * 0.026, 0);
      return true;
    default:
      return false;
  }
}
function build(id: DishId, food: G, ware: G) {
  if (special(id, food, ware)) return;
  const { dish, mix } = DISH[id];
  if (dish === "to") {
    lathe(ware, [[0, 0], [0.055, 0], [0.12, 0.05], [0.14, 0.095], [0.13, 0.095], [0.1, 0.045], [0, 0.03]], "#fbf8ee", 0, 0, 0, 26);
    cyl(food, 0.122, 0.1, 0.045, mix[0], 0, 0.035, 0, 24);
    for (let i = 0; i < 9; i++) limb(food, [V(-0.08 + i * 0.018, 0.08, -0.05 + rnd(i) * 0.02), V(-0.07 + i * 0.018, 0.095, 0), V(-0.08 + i * 0.018, 0.08, 0.06 - rnd(i + 3) * 0.02)], [0.007, 0.008, 0.007], mix[1], { seg: 5 });
    for (let i = 0; i < 4; i++) ball(food, 0.034, 0.01, 0.024, mix[2], -0.045 + i * 0.03, 0.1, -0.03 + (i % 2) * 0.03);
    for (let i = 0; i < 8; i++) ball(food, 0.011, 0.007, 0.011, mix[3], Math.cos(i * 2.1) * 0.06 * rnd(i + 1) + 0.03, 0.104, Math.sin(i * 2.1) * 0.06 + 0.01, 0);
  } else if (dish === "dia") {
    lathe(ware, [[0, 0], [0.08, 0], [0.15, 0.018], [0.155, 0.024], [0.08, 0.012], [0, 0.01]], "#f4efe2", 0, 0, 0, 28);
    ball(food, 0.075, 0.045, 0.07, mix[0], -0.045, 0.03, -0.02);
    for (let i = 0; i < 26; i++) ball(food, 0.011, 0.008, 0.011, mix[0], -0.045 + (rnd(i) - 0.5) * 0.14, 0.045 + rnd(i + 9) * 0.03, -0.02 + (rnd(i + 5) - 0.5) * 0.12, 0);
    for (let i = 0; i < 5; i++) ball(food, 0.032, 0.02, 0.025, mix[1], 0.05 + (i % 2) * 0.04, 0.032 + (i > 2 ? 0.022 : 0), -0.055 + (i % 3) * 0.045);
    bush(food, 0.036, 0.022, 0.034, mix[2], 0.0, 0.04, 0.085, 2);
    for (let i = 0; i < 3; i++) ball(food, 0.016, 0.01, 0.016, mix[3], -0.05 + i * 0.03, 0.085 - i * 0.012, 0.02 + i * 0.012, 0);
  } else if (dish === "ly") {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.15, 20, 1, true), mat("#dcecf0", { opacity: 0.2, side: THREE.DoubleSide }));
    glass.position.y = 0.075;
    ware.add(glass);
    cyl(ware, 0.042, 0.042, 0.008, "#cfe0e6", 0, 0, 0, 18);
    cyl(food, 0.047, 0.04, 0.115, mix[0], 0, 0.009, 0, 18);
    cyl(food, 0.047, 0.047, 0.008, mix[1], 0, 0.122, 0, 18);
    if (!/voi|phin/.test(id)) for (let i = 0; i < 3; i++) box(food, 0.024, 0.022, 0.024, "#f2f8fa", (i - 1) * 0.022, 0.118, (i % 2) * 0.018 - 0.008, 0.3 * i, i, 0.2);
    rod(ware, V(0.012, 0.03, 0), V(0.045, 0.21, 0.01), 0.005, "#e0483a", 6);
  } else if (id === "ngo_nuong") {
    limb(food, [V(0, 0, -0.07), V(0, 0, 0.02), V(0, 0, 0.12)], [0.026, 0.032, 0.012], mix[0]);
    for (let i = 0; i < 54; i++) ball(food, 0.0085, 0.0085, 0.009, i % 5 ? mix[0] : mix[1], Math.cos(i * 0.9) * 0.03, Math.sin(i * 0.9) * 0.03, -0.06 + Math.floor(i / 7) * 0.02, 0);
    rod(ware, V(0, 0, -0.17), V(0, 0, -0.07), 0.009, "#d8b968");
  } else if (id === "kem") {
    limb(food, [V(0, 0, 0), V(0, 0, 0.06), V(0, 0, 0.11)], [0.034, 0.036, 0.028], mix[0]);
    box(ware, 0.018, 0.008, 0.12, mix[2], 0, -0.004, -0.06);
  } else if (id === "banh_mi") {
    limb(food, [V(0, 0, -0.12), V(0, 0.008, 0), V(0, 0, 0.12)], [0.024, 0.045, 0.024], mix[0]);
    box(food, 0.075, 0.014, 0.17, mix[1], 0.012, 0.012, 0);
    for (let i = 0; i < 6; i++) ball(food, 0.02, 0.012, 0.016, mix[2], 0.035, 0.028, -0.06 + i * 0.025, 0);
    box(ware, 0.1, 0.06, 0.1, "#f4efe2", 0, -0.045, -0.08);
  } else {
    ball(food, 0.05, 0.035, 0.075, mix[0], 0, 0.012, 0);
    ball(food, 0.04, 0.028, 0.062, mix[1], 0, 0.028, 0.01);
    for (let i = 0; i < 8; i++) ball(food, 0.009, 0.008, 0.01, mix[2], (rnd(i) - 0.5) * 0.06, 0.05, (rnd(i + 4) - 0.5) * 0.09, 0);
    box(ware, 0.13, 0.008, 0.17, id === "xoi" ? "#5f8f3e" : "#f4efe2", 0, -0.022, 0, 0, 0.2);
  }
}
const stock = new Map<DishId, [G, G]>();
export function dishModel(id: DishId): G {
  let s = stock.get(id);
  if (!s) {
    const food = new THREE.Group(), ware = new THREE.Group();
    build(id, food, ware);
    s = [mergeStatic(food, false, undefined, true), mergeStatic(ware)];
    for (const g of s) g.traverse((o) => delete o.userData.own); // dùng chung, không bỏ khi rời khu
    s[0].name = "an";
    stock.set(id, s);
  }
  const g = new THREE.Group();
  g.add(s[0].clone(), s[1].clone());
  return g;
}
/** Vơi đi còn `k` phần (1 đầy, 0 hết). */
export function leftOver(g: G, id: DishId, k: number) {
  const an = g.getObjectByName("an")!, kind = DISH[id].dish;
  an.visible = k > 0.02;
  if (kind === "ly") an.scale.set(1, Math.max(0.05, k), 1);
  else if (kind === "lau") an.position.y = -0.045 * (1 - k); // nồi lẩu thì nước cạn dần
  else if (kind === "tay") an.scale.set(1, 1, Math.max(0.05, 0.25 + 0.75 * k));
  else an.scale.set(0.72 + 0.28 * k, 0.5 + 0.5 * k, 0.72 + 0.28 * k);
}
/** Cầm ly, cầm chai ở quãng nào (món nằm thấp hơn tay bao nhiêu). */
export const gripOf = (id: DishId) => (id === "bia_chai" || id === "ruou_gao" ? -0.155 : id === "ruou_nep" ? -0.085 : -0.08);
/** Đôi đũa gắp thức ăn, cầm ở gốc, đầu đũa về +Z. */
export function chopsticks(id: DishId): G {
  const g = new THREE.Group();
  for (const s of [-1, 1]) rod(g, V(s * 0.012, 0, -0.08), V(s * 0.004, 0, 0.16), 0.0055, "#7a4a2c", 6);
  const bite = new THREE.Group();
  ball(bite, 0.024, 0.02, 0.024, DISH[id].mix[1], 0, -0.004, 0.155);
  bite.name = "mieng";
  g.add(bite);
  return g;
}
