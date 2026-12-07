import AccountLink from "../platform/AccountLink";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  ImagePlus,
  RotateCcw,
  X,
} from "lucide-react";
import { api, apiFetch } from "../platform/api";
import { usePlatform } from "../platform/PlatformProvider";
import { walkById } from "../planning/walkCatalog";
import "./photo-worlds.css";

type PhotoWorld = {
  id: string;
  trailId: string;
  status: "processing" | "ready" | "failed";
  createdAt: string;
  published: boolean;
  isMine: boolean;
  splatUrl: string | null;
  format: "spz" | "ply" | null;
  error: string | null;
};
type Scan =
  | { title: string; file: File }
  | { title: string; world: PhotoWorld };
type Movement = "forward" | "back" | "left" | "right" | "up" | "down";
const moves: [Movement, string, typeof ArrowUp][] = [
  ["left", "Move left", ArrowLeft],
  ["forward", "Move forward", ArrowUp],
  ["back", "Move backward", ArrowDown],
  ["right", "Move right", ArrowRight],
  ["up", "Rise", ChevronUp],
  ["down", "Lower", ChevronDown],
];
const keys: Record<string, Movement> = {
  w: "forward",
  ArrowUp: "forward",
  s: "back",
  ArrowDown: "back",
  a: "left",
  ArrowLeft: "left",
  d: "right",
  ArrowRight: "right",
  e: "up",
  q: "down",
};

