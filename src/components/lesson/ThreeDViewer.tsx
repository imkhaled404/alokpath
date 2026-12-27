"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Box, Pause, Play, RotateCcw } from "lucide-react";
import type { Model3DData } from "@/lib/types";

interface Props {
  data: Model3DData;
}

function buildModelGroup(modelType: Model3DData["model_type"], wireframe: boolean): THREE.Group {
  const group = new THREE.Group();

  if (modelType === "solar_system") {
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 32, 32),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.7,
        wireframe,
      })
    );
    group.add(sun);

    const planets = [
      { r: 1.7, size: 0.16, color: 0xb8a99a, angle: 0.5 },
      { r: 2.4, size: 0.28, color: 0x2a7b9b, angle: 2.1 },
      { r: 3.1, size: 0.22, color: 0xc85a24, angle: 3.8 },
      { r: 4.0, size: 0.42, color: 0xd9a05b, angle: 5.2, ring: true },
    ];
    for (const p of planets) {
      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(p.r, 0.014, 12, 80),
        new THREE.MeshBasicMaterial({ color: 0x62807a, transparent: true, opacity: 0.45 })
      );
      orbit.rotation.x = Math.PI / 2;
      group.add(orbit);

      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(p.size, 24, 24),
        new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.4, wireframe })
      );
      mesh.position.set(Math.cos(p.angle) * p.r, 0, Math.sin(p.angle) * p.r);
      group.add(mesh);

      if (p.ring) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.68, 0.09, 10, 48),
          new THREE.MeshStandardMaterial({ color: 0xf6c97a, roughness: 0.5, wireframe })
        );
        ring.position.copy(mesh.position);
        ring.rotation.x = Math.PI / 2.4;
        group.add(ring);
      }
    }
    group.rotation.x = 0.38;
    return group;
  }

  if (modelType === "dna_helix") {
    const count = 18;
    for (let i = 0; i < count; i++) {
      const t = i * 0.48;
      const y = (i - count / 2) * 0.27;
      const x1 = Math.cos(t) * 1.1;
      const z1 = Math.sin(t) * 1.1;
      const x2 = -x1;
      const z2 = -z1;

      const s1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e6091, roughness: 0.3, wireframe })
      );
      s1.position.set(x1, y, z1);
      group.add(s1);

      const s2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0x0f6e56, roughness: 0.3, wireframe })
      );
      s2.position.set(x2, y, z2);
      group.add(s2);

      const rung = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 2.2, 10),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xd9822b : 0xc85a24,
          roughness: 0.4,
          wireframe,
        })
      );
      rung.position.set(0, y, 0);
      rung.rotation.z = Math.PI / 2;
      rung.rotation.y = -t;
      group.add(rung);
    }
    return group;
  }

  if (modelType === "atom_bohr") {
    const nucleus = new THREE.Group();
    const colors = [0xc85a24, 0xd9822b, 0x9b3e1b];
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 20, 20),
        new THREE.MeshStandardMaterial({ color: colors[i % 3], roughness: 0.35, wireframe })
      );
      const a = (i / 8) * Math.PI * 2;
      p.position.set(Math.cos(a) * 0.2, (i % 2 === 0 ? 0.14 : -0.14), Math.sin(a) * 0.2);
      nucleus.add(p);
    }
    group.add(nucleus);

    const tilts = [
      [0.4, 0.2],
      [-0.7, 0.8],
      [1.1, -0.5],
    ];
    tilts.forEach(([rx, ry], idx) => {
      const r = 1.45 + idx * 0.45;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.025, 12, 72),
        new THREE.MeshBasicMaterial({ color: 0x7be0c3, transparent: true, opacity: 0.65 })
      );
      ring.rotation.set(rx, ry, 0);
      group.add(ring);

      const elec = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 18, 18),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6, wireframe })
      );
      elec.position.set(Math.cos(idx * 2) * r, Math.sin(idx * 2) * r * Math.sin(rx), 0);
      group.add(elec);
    });
    return group;
  }

  if (modelType === "virus_phage") {
    const head = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 1),
      new THREE.MeshStandardMaterial({ color: 0x0f6e56, roughness: 0.3, flatShading: true, wireframe })
    );
    group.add(head);

    const pos = head.geometry.attributes.position;
    const seen = new Set<string>();
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i).normalize();
      const key = `${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (seen.size > 18) break;
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.46, 10),
        new THREE.MeshStandardMaterial({ color: 0xc85a24, roughness: 0.35, wireframe })
      );
      spike.position.copy(v.clone().multiplyScalar(1.3));
      spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      group.add(spike);
    }
    return group;
  }

  if (modelType === "prism_optics") {
    const prism = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 2.2, 3),
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.62,
        roughness: 0.08,
        metalness: 0.05,
        wireframe,
      })
    );
    group.add(prism);

    const rayIn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 2.2, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    rayIn.position.set(-1.7, 0.1, 0);
    rayIn.rotation.z = Math.PI / 2.2;
    group.add(rayIn);

    const spectrumColors = [0xef4444, 0xf59e0b, 0x22c55e, 0x3b82f6, 0x8b5cf6];
    spectrumColors.forEach((c, idx) => {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 2.3, 10),
        new THREE.MeshBasicMaterial({ color: c })
      );
      beam.position.set(1.8, 0.4 - idx * 0.22, 0);
      beam.rotation.z = Math.PI / 2 - 0.12 - idx * 0.08;
      group.add(beam);
    });
    return group;
  }

  if (modelType === "water_molecule") {
    const oxygen = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0xc85a24, roughness: 0.25, wireframe })
    );
    group.add(oxygen);
    const angle = (104.5 * Math.PI) / 180 / 2;
    [-1, 1].forEach((dir) => {
      const hx = Math.sin(angle) * 1.5 * dir;
      const hy = -Math.cos(angle) * 1.5;
      const h = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 28, 28),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, wireframe })
      );
      h.position.set(hx, hy, 0);
      group.add(h);

      const bond = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 1.5, 14),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, wireframe })
      );
      bond.position.set(hx / 2, hy / 2, 0);
      bond.rotation.z = dir * (Math.PI - angle);
      group.add(bond);
    });
    return group;
  }

  if (modelType === "geometric_solids") {
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.15, 1.15),
      new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.35, wireframe })
    );
    cube.position.set(-1.55, 0, 0);
    group.add(cube);

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 28, 28),
      new THREE.MeshStandardMaterial({ color: 0x0f6e56, roughness: 0.3, wireframe })
    );
    sphere.position.set(0, 0.2, 0);
    group.add(sphere);

    const pyramid = new THREE.Mesh(
      new THREE.ConeGeometry(0.8, 1.45, 4),
      new THREE.MeshStandardMaterial({ color: 0x1e466e, roughness: 0.35, wireframe })
    );
    pyramid.position.set(1.6, 0, 0);
    group.add(pyramid);
    return group;
  }

  // Default: Plant Cell 3D cutaway
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 2.1, 1.7),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f6e56,
      transparent: true,
      opacity: 0.32,
      roughness: 0.2,
      wireframe,
    })
  );
  group.add(wall);

  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 28, 28),
    new THREE.MeshStandardMaterial({ color: 0xc85a24, roughness: 0.35, wireframe })
  );
  nucleus.position.set(-0.75, 0.22, 0.1);
  group.add(nucleus);

  const vacuole = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b82a6, transparent: true, opacity: 0.78, roughness: 0.2, wireframe })
  );
  vacuole.scale.set(1.2, 0.9, 0.8);
  vacuole.position.set(0.45, -0.08, 0);
  group.add(vacuole);

  const chloroCoords = [
    [-0.9, -0.5, 0.35],
    [0.95, 0.55, 0.3],
    [0.1, 0.65, -0.35],
    [-0.2, -0.62, -0.25],
  ];
  for (const [x, y, z] of chloroCoords) {
    const ch = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.14, 0.28, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35, wireframe })
    );
    ch.position.set(x, y, z);
    ch.rotation.set(0.4, 0.7, 0.9);
    group.add(ch);
  }

  const mito = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.16, 0.34, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xd9822b, roughness: 0.35, wireframe })
  );
  mito.position.set(-0.2, 0.55, 0.45);
  mito.rotation.z = 0.8;
  group.add(mito);

  return group;
}

export default function ThreeDViewer({ data }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [selectedId, setSelectedId] = useState(data.hotspots[0]?.id ?? "");

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const rotationRef = useRef({ x: 0.25, y: 0.4 });
  const zoomRef = useRef(5.4);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = zoomRef.current;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.35);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x8ee4cc, 0.65);
    fillLight.position.set(-5, -3, 4);
    scene.add(fillLight);

    const modelGroup = buildModelGroup(data.model_type, wireframe);
    scene.add(modelGroup);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotationRef.current.y += dx * 0.01;
      rotationRef.current.x = Math.max(-1.3, Math.min(1.3, rotationRef.current.x + dy * 0.01));
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomRef.current = Math.max(3.2, Math.min(9.5, zoomRef.current + e.deltaY * 0.004));
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("wheel", onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (autoRotateRef.current && !dragging) {
        rotationRef.current.y += 0.007;
      }
      modelGroup.rotation.y = rotationRef.current.y;
      modelGroup.rotation.x = rotationRef.current.x;
      camera.position.z += (zoomRef.current - camera.position.z) * 0.1;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    };
  }, [data.model_type, wireframe]);

  const activeHotspot =
    data.hotspots.find((h) => h.id === selectedId) ?? data.hotspots[0];

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
        <div>
          <h3 style={{ fontSize: 21 }}>{data.title_bn}</h3>
          <p style={{ margin: "2px 0 0", fontSize: 14, color: "var(--ink-muted)" }}>
            {data.instruction_bn}
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setAutoRotate((v) => !v)}
          >
            {autoRotate ? <Pause size={15} /> : <Play size={15} />}
            <span>{autoRotate ? "ঘূর্ণন থামাও" : "অটো ঘূর্ণন"}</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setWireframe((v) => !v)}
          >
            <Box size={15} />
            <span>{wireframe ? "সলিড ভিউ" : "ওয়্যারফ্রেম"}</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              rotationRef.current = { x: 0.25, y: 0.4 };
              zoomRef.current = 5.4;
            }}
          >
            <RotateCcw size={15} />
            <span>রিসেট</span>
          </button>
        </div>
      </div>

      <div className="viewer-3d-wrap">
        <div style={{ position: "relative" }}>
          <div ref={containerRef} className="viewer-3d-canvas" aria-label={data.title_bn} />
          <div
            style={{
              position: "absolute",
              bottom: 12,
              left: 14,
              background: "rgba(12,22,19,0.78)",
              color: "#d4e7df",
              fontSize: 12.5,
              padding: "5px 11px",
              borderRadius: 8,
              pointerEvents: "none",
            }}
          >
            মাউস/আঙুল টেনে ৩৬০° ঘোরান · স্ক্রল করে জুম করুন
          </div>
        </div>

        <div className="hotspot-list">
          <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--ink-secondary)", marginBottom: 2 }}>
            মডেলের অংশসমূহ (চাপ দিয়ে জানুন):
          </div>
          {data.hotspots.map((h) => (
            <button
              key={h.id}
              type="button"
              className={`hotspot-btn ${selectedId === h.id ? "active" : ""}`}
              onClick={() => setSelectedId(h.id)}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: "50%",
                    background: h.color,
                    flexShrink: 0,
                  }}
                />
                <strong style={{ fontSize: 15 }}>{h.name_bn}</strong>
              </div>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-secondary)", lineHeight: 1.55 }}>
                {h.role_bn}
              </p>
            </button>
          ))}

          {activeHotspot && (
            <div
              style={{
                marginTop: "auto",
                padding: "12px 14px",
                borderRadius: 12,
                background: "var(--theme-accent-soft)",
                fontSize: 13.5,
                color: "var(--ink-primary)",
              }}
            >
              <strong>নির্বাচিত অংশ:</strong> {activeHotspot.name_bn}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
