/*
 * Hát karaoke trên sân khấu phố ẩm thực: chọn bài, bước lên sân khấu, bấm đúng lúc từng tiếng chạy tới vạch.
 * Bài hát, cách chấm điểm ở shared/song.ts; sân khấu ở client/src/g3d/feast.ts.
 */
import * as THREE from "three";
import { gameNow } from "./clock";
import type { Folk } from "./folk";
import { toV } from "./g3d/core";
import { micModel } from "./g3d/feast";
import type { Person } from "./g3d/person";
import type { Stage } from "./g3d/stage";
import { joy, saveNeeds } from "./needs";
import { closeForge, kit, money, openForge, renderHud, saveKit, toast, type PanelRow } from "./work";
import { STAGE_AT } from "../../shared/feast";
import { LOOSE, SONGS, SONG_FEE, beatsOf, cleanFame, finishSong, judge, praise, scoreOf, songJoy, tipOf, type Beat, type Hit, type Song } from "../../shared/song";
import { DAY_MS } from "../../shared/calendar";
import type { Point } from "../../shared/world";

const $ = (id: string) => document.getElementById(id)!;
const STORE = "langpho.hat.v1", SOUND = "langpho.tieng.v1";
const read = (k: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null");
  } catch {
    return null;
  }
};
const fame = cleanFame(read(STORE));
let sound = read(SOUND) !== false;
const AHEAD = 2.1; // nốt hiện ra trước lúc phải bấm chừng này giây

// ---------------------------------------------------------------- TIẾNG
let ctx: AudioContext | undefined;
/** Một tiếng đàn ngắn; máy không phát được thì thôi. */
function tone(pitch: number, len: number, vol: number, type: OscillatorType = "triangle") {
  if (!sound || !ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.12, len));
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + Math.max(0.14, len) + 0.03);
}
function wake() {
  if (!sound) return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume().catch(() => {});
  } catch {
    sound = false;
  }
}

/** Một nốt đàn, đài phát ra (đồ vật trong nhà). */
export const note = (pitch: number, len: number, vol: number, type?: OscillatorType) => (wake(), tone(pitch, len, vol, type));

// ---------------------------------------------------------------- BUỔI DIỄN
interface Host {
  stage: Stage; root: THREE.Object3D; person: Person; folk: Folk; pos: () => Point; setPos: (p: Point) => void;
  /** Khán giả gần sân khấu reo lên một câu. */
  shout: (text: string) => void;
}
const JOY: Record<Hit, string> = { dung: "Trúng nhịp!", tam: "Được!", truot: "Lỡ mất" };

export class Show {
  on = false;
  private song!: Song;
  private beats: Beat[] = [];
  private hits: (Hit | undefined)[] = [];
  private els: HTMLElement[] = [];
  private t = 0;
  private pulse = 0; // đã gõ mấy phách nền
  private streak = 0;
  private line = -1;
  private over = 0; // đã hát xong, đứng chào bao lâu
  private mic?: THREE.Group;
  private from: Point = { x: 0, y: 0 };
  constructor(private h: Host) {}

