"use client";

import { Suspense, useMemo, useRef, useState, useEffect, type MutableRefObject } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import { showcaseConfig } from "@/lib/config";

export type WatchTheme = "royal-gold" | "midnight-emerald" | "obsidian-rose";

export interface WatchThemeConfig {
  name: string;
  badge: string;
  caseColor: string;
  caseMetalness: number;
  caseRoughness: number;
  bezelColor: string;
  bezelMetalness: number;
  bezelRoughness: number;
  dialColor: string;
  dialMetalness: number;
  dialRoughness: number;
  subdialColor: string;
  accentColor: string;
  handsColor: string;
  secondHandColor: string;
  markerColor: string;
  strapColor: string;
  strapMetalness: number;
  strapRoughness: number;
}

export const WATCH_THEMES: Record<WatchTheme, WatchThemeConfig> = {
  "royal-gold": {
    name: "Royal 18K Gold",
    badge: "18K Sarı Qızıl & Şampan",
    caseColor: "#d8b374",
    caseMetalness: 0.96,
    caseRoughness: 0.18,
    bezelColor: "#e6c387",
    bezelMetalness: 0.98,
    bezelRoughness: 0.14,
    dialColor: "#f6f1e8",
    dialMetalness: 0.15,
    dialRoughness: 0.38,
    subdialColor: "#ede4d4",
    accentColor: "#b8904d",
    handsColor: "#cda05c",
    secondHandColor: "#932020",
    markerColor: "#e2bf81",
    strapColor: "#caa161",
    strapMetalness: 0.95,
    strapRoughness: 0.22,
  },
  "midnight-emerald": {
    name: "Midnight Emerald & Steel",
    badge: "Cilalanmış Polad & Dərin Zümrüd",
    caseColor: "#e2e6eb",
    caseMetalness: 0.98,
    caseRoughness: 0.14,
    bezelColor: "#d5dae2",
    bezelMetalness: 0.98,
    bezelRoughness: 0.12,
    dialColor: "#0b2e22",
    dialMetalness: 0.45,
    dialRoughness: 0.32,
    subdialColor: "#061f17",
    accentColor: "#d4af37",
    handsColor: "#eef2f7",
    secondHandColor: "#d4af37",
    markerColor: "#f0f4f9",
    strapColor: "#cbd0d8",
    strapMetalness: 0.96,
    strapRoughness: 0.18,
  },
  "obsidian-rose": {
    name: "Obsidian Rose & Ceramic",
    badge: "Rose Gold & Obsidian Qara",
    caseColor: "#c9856f",
    caseMetalness: 0.95,
    caseRoughness: 0.2,
    bezelColor: "#d99781",
    bezelMetalness: 0.96,
    bezelRoughness: 0.15,
    dialColor: "#111113",
    dialMetalness: 0.3,
    dialRoughness: 0.45,
    subdialColor: "#1a191b",
    accentColor: "#df9a83",
    handsColor: "#e09f89",
    secondHandColor: "#c9856f",
    markerColor: "#e6a792",
    strapColor: "#b87560",
    strapMetalness: 0.94,
    strapRoughness: 0.24,
  },
};

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

/* ------------------------------------------------------------ hazır GLTF */

function GltfModel({ progressRef }: { progressRef: MutableRefObject<number> }) {
  const gltf = useLoader(GLTFLoader, showcaseConfig.modelUrl);
  const group = useRef<THREE.Group>(null);

  useFrame((state) => {
    const p = clamp01(progressRef.current);
    if (group.current) {
      group.current.rotation.y = -0.55 + p * 2.1;
      group.current.rotation.x = 0.14 - p * 0.3;
    }
    state.camera.position.z = 4.4 - p * 2.2;
    state.camera.updateProjectionMatrix();
  });

  return (
    <group ref={group} dispose={null}>
      <primitive object={gltf.scene} />
    </group>
  );
}

/* ---------------------------------------------------- ULTRA-PREMIUM 3D MODEL */

