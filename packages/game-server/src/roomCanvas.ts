import type { DrawOp } from "@iguess/shared";
import { MAX_DRAW_OPS } from "@iguess/shared/protocol";

const MAX_BYTES = 2_000_000;

export class RoomCanvas {
  private timeline: DrawOp[] = [];
  private visible = this.timeline;
  private bytes = 0;
  revision = 0;
  private owners = new Map<string, string>();
  private hidden = new Set<string>();

  constructor(private maxBytes = MAX_BYTES) {}

  snapshot() {
    return this.visible;
  }

  // Only storage sees hidden strokes. Readers, the gallery and the AI get snapshot().
  checkpoint() {
    return {
      strokes: this.timeline,
      strokeOwners: [...this.owners],
      undone: [...this.hidden],
    };
  }

  restore(
    ops: DrawOp[],
    owners: [string, string][] = [],
    undone: string[] = [],
  ) {
    this.revision++;
    this.timeline = ops.slice(0, MAX_DRAW_OPS);
    this.bytes = this.timeline.reduce(
      (total, op) => total + JSON.stringify(op).length,
      0,
    );
    const ids = new Set(
      this.timeline.flatMap((op) =>
        "strokeId" in op && op.strokeId ? [op.strokeId] : [],
      ),
    );
    this.owners = new Map(owners.filter(([stroke]) => ids.has(stroke)));
    this.hidden = new Set(undone.filter((id) => ids.has(id)));
    this.refresh();
  }

  private refresh() {
    this.visible = this.hidden.size
      ? this.timeline.filter(
          (op) =>
            !("strokeId" in op && op.strokeId && this.hidden.has(op.strokeId)),
        )
      : this.timeline;
  }

  // Keep the original operation order, even when two warm-up strokes interleave.
  // A new branch retires only its author's redo stack. The same byte and op limits
  // bound both visible and hidden ink together.
  private discard(ids: Set<string>) {
    if (!ids.size) return;
    this.timeline = this.timeline.filter((op) => {
      if (!("strokeId" in op && op.strokeId && ids.has(op.strokeId)))
        return true;
      this.bytes -= JSON.stringify(op).length;
      return false;
    });
    for (const id of ids) {
      this.owners.delete(id);
      this.hidden.delete(id);
    }
    this.refresh();
  }

  apply(op: DrawOp, owner?: string): boolean {
    if (op.kind === "clear") {
      this.restore([]);
      return true;
    }
    if (op.kind === "undo" || op.kind === "redo") return false;
    const id = op.strokeId;
    const original = this.owners.get(id);
    if (this.hidden.has(id) || (original && original !== owner)) return false;
    const size = JSON.stringify(op).length;
    if (size > this.maxBytes) return false;
    if (op.kind === "start" || op.kind === "fill") {
      if (original) return false;
      if (this.hidden.size)
        this.discard(
          new Set(
            [...this.hidden].filter((key) => this.owners.get(key) === owner),
          ),
        );
    }
    const full = () =>
      this.timeline.length >= MAX_DRAW_OPS || this.bytes + size > this.maxBytes;
    if (full() && this.hidden.size) this.discard(new Set(this.hidden));
    if (full()) return false;
    if (owner) this.owners.set(id, owner);
    this.revision++;
    this.timeline.push(op);
    if (this.visible !== this.timeline) this.visible.push(op);
    this.bytes += size;
    return true;
  }

  undo(owner?: string, includeUnowned = false) {
    for (let i = this.visible.length - 1; i >= 0; i--) {
      const op = this.visible[i]!;
      if (op.kind !== "start" && op.kind !== "fill") continue;
      const id = op.strokeId;
      const author = this.owners.get(id);
      if (owner !== author && !(includeUnowned && !author)) continue;
      if (owner) this.owners.set(id, owner);
      this.hidden.add(id);
      this.revision++;
      this.refresh();
      return id;
    }
    return null;
  }

  private latest(owner?: string) {
    let latest: string | undefined;
    for (const id of this.hidden)
      if (this.owners.get(id) === owner) latest = id;
    return latest;
  }

  canRedo(owner?: string) {
    return this.latest(owner) !== undefined;
  }

  history(owner: string) {
    return { type: "draw_history" as const, canRedo: this.canRedo(owner) };
  }

  redo(owner?: string) {
    const id = this.latest(owner);
    if (!id) return false;
    this.hidden.delete(id);
    this.revision++;
    this.refresh();
    return true;
  }
}