function scanDay(createdAt: string) {
  return new Date(createdAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ScanViewer({ scan, onClose }: { scan: Scan; onClose: () => void }) {
  const mount = useRef<HTMLDivElement>(null);
  const moving = useRef(new Set<Movement>());
  const reset = useRef<() => void>(() => {});
  const nudge = useRef<(direction: Movement) => void>(() => {});
  const [stage, setStage] = useState("Loading scene…");
  const [failure, setFailure] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    const abort = new AbortController();
    const { signal } = abort;
    let release = () => {};
    const held = moving.current;
    const stop = () => held.clear();
    window.addEventListener("blur", stop, { signal });
    document.addEventListener("visibilitychange", stop, { signal });
    setFailure("");
    setStage("Loading scene…");
    async function start() {
      const [THREE, { SparkRenderer, SplatMesh }] = await Promise.all([
        import("three"),
        import("@sparkjsdev/spark"),
      ]);
      if (signal.aborted || !host) return;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
      });
      if (!context)
        throw new Error("This device needs WebGL 2 to display a 3D scan.");
      canvas.tabIndex = 0;
      canvas.setAttribute("aria-label", "Explore the 3D scene");
      canvas.setAttribute("aria-describedby", "scan-movement-help");
      host.replaceChildren(canvas);
      const renderer = new THREE.WebGLRenderer({ canvas, context });
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#243039");
      const camera = new THREE.PerspectiveCamera(65, 1, 0.01, 10000);
      camera.rotation.order = "YXZ";
      let spark: InstanceType<typeof SparkRenderer> | undefined;
      let mesh: InstanceType<typeof SplatMesh> | undefined;
      let resize: ResizeObserver | undefined;
      release = () => {
        renderer.setAnimationLoop(null);
        resize?.disconnect();
        mesh?.dispose();
        spark?.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
      };
      spark = new SparkRenderer({ renderer });
      scene.add(spark);
      let bytes: ArrayBuffer;
      let name: string;
      if ("file" in scan) {
        bytes = await scan.file.arrayBuffer();
        name = scan.file.name;
      } else {
        const path = scan.world.splatUrl;
        if (!path?.startsWith("/api/trails/"))
          throw new Error("This scene has no available scan.");
        const response = await apiFetch(path, { signal });
        if (!response.ok)
          throw new Error(
            "This scan is unavailable. Refresh the scene list or try again.",
          );
        bytes = await response.arrayBuffer();
        name = "scene." + (scan.world.format ?? "spz");
      }
      if (signal.aborted) return;
      setStage("Preparing 3D view…");
      mesh = new SplatMesh({
        fileBytes: new Uint8Array(bytes),
        fileName: name,
      });
      scene.add(mesh);
      await mesh.initialized;
      if (signal.aborted) {
        mesh.dispose();
        return;
      }
      const bounds = mesh.getBoundingBox(true);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const span = Math.max(size.x, size.y, size.z);
      if (bounds.isEmpty() || !Number.isFinite(span) || span <= 0)
        throw new Error("This file has no usable 3D scene.");
      camera.near = Math.max(0.0001, span / 20000);
      camera.far = Math.max(1000, span * 100);
      reset.current = () => {
        camera.position
          .copy(center)
          .add(new THREE.Vector3(0, span * 0.08, span * 0.65));
        camera.lookAt(center);
        stop();
      };
      reset.current();
      const fit = () => {
        const width = host.clientWidth || 640,
          height = host.clientHeight || 400;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(width, height, false);
      };
      fit();
      resize = new ResizeObserver(fit);
      resize.observe(host);
      let pointer: number | null = null;
      let lastX = 0,
        lastY = 0;
      canvas.addEventListener(
        "pointerdown",
        (e) => {
          if (pointer !== null || e.button !== 0) return;
          pointer = e.pointerId;
          lastX = e.clientX;
          lastY = e.clientY;
          canvas.focus({ preventScroll: true });
          canvas.setPointerCapture(e.pointerId);
        },
        { signal },
      );
      canvas.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerId !== pointer) return;
          camera.rotation.y -= (e.clientX - lastX) * 0.004;
          camera.rotation.x = THREE.MathUtils.clamp(
            camera.rotation.x - (e.clientY - lastY) * 0.004,
            -1.53,
            1.53,
          );
          lastX = e.clientX;
          lastY = e.clientY;
        },
        { signal },
      );
      const endPointer = (e: PointerEvent) => {
        if (pointer === e.pointerId) pointer = null;
      };
      canvas.addEventListener("lostpointercapture", endPointer, { signal });
      canvas.addEventListener("pointerup", endPointer, { signal });
      canvas.addEventListener("pointercancel", endPointer, { signal });
      for (const event of ["keydown", "keyup"] as const) {
        canvas.addEventListener(
          event,
          (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
            const action = keys[key];
            if (action) {
              e.preventDefault();
              if (event === "keydown") held.add(action);
              else held.delete(action);
            }
          },
          { signal },
        );
      }
      canvas.addEventListener("blur", stop, { signal });
      canvas.addEventListener(
        "webglcontextlost",
        (e) => {
          if (signal.aborted) return;
          e.preventDefault();
          renderer.setAnimationLoop(null);
          setFailure(
            "The device paused the 3D view. Reload the scene to continue.",
          );
        },
        { signal },
      );
      const forward = new THREE.Vector3(),
        side = new THREE.Vector3(),
        step = new THREE.Vector3();
      nudge.current = (direction) => {
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        side.crossVectors(forward, camera.up).normalize();
        if (direction === "up" || direction === "down")
          camera.position.y += (direction === "up" ? 1 : -1) * span * 0.015;
        else
          camera.position.addScaledVector(
            direction === "left" || direction === "right" ? side : forward,
            (direction === "left" || direction === "back" ? -1 : 1) *
              span *
              0.015,
          );
      };
      let last = performance.now();
      renderer.setAnimationLoop(() => {
        if (signal.aborted) return;
        const now = performance.now(),
          dt = Math.min((now - last) / 1000, 0.06);
        last = now;
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        side.crossVectors(forward, camera.up).normalize();
        step
          .set(0, Number(held.has("up")) - Number(held.has("down")), 0)
          .addScaledVector(
            forward,
            Number(held.has("forward")) - Number(held.has("back")),
          )
          .addScaledVector(
            side,
            Number(held.has("right")) - Number(held.has("left")),
          );
        camera.position.addScaledVector(step.normalize(), dt * span * 0.21);
        try {
          renderer.render(scene, camera);
        } catch {
          renderer.setAnimationLoop(null);
          setFailure("This device couldn’t render the scan. Try a smaller file or another device.");
        }
      });
      setStage("");
    }
    start().catch((cause) => {
      if (!signal.aborted) {
        setFailure(
          cause instanceof Error && /^(This |The device)/.test(cause.message)
            ? cause.message
            : "Couldn’t display this scan. Use a Gaussian splat SPZ or PLY file.",
        );
        release();
        release = () => {};
      }
    });
    return () => {
      abort.abort();
      stop();
      reset.current = () => {};
      nudge.current = () => {};
      release();
    };
  }, [scan, attempt]);

  return (
    <section className="scan-pane" aria-label="3D scene">
      <header>
        <strong>{scan.title}</strong>
        <button type="button" onClick={onClose} aria-label="Close 3D scene">
          <X size={18} />
        </button>
      </header>
      <div className="scan-surface">
        <div ref={mount} className="scan-canvas" />
        {(failure || stage) && (
          <div className="scan-overlay" role="status">
            <span>{failure || stage}</span>
            {failure && (
              <button type="button" onClick={() => setAttempt((x) => x + 1)}>
                Reload scene
              </button>
            )}
          </div>
        )}
      </div>
      {!failure && !stage && (
        <>
          <div className="scan-controls" aria-label="Scene movement">
            {moves.map(([action, label, Icon]) => (
              <button
                type="button"
                key={action}
                aria-label={label}
                title={label}
                onClick={() => nudge.current(action)}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  moving.current.add(action);
                }}
                onLostPointerCapture={() => moving.current.delete(action)}
                onPointerUp={() => moving.current.delete(action)}
                onPointerCancel={() => moving.current.delete(action)}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    moving.current.add(action);
                  }
                }}
                onKeyUp={() => moving.current.delete(action)}
                onBlur={() => moving.current.delete(action)}
              >
                <Icon size={19} />
              </button>
            ))}
            <button type="button" onClick={() => reset.current()}>
              <RotateCcw size={15} /> Reset view
            </button>
          </div>
          <p id="scan-movement-help">
            Drag to look. Arrows or WASD to move. Q/E for height.
          </p>
        </>
      )}
    </section>
  );
}