function MasterWatchGeometry({
  progressRef,
  themeKey,
  dragRotation,
}: {
  progressRef: MutableRefObject<number>;
  themeKey: WatchTheme;
  dragRotation: { x: number; y: number };
}) {
  const root = useRef<THREE.Group>(null);
  const secondHand = useRef<THREE.Group>(null);
  const subHand1 = useRef<THREE.Group>(null);
  const subHand2 = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const t = WATCH_THEMES[themeKey] || WATCH_THEMES["royal-gold"];

  // 12 əsas saat indeksi üçün bucaqlar
  const hourMarkers = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6),
    [],
  );

  // 60 dəqiqə nöqtəsi üçün bucaqlar
  const minuteDots = useMemo(
    () => Array.from({ length: 60 }, (_, i) => (i * Math.PI) / 30),
    [],
  );

  // Bezel üzərindəki 8 heksaqonal bəzək vinti
  const bezelScrews = useMemo(
    () => Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4),
    [],
  );

  useFrame((state, delta) => {
    const p = clamp01(progressRef.current);

    if (root.current) {
      // Baza kinematik hərəkət + istifadəçinin drag/mouse rotasiyası
      const targetRotY = -0.65 + p * 2.2 + dragRotation.y;
      const targetRotX = 0.16 - p * 0.35 + dragRotation.x;
      const targetRotZ = Math.sin(p * Math.PI) * 0.08;

      root.current.rotation.y = THREE.MathUtils.lerp(root.current.rotation.y, targetRotY, 0.12);
      root.current.rotation.x = THREE.MathUtils.lerp(root.current.rotation.x, targetRotX, 0.12);
      root.current.rotation.z = THREE.MathUtils.lerp(root.current.rotation.z, targetRotZ, 0.12);

      root.current.position.y = -p * 0.14;
    }

    // Yüksək tezlikli avtomatik İsveçrə mexanizmi kimi saniyə əqrəbi axını
    if (secondHand.current) {
      secondHand.current.rotation.z -= delta * 1.05;
    }

    // Sub-dial əqrəblərinin incə fırlanması
    if (subHand1.current) {
      subHand1.current.rotation.z -= delta * 0.35;
    }
    if (subHand2.current) {
      subHand2.current.rotation.z -= delta * 0.18;
    }

    // Hərəkət edən studiya işığı parıltısı
    if (lightRef.current) {
      lightRef.current.position.x = 2.4 * Math.sin(state.clock.elapsedTime * 0.7);
      lightRef.current.position.y = 2.0 + 1.2 * Math.cos(state.clock.elapsedTime * 0.5);
    }

    // Kamera yaxınlaşması və baxış bucağı
    state.camera.position.z = 4.4 - p * 2.15;
    state.camera.position.y = p * 0.22;
    state.camera.lookAt(0, 0, 0);
    state.camera.updateProjectionMatrix();
  });

  return (
    <group ref={root} dispose={null}>
      {/* ---------------- 1. DİNAMİK PARILTI İŞIĞI ---------------- */}
      <pointLight ref={lightRef} position={[2, 2.5, 3]} intensity={14} distance={9} color="#fff8e8" />

      {/* ---------------- 2. ƏSAS KORPUS (CASE) ---------------- */}
      {/* Əsas fasetli orta korpus */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.18, 1.18, 0.28, 96]} />
        <meshStandardMaterial
          color={t.caseColor}
          metalness={t.caseMetalness}
          roughness={t.caseRoughness}
        />
      </mesh>

      {/* Korpusun yan fırçalanmış kəməri */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.01]}>
        <cylinderGeometry args={[1.22, 1.22, 0.18, 96]} />
        <meshStandardMaterial
          color={t.caseColor}
          metalness={t.caseMetalness}
          roughness={t.caseRoughness + 0.12}
        />
      </mesh>

      {/* Korpusun alt kənarı / Bevel chamfer */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]}>
        <cylinderGeometry args={[1.2, 1.12, 0.1, 96]} />
        <meshStandardMaterial
          color={t.caseColor}
          metalness={t.caseMetalness}
          roughness={t.caseRoughness}
        />
      </mesh>

      {/* ---------------- 3. QULAQCIQLAR (INTEGRATED LUGS) ---------------- */}
      {/* Yuxarı sol qulaqcıq */}
      <mesh position={[-0.72, 1.16, -0.02]} rotation={[0.22, 0.08, -0.18]}>
        <boxGeometry args={[0.3, 0.54, 0.22]} />
        <meshStandardMaterial color={t.caseColor} metalness={t.caseMetalness} roughness={t.caseRoughness} />
      </mesh>
      {/* Yuxarı sağ qulaqcıq */}
      <mesh position={[0.72, 1.16, -0.02]} rotation={[0.22, -0.08, 0.18]}>
        <boxGeometry args={[0.3, 0.54, 0.22]} />
        <meshStandardMaterial color={t.caseColor} metalness={t.caseMetalness} roughness={t.caseRoughness} />
      </mesh>
      {/* Aşağı sol qulaqcıq */}
      <mesh position={[-0.72, -1.16, -0.02]} rotation={[-0.22, 0.08, 0.18]}>
        <boxGeometry args={[0.3, 0.54, 0.22]} />
        <meshStandardMaterial color={t.caseColor} metalness={t.caseMetalness} roughness={t.caseRoughness} />
      </mesh>
      {/* Aşağı sağ qulaqcıq */}
      <mesh position={[0.72, -1.16, -0.02]} rotation={[-0.22, -0.08, -0.18]}>
        <boxGeometry args={[0.3, 0.54, 0.22]} />
        <meshStandardMaterial color={t.caseColor} metalness={t.caseMetalness} roughness={t.caseRoughness} />
      </mesh>

      {/* ---------------- 4. BİLƏRZİK / BRACELET LINKS ---------------- */}
      {/* Yuxarı kəmər bəndləri (arxaya doğru zərif bükülən) */}
      <group position={[0, 1.34, -0.12]}>
        {/* Link 1 */}
        <mesh position={[0, 0.14, -0.04]} rotation={[0.36, 0, 0]}>
          <boxGeometry args={[1.04, 0.26, 0.18]} />
          <meshStandardMaterial color={t.strapColor} metalness={t.strapMetalness} roughness={t.strapRoughness} />
        </mesh>
        {/* Link 2 */}
        <mesh position={[0, 0.38, -0.16]} rotation={[0.56, 0, 0]}>
          <boxGeometry args={[0.96, 0.26, 0.16]} />
          <meshStandardMaterial color={t.strapColor} metalness={t.strapMetalness} roughness={t.strapRoughness} />
        </mesh>
        {/* Link 3 */}
        <mesh position={[0, 0.58, -0.32]} rotation={[0.78, 0, 0]}>
          <boxGeometry args={[0.88, 0.26, 0.14]} />
          <meshStandardMaterial color={t.strapColor} metalness={t.strapMetalness} roughness={t.strapRoughness} />
        </mesh>
      </group>

      {/* Aşağı kəmər bəndləri */}
      <group position={[0, -1.34, -0.12]}>
        {/* Link 1 */}
        <mesh position={[0, -0.14, -0.04]} rotation={[-0.36, 0, 0]}>
          <boxGeometry args={[1.04, 0.26, 0.18]} />
          <meshStandardMaterial color={t.strapColor} metalness={t.strapMetalness} roughness={t.strapRoughness} />
        </mesh>
        {/* Link 2 */}
        <mesh position={[0, -0.38, -0.16]} rotation={[-0.56, 0, 0]}>
          <boxGeometry args={[0.96, 0.26, 0.16]} />
          <meshStandardMaterial color={t.strapColor} metalness={t.strapMetalness} roughness={t.strapRoughness} />
        </mesh>
        {/* Link 3 */}
        <mesh position={[0, -0.58, -0.32]} rotation={[-0.78, 0, 0]}>
          <boxGeometry args={[0.88, 0.26, 0.14]} />
          <meshStandardMaterial color={t.strapColor} metalness={t.strapMetalness} roughness={t.strapRoughness} />
        </mesh>
      </group>

      {/* ---------------- 5. CİLALANMIŞ BEZEL VƏ VİNTLƏR ---------------- */}
      {/* Əsas fasetli Bezel */}
      <mesh position={[0, 0, 0.145]}>
        <torusGeometry args={[1.06, 0.08, 32, 128]} />
        <meshStandardMaterial
          color={t.bezelColor}
          metalness={t.bezelMetalness}
          roughness={t.bezelRoughness}
        />
      </mesh>

      {/* Bezel daxili cilalanmış halqa */}
      <mesh position={[0, 0, 0.155]}>
        <torusGeometry args={[0.99, 0.025, 20, 128]} />
        <meshStandardMaterial
          color={t.bezelColor}
          metalness={t.bezelMetalness}
          roughness={0.08}
        />
      </mesh>

      {/* Bezel üzərindəki 8 heksaqonal bəzək vinti */}
      {bezelScrews.map((angle, idx) => {
        const r = 1.05;
        return (
          <mesh
            key={`screw-${idx}`}
            position={[Math.sin(angle) * r, Math.cos(angle) * r, 0.178]}
            rotation={[0, 0, -angle]}
          >
            <cylinderGeometry args={[0.032, 0.032, 0.02, 6]} />
            <meshStandardMaterial
              color={t.accentColor}
              metalness={0.98}
              roughness={0.15}
            />
          </mesh>
        );
      })}

      {/* ---------------- 6. BAXIŞ HALQASI (REHAUT / INNER TACHYMETER RING) ---------------- */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.16]}>
        <cylinderGeometry args={[0.98, 0.94, 0.045, 96, 1, true]} />
        <meshStandardMaterial
          color={t.caseColor}
          metalness={t.caseMetalness}
          roughness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* ---------------- 7. SİFERBLAT (DIAL) ---------------- */}
      {/* Əsas siferblat diski */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.142]} receiveShadow>
        <cylinderGeometry args={[0.94, 0.94, 0.02, 96]} />
        <meshStandardMaterial
          color={t.dialColor}
          metalness={t.dialMetalness}
          roughness={t.dialRoughness}
        />
      </mesh>

      {/* Daxili guilloché / konsentrik relyef halqası */}
      <mesh position={[0, 0, 0.154]}>
        <torusGeometry args={[0.54, 0.008, 12, 100]} />
        <meshStandardMaterial color={t.accentColor} metalness={0.8} roughness={0.3} opacity={0.4} transparent />
      </mesh>
      <mesh position={[0, 0, 0.154]}>
        <torusGeometry args={[0.76, 0.006, 12, 100]} />
        <meshStandardMaterial color={t.accentColor} metalness={0.8} roughness={0.3} opacity={0.3} transparent />
      </mesh>

      {/* ---------------- 8. SUB-DİALLAR (XRONOQRAF KOMPLİKASİYALARI) ---------------- */}
      {/* Sub-dial 1 (Sol tərəf - Saat 9 mövqeyi) */}
      <group position={[-0.34, 0, 0.156]}>
        {/* Haşiyə halqası */}
        <mesh>
          <torusGeometry args={[0.22, 0.014, 16, 64]} />
          <meshStandardMaterial color={t.accentColor} metalness={0.95} roughness={0.2} />
        </mesh>
        {/* Daxili disk */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.004]}>
          <cylinderGeometry args={[0.21, 0.21, 0.01, 48]} />
          <meshStandardMaterial color={t.subdialColor} metalness={0.25} roughness={0.4} />
        </mesh>
        {/* Mini saniyə əqrəbi */}
        <group ref={subHand1} position={[0, 0, 0.015]}>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.012, 0.16, 0.01]} />
            <meshStandardMaterial color={t.accentColor} metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* Sub-dial 2 (Aşağı tərəf - Saat 6 mövqeyi) */}
      <group position={[0, -0.34, 0.156]}>
        {/* Haşiyə halqası */}
        <mesh>
          <torusGeometry args={[0.22, 0.014, 16, 64]} />
          <meshStandardMaterial color={t.accentColor} metalness={0.95} roughness={0.2} />
        </mesh>
        {/* Daxili disk */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.004]}>
          <cylinderGeometry args={[0.21, 0.21, 0.01, 48]} />
          <meshStandardMaterial color={t.subdialColor} metalness={0.25} roughness={0.4} />
        </mesh>
        {/* Mini əqrəb */}
        <group ref={subHand2} position={[0, 0, 0.015]}>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.012, 0.16, 0.01]} />
            <meshStandardMaterial color={t.accentColor} metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* ---------------- 9. TARİX PƏNCƏRƏSİ (DATE APERTURE - SAAT 3) ---------------- */}
      <group position={[0.54, 0, 0.156]}>
        {/* Qızıl fasetli çərçivə */}
        <mesh>
          <boxGeometry args={[0.18, 0.15, 0.015]} />
          <meshStandardMaterial color={t.accentColor} metalness={0.95} roughness={0.2} />
        </mesh>
        {/* Ağ daxili pəncərə */}
        <mesh position={[0, 0, 0.008]}>
          <boxGeometry args={[0.13, 0.1, 0.01]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} />
        </mesh>
        {/* Tarix yazısı simulyasiyası (incə qara zolaqlar - "13") */}
        <mesh position={[-0.02, 0, 0.014]}>
          <boxGeometry args={[0.016, 0.06, 0.004]} />
          <meshStandardMaterial color="#14130f" roughness={0.8} />
        </mesh>
        <mesh position={[0.02, 0, 0.014]}>
          <boxGeometry args={[0.018, 0.06, 0.004]} />
          <meshStandardMaterial color="#14130f" roughness={0.8} />
        </mesh>
      </group>

      {/* ---------------- 10. SAAT 12 MARKASI VƏ LOGO ---------------- */}
      {/* 12-də ikiqat qızıl indeks */}
      <group position={[0, 0.74, 0.165]}>
        <mesh position={[-0.035, 0, 0]}>
          <boxGeometry args={[0.038, 0.18, 0.028]} />
          <meshStandardMaterial color={t.markerColor} metalness={0.95} roughness={0.16} />
        </mesh>
        <mesh position={[0.035, 0, 0]}>
          <boxGeometry args={[0.038, 0.18, 0.028]} />
          <meshStandardMaterial color={t.markerColor} metalness={0.95} roughness={0.16} />
        </mesh>
      </group>

      {/* "SAAT GALLERY" lüks emblem (saat 12-nin altında) */}
      <mesh position={[0, 0.44, 0.158]}>
        <boxGeometry args={[0.3, 0.04, 0.01]} />
        <meshStandardMaterial color={t.accentColor} metalness={0.95} roughness={0.15} />
      </mesh>
      <mesh position={[0, 0.38, 0.158]}>
        <boxGeometry args={[0.18, 0.02, 0.008]} />
        <meshStandardMaterial color={t.accentColor} metalness={0.9} roughness={0.2} opacity={0.8} transparent />
      </mesh>

      {/* ---------------- 11. TƏTBİQ OLUNMUŞ İNDEKSLƏR ---------------- */}
      {hourMarkers.map((angle, i) => {
        // 12 və 3 və 6 və 9 xüsusidir
        if (i === 0) return null; // 12 artıq qoyulub
        const r = 0.75;
        const major = i % 3 === 0;
        return (
          <group
            key={`marker-${i}`}
            position={[Math.sin(angle) * r, Math.cos(angle) * r, 0.165]}
            rotation={[0, 0, -angle]}
          >
            {/* Əsas qızıl prizma */}
            <mesh>
              <boxGeometry args={[major ? 0.052 : 0.036, major ? 0.17 : 0.13, 0.026]} />
              <meshStandardMaterial color={t.markerColor} metalness={0.95} roughness={0.18} />
            </mesh>
            {/* Ortasında fosforlu / Super-LumiNova incə ağ zolaq */}
            <mesh position={[0, 0, 0.014]}>
              <boxGeometry args={[major ? 0.02 : 0.014, major ? 0.12 : 0.09, 0.006]} />
              <meshStandardMaterial color="#f8fff2" roughness={0.2} />
            </mesh>
          </group>
        );
      })}

      {/* Dəqiqə nöqtələri (xarici halqa) */}
      {minuteDots.map((angle, idx) => {
        if (idx % 5 === 0) return null; // saat indeksləri yerində deyil
        const r = 0.88;
        return (
          <mesh
            key={`dot-${idx}`}
            position={[Math.sin(angle) * r, Math.cos(angle) * r, 0.156]}
          >
            <circleGeometry args={[0.008, 8]} />
            <meshStandardMaterial color={t.accentColor} metalness={0.6} roughness={0.4} />
          </mesh>
        );
      })}

      {/* ---------------- 12. ƏQRƏBLƏR (HAUTE HORLOGERIE HANDS) ---------------- */}
      {/* Saat əqrəbi (Fasetli Dauphine üslubu - Saat 10:10 mövqeyi) */}
      <group rotation={[0, 0, Math.PI / 5.2]} position={[0, 0, 0.185]}>
        {/* Əsas qılınc gövdəsi */}
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.065, 0.44, 0.024]} />
          <meshStandardMaterial color={t.handsColor} metalness={0.96} roughness={0.15} />
        </mesh>
        {/* İti ucluq */}
        <mesh position={[0, 0.47, 0]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.046, 0.046, 0.024]} />
          <meshStandardMaterial color={t.handsColor} metalness={0.96} roughness={0.15} />
        </mesh>
      </group>

      {/* Dəqiqə əqrəbi (Daha uzun, fasetli) */}
      <group rotation={[0, 0, -Math.PI / 3.4]} position={[0, 0, 0.202]}>
        <mesh position={[0, 0.32, 0]} castShadow>
          <boxGeometry args={[0.048, 0.64, 0.022]} />
          <meshStandardMaterial color={t.handsColor} metalness={0.96} roughness={0.15} />
        </mesh>
        <mesh position={[0, 0.66, 0]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.034, 0.034, 0.022]} />
          <meshStandardMaterial color={t.handsColor} metalness={0.96} roughness={0.15} />
        </mesh>
      </group>

      {/* Saniyə əqrəbi (Zərif incə sapfir/qızıl əqrəb, əks kütlə quyruğu ilə) */}
      <group ref={secondHand} position={[0, 0, 0.22]}>
        {/* Ön incə ox */}
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[0.014, 0.8, 0.012]} />
          <meshStandardMaterial color={t.secondHandColor} metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Ucluq fərqləndirici qırmızı/qızıl damla */}
        <mesh position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.02, 0.005, 0.07, 16]} />
          <meshStandardMaterial color={t.secondHandColor} metalness={0.95} roughness={0.15} />
        </mesh>
        {/* Arxa əks-ağırlıq (counterweight ring) */}
        <mesh position={[0, -0.16, 0]}>
          <torusGeometry args={[0.04, 0.01, 12, 32]} />
          <meshStandardMaterial color={t.secondHandColor} metalness={0.95} roughness={0.15} />
        </mesh>
      </group>

      {/* Mərkəzi cilalanmış pin və şapka */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.235]}>
        <cylinderGeometry args={[0.065, 0.065, 0.04, 32]} />
        <meshStandardMaterial color={t.handsColor} metalness={0.98} roughness={0.1} />
      </mesh>
      <mesh position={[0, 0, 0.258]}>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshStandardMaterial color={t.caseColor} metalness={0.98} roughness={0.1} />
      </mesh>

      {/* ---------------- 13. TAC VƏ QORUYUCULAR (CROWN & GUARDS) ---------------- */}
      {/* Sağ tərəfdə tac qoruyucuları */}
      <mesh position={[1.2, 0.16, 0]}>
        <boxGeometry args={[0.16, 0.14, 0.18]} />
        <meshStandardMaterial color={t.caseColor} metalness={t.caseMetalness} roughness={t.caseRoughness} />
      </mesh>
      <mesh position={[1.2, -0.16, 0]}>
        <boxGeometry args={[0.16, 0.14, 0.18]} />
        <meshStandardMaterial color={t.caseColor} metalness={t.caseMetalness} roughness={t.caseRoughness} />
      </mesh>

      {/* Yivli lüks tac (Knurled fluted crown) */}
      <group position={[1.34, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.13, 0.11, 0.16, 32]} />
          <meshStandardMaterial color={t.accentColor} metalness={0.98} roughness={0.18} />
        </mesh>
        {/* Tac başlığındakı cilalı qabartma */}
        <mesh position={[0, 0.09, 0]}>
          <sphereGeometry args={[0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={t.bezelColor} metalness={0.98} roughness={0.1} />
        </mesh>
      </group>

      {/* Xronoqraf düyməsi 1 (Saat 2 mövqeyi) */}
      <mesh position={[1.24, 0.54, 0]} rotation={[0, 0, Math.PI / 3]}>
        <cylinderGeometry args={[0.07, 0.07, 0.14, 24]} />
        <meshStandardMaterial color={t.accentColor} metalness={0.96} roughness={0.15} />
      </mesh>
      {/* Xronoqraf düyməsi 2 (Saat 4 mövqeyi) */}
      <mesh position={[1.24, -0.54, 0]} rotation={[0, 0, -Math.PI / 3]}>
        <cylinderGeometry args={[0.07, 0.07, 0.14, 24]} />
        <meshStandardMaterial color={t.accentColor} metalness={0.96} roughness={0.15} />
      </mesh>

      {/* ---------------- 14. ARXA QAPAĞIN ŞÜŞƏ SƏRGİSİ (EXHIBITION CASEBACK) ---------------- */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.15]}>
        <cylinderGeometry args={[0.98, 0.94, 0.06, 64]} />
        <meshStandardMaterial color={t.caseColor} metalness={0.92} roughness={0.3} />
      </mesh>
      {/* Arxa daxili qızıl rotor simulyasiyası */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.17]}>
        <cylinderGeometry args={[0.74, 0.74, 0.02, 48]} />
        <meshStandardMaterial color={t.accentColor} metalness={0.95} roughness={0.2} />
      </mesh>

      {/* ---------------- 15. SAPFİR ŞÜŞƏ (ANTI-REFLECTIVE SAPPHIRE CRYSTAL) ---------------- */}
      <mesh position={[0, 0, 0.22]}>
        <cylinderGeometry args={[0.98, 0.98, 0.02, 64]} />
        <meshPhysicalMaterial
          transparent
          opacity={0.18}
          roughness={0.05}
          transmission={0.88}
          thickness={0.5}
          ior={1.77}
          reflectivity={0.9}
          clearcoat={1}
          clearcoatRoughness={0.06}
          color="#d2ebff"
        />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------- 3D KƏTAN */