  open(title = "Karaoke") {
    openForge({
      aria: "Karaoke", title,
      lead: "Chọn một bài rồi lên sân khấu. Mỗi tiếng hát là một nốt chạy tới: bấm F đúng lúc nốt tới vạch sáng. Hát từ 75 điểm trở lên thì khán giả thưởng tiền, mỗi ngày một lần.",
      foot: () => `Đang có ${money(kit.money)} · Tiếng nhạc: ${sound ? "đang bật" : "đang tắt"}`,
      rows: () => [
        ...SONGS.map((s): PanelRow => ({
          img: disc(s.id), name: s.name, lines: [`${s.note} · ${beatsOf(s).length} nốt${fame.best[s.id] !== undefined ? ` · cao nhất ${fame.best[s.id]} điểm` : ""}`],
          btns: [{ text: `Hát · ${money(SONG_FEE)}`, gilt: true, off: kit.money < SONG_FEE ? `Còn thiếu ${money(SONG_FEE - kit.money)}` : undefined, run: () => this.start(s) }],
        })),
        { img: disc("tieng"), name: "Tiếng nhạc", lines: ["Tiếng đệm và tiếng hát lúc biểu diễn"], btns: [{ text: sound ? "Tắt tiếng" : "Bật tiếng", run: () => ((sound = !sound), localStorage.setItem(SOUND, String(sound))) }] },
      ],
    });
  }
  private start(s: Song) {
    if (this.on || kit.money < SONG_FEE) return;
    kit.money -= SONG_FEE;
    saveKit();
    renderHud();
    closeForge();
    wake();
    this.song = s;
    this.beats = beatsOf(s);
    this.hits = this.beats.map(() => undefined);
    this.t = this.over = this.pulse = this.streak = 0;
    this.line = -1;
    this.on = true;
    this.from = { ...this.h.pos() };
    this.h.setPos({ x: STAGE_AT.x, y: STAGE_AT.y - STAGE_AT.back * 64 });
    this.mic = micModel();
    this.h.person.held?.removeFromParent();
    this.h.person.held = this.mic;
    this.h.person.root.add(this.mic);
    const track = $("sing-track");
    this.els = this.beats.map((b) => {
      const el = document.createElement("i");
      el.textContent = s.lines[b.line].words[b.k];
      el.hidden = true;
      return el;
    });
    track.replaceChildren(Object.assign(document.createElement("b"), { id: "sing-ring" }), ...this.els);
    $("sing-name").textContent = s.name;
    $("sing-say").textContent = "";
    $("sing").hidden = false;
    $("sing").classList.remove("done");
    document.body.classList.add("singing");
    this.words(0);
    this.tally();
  }
  /** Lời của câu đang hát, tiếng nào tới lượt thì đổi màu. */
  private words(line: number) {
    if (line === this.line) return;
    this.line = line;
    const at = this.song.lines[line], next = this.song.lines[line + 1];
    $("sing-line").replaceChildren(...at.words.map((w) => Object.assign(document.createElement("span"), { textContent: w })));
    $("sing-next").textContent = next ? next.words.join(" ") : "";
  }
  private tally() {
    $("sing-score").textContent = `${scoreOf(this.hits.filter((x): x is Hit => !!x), this.beats.length)} điểm${this.streak >= 5 ? ` · liền ${this.streak} nốt` : ""}`;
  }
  private mark(i: number, x: Hit) {
    this.hits[i] = x;
    this.els[i].className = x;
    const say = $("sing-say"), b = this.beats[i];
    say.textContent = JOY[x];
    say.className = "";
    void say.offsetWidth;
    say.className = `show ${x}`;
    if (b.line === this.line) $("sing-line").children[b.k]?.classList.add(x);
    this.streak = x === "truot" ? 0 : this.streak + 1;
    if (this.streak && this.streak % 8 === 0) this.h.shout(["Hay quá!", "Hú hú!", "Vỗ tay nào!", "Tuyệt vời!"][(this.streak / 8) % 4]);
    this.tally();
  }
  /** Bấm F, Space hoặc chạm nút: hát tiếng đang tới. */
  hit() {
    if (!this.on) return;
    if (this.over) return this.over > 0.8 ? this.leave() : undefined;
    let best = -1;
    this.beats.forEach((b, i) => {
      if (!this.hits[i] && Math.abs(b.at - this.t) <= LOOSE && (best < 0 || Math.abs(b.at - this.t) < Math.abs(this.beats[best].at - this.t))) best = i;
    });
    if (best < 0) return void tone(50, 0.12, 0.03, "sine");
    const b = this.beats[best];
    this.mark(best, judge(b.at - this.t)!);
    tone(b.pitch, b.len * 0.95, 0.13);
    tone(b.pitch - 12, b.len * 0.8, 0.05, "sine");
  }
  private finish() {
    const p = scoreOf(this.hits.filter((x): x is Hit => !!x), this.beats.length), day = Math.floor(gameNow() / DAY_MS), tip = finishSong(fame, this.song.id, p, day);
    localStorage.setItem(STORE, JSON.stringify(fame));
    joy(songJoy(p));
    saveNeeds();
    if (tip) (kit.money += tip), saveKit();
    renderHud();
    this.over = 0.001;
    $("sing").classList.add("done");
    $("sing-line").textContent = `${p} điểm`;
    $("sing-next").textContent = `${praise(p)}${tip ? ` Khán giả thưởng ${money(tip)}.` : tipOf(p) ? " Hôm nay khán giả đã thưởng rồi, mai hát tiếp nhé." : ""}`;
    this.h.shout(p >= 75 ? "Hát nữa đi!" : p >= 40 ? "Vỗ tay nào!" : "Cố lên bạn ơi!");
    if (p >= 75) this.confetti();
    for (const [k, n] of (p >= 50 ? [67, 72, 76, 79] : [67, 64, 60]).entries()) this.h.stage.after(k * 130, () => tone(n, 0.4, 0.09));
  }
  private confetti() {
    const at = toV(STAGE_AT.x, STAGE_AT.y - STAGE_AT.back * 64, STAGE_AT.high), geo = new THREE.PlaneGeometry(0.09, 0.06), tones = ["#ff5a8a", "#ffd24a", "#5ad08a", "#5ab8ff", "#d86aff"].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    const bits = Array.from({ length: 46 }, (_, i) => {
      const m = new THREE.Mesh(geo, tones[i % 5]);
      m.userData.x = (Math.random() - 0.5) * 4;
      m.userData.z = (Math.random() - 0.5) * 1.6;
      m.userData.s = 2 + Math.random() * 6;
      this.h.root.add(m);
      return m;
    });
    this.h.stage.tween(3400, (k) => bits.forEach((m, i) => {
      m.position.set(at.x + m.userData.x * (0.6 + k * 0.5) + Math.sin(k * 9 + i) * 0.12, at.y + 3 - 3 * Math.min(1, k * (0.8 + (i % 5) * 0.12)), at.z + m.userData.z);
      m.rotation.set(k * m.userData.s * 2, k * m.userData.s, 0);
    }), { done: () => (bits.forEach((m) => m.removeFromParent()), geo.dispose(), tones.forEach((m) => m.dispose())) });
  }
  /** Xuống sân khấu; `quit`: bỏ dở giữa bài. */
  leave(quit = false) {
    if (!this.on) return;
    this.on = false;
    this.h.person.eat = undefined;
    this.mic?.removeFromParent();
    if (this.h.person.held === this.mic) this.h.person.held = undefined;
    this.mic = undefined;
    this.h.setPos(this.from);
    $("sing").hidden = true;
    document.body.classList.remove("singing");
    if (quit && !this.over) toast("Bạn cúi chào rồi xuống sân khấu giữa bài. Hôm khác hát lại nhé!");
  }
  update(dt: number) {
    if (!this.on) return;
    if (this.over) return void ((this.over += dt), this.over > 9 && this.leave());
    this.t += dt;
    const spb = 60 / this.song.bpm;
    // đệm nền: trống nhẹ mỗi phách, bè trầm đầu ô nhịp
    while (this.pulse * spb < this.t) {
      const k = this.pulse++;
      tone(k % 2 ? 43 : 36, 0.1, k % 2 ? 0.05 : 0.09, "sine");
      if (k % 4 === 0) for (const n of k % 16 < 8 ? [48, 55, 64] : k % 16 < 12 ? [45, 52, 60] : [43, 50, 59]) tone(n, spb * 3.4, 0.028);
    }
    const track = $("sing-track"), w = track.clientWidth, ring = Math.min(92, w * 0.16);
    let now = 0;
    this.beats.forEach((b, i) => {
      const d = b.at - this.t, el = this.els[i];
      if (!this.hits[i] && d < -LOOSE) this.mark(i, "truot");
      if (d <= 0.45) now = b.line;
      el.hidden = d > AHEAD || d < -0.35;
      if (!el.hidden) el.style.transform = `translate(${(ring + (d / AHEAD) * (w - ring)).toFixed(1)}px, -50%) translateX(-50%)`;
    });
    this.words(now);
    const last = this.beats[this.beats.length - 1];
    if (this.t > last.at + last.len + 0.4) this.finish();
  }
  /** Đứng hát: đung đưa theo nhịp, micro kề miệng. */
  pose(root: THREE.Object3D) {
    const b = this.over ? 0 : (this.t * this.song.bpm) / 60;
    root.position.copy(toV(STAGE_AT.x, STAGE_AT.y - STAGE_AT.back * 64, STAGE_AT.high + Math.abs(Math.sin((b * Math.PI) / 2)) * 0.025));
    root.rotation.set(0, Math.sin((b * Math.PI) / 4) * 0.22, Math.sin((b * Math.PI) / 2) * 0.03, "YXZ");
    this.h.person.eat = { kind: "mic", k: this.over ? 0.1 : 0.86 + Math.sin(b * Math.PI) * 0.08 };
  }
}
const COLOR: Record<string, string> = { que: "#6fae48", pho: "#e0833a", dzo: "#e5577a", tieng: "#4fa6c4" };
/** Hình đĩa nhạc cho bảng chọn bài. */
const disc = (id: string) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#241c22"/><circle cx="32" cy="32" r="20" fill="none" stroke="#4a3e48" stroke-width="1.5"/><circle cx="32" cy="32" r="15" fill="none" stroke="#4a3e48" stroke-width="1.5"/><circle cx="32" cy="32" r="10" fill="${COLOR[id]}"/><path d="M29 38V25l9-2v11" fill="none" stroke="#fff6d8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27" cy="38" r="2.8" fill="#fff6d8"/><circle cx="36" cy="35" r="2.8" fill="#fff6d8"/></svg>`);