function PhotoThumb({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <li>
      {url && <img src={url} alt={file.name} />}
      <button
        type="button"
        aria-label={`Remove ${file.name}`}
        onClick={onRemove}
      >
        <X size={13} />
      </button>
    </li>
  );
}

type Props = { trailId: string; onBack: () => void };
export default function PhotoWorlds(props: Props) {
  const { user, status } = usePlatform();
  return (
    <WorldPage
      key={props.trailId + ":" + (user?.id ?? "guest")}
      {...props}
      signedIn={Boolean(user)}
      loadingSession={status === "loading"}
    />
  );
}

function WorldPage({
  trailId,
  onBack,
  signedIn,
  loadingSession,
}: Props & { signedIn: boolean; loadingSession: boolean }) {
  const trail = walkById(trailId);
  const base = "/api/trails/" + encodeURIComponent(trailId) + "/worlds";
  const [worlds, setWorlds] = useState<PhotoWorld[]>([]);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [canGenerate, setCanGenerate] = useState(false);
  const [scan, setScan] = useState<Scan | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [quality, setQuality] = useState<"draft" | "refined">("draft");
  const [error, setError] = useState("");
  const [readError, setReadError] = useState("");
  const [pollError, setPollError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const requestKey = useRef<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null),
    scanInput = useRef<HTMLInputElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const listEpoch = useRef(0);
  const creationLock = useRef(false);
  const submissions = useRef<AbortController | null>(null);
  useEffect(() => () => submissions.current?.abort(), []);

  useEffect(() => {
    if (loadingSession) return;
    const controller = new AbortController();
    const epoch = listEpoch.current;
    setReadError("");
    api<{ enabled: boolean; canGenerate: boolean; worlds: PhotoWorld[] }>(
      base,
      { signal: controller.signal },
    )
      .then((result) => {
        if (!controller.signal.aborted && epoch === listEpoch.current) {
          setWorlds(result.worlds);
          setEnabled(result.enabled);
          setCanGenerate(result.canGenerate);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setReadError("Couldn’t load trail scenes.");
      });
    return () => controller.abort();
  }, [base, refresh, loadingSession]);

  const pending = worlds
    .filter((w) => w.isMine && w.status === "processing")
    .map((w) => w.id)
    .sort()
    .join(",");
  useEffect(() => {
    if (!pending) {
      setPollError("");
      return;
    }
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      const updates = await Promise.allSettled(
        pending
          .split(",")
          .map((id) =>
            api<{ world: PhotoWorld }>(base + "/" + encodeURIComponent(id), {
              signal: controller.signal,
            }),
          ),
      );
      if (controller.signal.aborted) return;
      const updated = new Map<string, PhotoWorld>();
      for (const result of updates)
        if (result.status === "fulfilled")
          updated.set(result.value.world.id, result.value.world);
      setWorlds((old) => old.map((w) => updated.get(w.id) ?? w));
      setPollError(
        updates.some((r) => r.status === "rejected")
          ? "Progress unavailable. Retrying…"
          : "",
      );
      timer = setTimeout(poll, 10000);
    }
    timer = setTimeout(poll, 10000);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [base, pending]);

  function openScan(next: Scan) {
    setScan(next);
    setError("");
    requestAnimationFrame(() =>
      viewer.current?.scrollIntoView?.({ block: "start", behavior: "smooth" }),
    );
  }
  function selectScan(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.size || !/\.(ply|spz)$/i.test(file.name)) {
      setError("Choose a Gaussian splat file (.spz or .ply).");
      return;
    }
    openScan({ title: file.name, file });
  }
  function selectPhotos(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!picked.length) return;
    const next = [...photos, ...picked];
    if (
      next.some((f) => !f.size || !["image/jpeg", "image/png"].includes(f.type))
    ) {
      setError("Choose JPEG or PNG photos.");
      return;
    }
    if (
      next.length > 4 ||
      next.reduce((size, file) => size + file.size, 0) > 8 * 1024 * 1024
    ) {
      setError("Choose up to four photos totaling 8 MB or less.");
      return;
    }
    setPhotos(next);
    requestKey.current = null;
    setError("");
  }
  async function create() {
    if (creationLock.current || !canGenerate || !signedIn || !photos.length)
      return;
    creationLock.current = true;
    setBusy(true);
    setError("");
    const controller = new AbortController();
    submissions.current = controller;
    try {
      const body = new FormData();
      photos.forEach((file) => body.append("photos", file));
      body.append("quality", quality);
      requestKey.current ??= crypto.randomUUID();
      const { world } = await api<{ world: PhotoWorld }>(base, {
        method: "POST",
        headers: { "Idempotency-Key": requestKey.current },
        body,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      listEpoch.current++;
      setWorlds((old) => [world, ...old.filter((w) => w.id !== world.id)]);
      setPhotos([]);
      setQuality("draft");
      requestKey.current = null;
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error ? cause.message : "Couldn’t start generation.",
        );
    } finally {
      creationLock.current = false;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  async function publish(world: PhotoWorld) {
    if (sharing) return;
    setSharing(world.id);
    setError("");
    try {
      const { world: updated } = await api<{ world: PhotoWorld }>(
        base + "/" + encodeURIComponent(world.id),
        {
          method: "PATCH",
          body: JSON.stringify({ published: !world.published }),
        },
      );
      listEpoch.current++;
      setWorlds((old) => old.map((w) => (w.id === updated.id ? updated : w)));
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Couldn’t update scene visibility.",
      );
    } finally {
      setSharing(null);
    }
  }

  return (
    <main className="photo-worlds">
      <button type="button" className="back-link" onClick={onBack}>
        <ArrowLeft size={16} /> Back to trail
      </button>
      <header className="photo-title">
        <p>{trail?.geography.mappedRouteInfo.name ?? "TrailScape"}</p>
        <h1>Photo worlds</h1>
        <span>
          Use the trail map for navigation.
        </span>
      </header>
      <div ref={viewer}>
        {scan && <ScanViewer scan={scan} onClose={() => setScan(null)} />}
      </div>
      <div className="world-actions">
        <section className="world-panel">
          <Box size={24} />
          <h2>Open a 3D scan</h2>
          <p>SPZ or Gaussian PLY. Opens on this device.</p>
          <input
            ref={scanInput}
            hidden
            type="file"
            accept=".spz,.ply"
            onChange={selectScan}
          />
          <button
            type="button"
            className="button-secondary"
            onClick={() => scanInput.current?.click()}
          >
            <FolderOpen size={16} /> Choose scan
          </button>
        </section>
        <section className="world-panel">
          <ImagePlus size={24} />
          <h2>Create from photos</h2>
          {loadingSession ? (
            <p>Checking account…</p>
          ) : enabled === false ? (
            <p>Photo generation is unavailable.</p>
          ) : !signedIn ? (
            <>
              <AccountLink className="text-link">Sign in to create a private scene</AccountLink>
            </>
          ) : enabled === null ? (
            <p>
              {readError
                ? "Generation status unavailable."
                : "Checking availability…"}
            </p>
          ) : !canGenerate ? (
            <p>Photo generation requires an approved account.</p>
          ) : (
            <>
              <p>
                1–4 overlapping views of one place. JPEG or PNG, up to 8 MB total.
              </p>
              <input
                ref={fileInput}
                hidden
                type="file"
                accept="image/jpeg,image/png"
                multiple
                onChange={selectPhotos}
              />
              {!!photos.length && (
                <ul className="photo-thumbs">
                  {photos.map((file, i) => (
                    <PhotoThumb
                      key={i + file.name}
                      file={file}
                      onRemove={() => {
                        if (!busy) {
                          setPhotos((old) => old.filter((_, n) => i !== n));
                          requestKey.current = null;
                        }
                      }}
                    />
                  ))}
                </ul>
              )}
              <button
                className="button-secondary"
                type="button"
                disabled={busy || photos.length >= 4}
                onClick={() => fileInput.current?.click()}
              >
                <ImagePlus size={15} /> Add photos
              </button>
              {!!photos.length && (
                <>
                  <fieldset className="world-quality" disabled={busy}>
                    <legend>Scene quality</legend>
                    {(["draft", "refined"] as const).map((value) => (
                      <label key={value}>
                        <input type="radio" name="scene-quality" value={value}
                          checked={quality === value} onChange={() => {
                            setQuality(value);
                            requestKey.current = null;
                            setError("");
                          }} />
                        {value === "draft" ? "Quick" : "Detailed"}
                      </label>
                    ))}
                  </fieldset>
                  <p aria-live="polite">
                    {quality === "refined"
                      ? "Slower, with higher credit use."
                      : "Fewer project credits."}
                    {" "}World Labs processes these photos.
                    {photos.length === 1
                      ? " Atlas fills in neighboring views."
                      : ""}
                  </p>
                  <button
                    className="button-primary"
                    type="button"
                    disabled={busy}
                    onClick={create}
                  >
                    {busy ? "Sending photos…" : "Generate with World Labs"}
                  </button>
                </>
              )}
            </>
          )}
        </section>
      </div>
      {error && (
        <p className="world-notice" role="alert">
          {error}
        </p>
      )}
      <section className="world-library" aria-label="Saved trail scenes">
        <h2>Trail scenes</h2>
        {readError && (
          <p role="alert">
            {readError}{" "}
            <button
              type="button"
              className="text-link"
              onClick={() => setRefresh((v) => v + 1)}
            >
              Retry
            </button>
          </p>
        )}
        {!readError && enabled === null && <p role="status">Loading scenes…</p>}
        {!readError && enabled !== null && !worlds.length && (
          <p>
            {signedIn
              ? "No scenes yet."
              : "No shared scenes yet."}
          </p>
        )}
        {pollError && <p role="status">{pollError}</p>}
        <ul>
          {worlds.map((world) => (
            <li key={world.id}>
              <div>
                <strong>{scanDay(world.createdAt)}</strong>
                <small>
                  {world.published ? "Shared on this trail" : "Private scene"}
                </small>
              </div>
              {world.status === "processing" ? (
                <span role="status">Generating · you can return later</span>
              ) : world.status === "failed" ? (
                <span>{world.error || "Generation failed."}</span>
              ) : (
                <>
                  {world.splatUrl && (
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() =>
                        openScan({
                          world,
                          title: "Scene · " + scanDay(world.createdAt),
                        })
                      }
                    >
                      Explore in 3D
                    </button>
                  )}
                  {world.isMine && (
                    <button
                      type="button"
                      className="text-link"
                      disabled={sharing !== null}
                      onClick={() => publish(world)}
                    >
                      {sharing === world.id
                        ? "Saving…"
                        : world.published
                          ? "Unpublish"
                          : "Publish to trail"}
                    </button>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