export default function Logo3D({
  progressRef,
  className,
  activeTheme = "royal-gold",
}: {
  progressRef: MutableRefObject<number>;
  className?: string;
  activeTheme?: WatchTheme;
}) {
  const useGltf = Boolean(showcaseConfig.modelUrl);

  // İnteraktiv siçanla sürüşdürmə (drag-to-rotate) vəziyyəti
  const [dragRotation, setDragRotation] = useState({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    function handlePointerMove(e: PointerEvent) {
      if (!isDragging.current) return;
      const deltaX = (e.clientX - lastMousePos.current.x) * 0.008;
      const deltaY = (e.clientY - lastMousePos.current.y) * 0.008;
      lastMousePos.current = { x: e.clientX, y: e.clientY };

      setDragRotation((prev) => ({
        x: Math.max(-0.6, Math.min(0.6, prev.x + deltaY)),
        y: prev.y + deltaX,
      }));
    }

    function handlePointerUp() {
      isDragging.current = false;
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  function onPointerDown(e: React.PointerEvent) {
    isDragging.current = true;
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  }

  return (
    <div
      className={`${className} cursor-grab active:cursor-grabbing select-none`}
      onPointerDown={onPointerDown}
      title="Saat modelini 360° araşdırmaq üçün siçanla tutub fırladın"
    >
      <Canvas
        camera={{ position: [0, 0, 4.4], fov: 34 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        shadows
      >
        {/* Studiya işıqlandırması — lüks metalları parıldadır */}
        <ambientLight intensity={0.85} />
        <hemisphereLight args={["#ffffff", "#d5cbba", 0.9]} />

        {/* Əsas studiya reflektoru */}
        <directionalLight
          position={[5, 7, 7]}
          intensity={2.8}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        {/* Arxa zərif kontur işığı (Rim light) */}
        <directionalLight position={[-6, 3, -4]} intensity={1.8} color="#f4e4c8" />
        {/* Yan soyuq polad parıltısı */}
        <directionalLight position={[-4, -3, 5]} intensity={1.2} color="#dbe5f0" />
        {/* Alt qızıl əks-sədası */}
        <directionalLight position={[0, -5, 3]} intensity={0.8} color="#e5c898" />

        {/* Fasetlərdə parıldayan nöqtəvi işıqlar */}
        <pointLight position={[1.8, 2.2, 2.8]} intensity={12} distance={9} color="#ffffff" />
        <pointLight position={[-2.2, -1.6, 2.4]} intensity={8} distance={8} color="#fef3dc" />

        <Suspense fallback={null}>
          {useGltf ? (
            <GltfModel progressRef={progressRef} />
          ) : (
            <MasterWatchGeometry
              progressRef={progressRef}
              themeKey={activeTheme}
              dragRotation={dragRotation}
            />
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
