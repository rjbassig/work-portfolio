"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./saturn.module.css";

type SaturnQuality = "original" | "ultra";

function makePlanetTexture() {
  const width = 1024; const height = 512; const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d")!; const image = context.createImageData(width, height); const colors = [[67, 42, 27], [114, 75, 39], [181, 133, 69], [225, 190, 111], [245, 220, 151]];
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) { const latitude = y / height; const longitude = x / width * Math.PI * 2; const broadBands = Math.sin(latitude * 16 + Math.sin(longitude * 2 + latitude * 5) * 1.1) * .68; const fineBands = Math.sin(latitude * 43 + Math.sin(longitude * 5 - latitude * 7) * .55) * .23 + Math.sin(latitude * 89 + Math.sin(longitude * 3) * .4) * .07; const level = Math.max(0, Math.min(colors.length - 1.01, 2.25 + broadBands + fineBands + Math.sin(latitude * 6) * .34)); const lower = Math.floor(level); const mix = level - lower; const first = colors[lower]; const second = colors[Math.min(lower + 1, colors.length - 1)]; const shade = .89 + Math.sin(longitude * 3 + latitude * 10) * .04; const offset = (y * width + x) * 4; image.data[offset] = (first[0] + (second[0] - first[0]) * mix) * shade; image.data[offset + 1] = (first[1] + (second[1] - first[1]) * mix) * shade; image.data[offset + 2] = (first[2] + (second[2] - first[2]) * mix) * shade; image.data[offset + 3] = 255; }
  context.putImageData(image, 0, 0); const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; return texture;
}

function makeUltraPlanetTexture() {
  const mobile = window.matchMedia("(max-width: 800px)").matches; const width = mobile ? 1024 : 2048; const height = width / 2; const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d")!; const image = context.createImageData(width, height); const palette = [[55, 34, 22], [91, 57, 31], [132, 86, 44], [180, 128, 67], [218, 177, 104], [244, 219, 161]];
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) { const latitude = y / height; const longitude = x / width * Math.PI * 2; const broad = Math.sin(latitude * 13 + Math.sin(longitude * 2 + latitude * 7) * 1.3) * .7; const flowing = Math.sin(latitude * 35 + Math.sin(longitude * 5 - latitude * 14) * .72) * .24; const fine = Math.sin(latitude * 108 + Math.sin(longitude * 9 + latitude * 19) * .48) * .07; const turbulence = Math.sin(longitude * 3 + latitude * 23) * Math.sin(latitude * 51 - longitude) * .1; const stormLatitude = latitude - .54; const stormLongitude = Math.sin(longitude * 2 + latitude * 12); const storm = Math.exp(-(stormLatitude * stormLatitude * 520 + stormLongitude * stormLongitude * 3.8)) * .34; const level = Math.max(0, Math.min(palette.length - 1.01, 3.1 + broad + flowing + fine + turbulence - storm)); const lower = Math.floor(level); const blend = level - lower; const a = palette[lower]; const b = palette[Math.min(lower + 1, palette.length - 1)]; const illumination = .86 + Math.sin(longitude * 2 + latitude * 8) * .045 + Math.sin(longitude * 7 - latitude * 3) * .018; const offset = (y * width + x) * 4; image.data[offset] = (a[0] + (b[0] - a[0]) * blend) * illumination; image.data[offset + 1] = (a[1] + (b[1] - a[1]) * blend) * illumination; image.data[offset + 2] = (a[2] + (b[2] - a[2]) * blend) * illumination; image.data[offset + 3] = 255; }
  context.putImageData(image, 0, 0); const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = mobile ? 4 : 8; return texture;
}

function OriginalPlanet() { const texture = useMemo(makePlanetTexture, []); return <><mesh><sphereGeometry args={[1, 112, 112]} /><meshStandardMaterial map={texture} bumpMap={texture} bumpScale={.045} roughness={.78} metalness={.02} /></mesh><mesh scale={1.022}><sphereGeometry args={[1, 112, 112]} /><meshBasicMaterial color="#f1d599" transparent opacity={.075} side={THREE.BackSide} /></mesh></>; }
function UltraPlanet() { const texture = useMemo(makeUltraPlanetTexture, []); const mobile = window.matchMedia("(max-width: 800px)").matches; return <><mesh><sphereGeometry args={[1, mobile ? 128 : 192, mobile ? 96 : 144]} /><meshPhysicalMaterial map={texture} bumpMap={texture} bumpScale={.032} roughness={.7} metalness={.015} clearcoat={.08} clearcoatRoughness={.62} /></mesh><mesh scale={1.026}><sphereGeometry args={[1, mobile ? 128 : 192, mobile ? 96 : 144]} /><meshBasicMaterial color="#ffe6ac" transparent opacity={.055} side={THREE.BackSide} /></mesh></>; }

function OriginalRings() { const ringMaterial = { transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: .62, metalness: .04 }; return <group rotation={[Math.PI / 2, 0, 0]}><mesh><ringGeometry args={[1.3, 1.46, 192]} /><meshStandardMaterial {...ringMaterial} color="#80603c" opacity={.3} /></mesh><mesh><ringGeometry args={[1.49, 1.73, 256]} /><meshStandardMaterial {...ringMaterial} color="#e4c98e" opacity={.6} /></mesh><mesh><ringGeometry args={[1.79, 1.91, 256]} /><meshStandardMaterial {...ringMaterial} color="#805d38" opacity={.16} /></mesh><mesh><ringGeometry args={[1.96, 2.12, 256]} /><meshStandardMaterial {...ringMaterial} color="#d7b878" opacity={.44} /></mesh><mesh><ringGeometry args={[2.16, 2.32, 256]} /><meshStandardMaterial {...ringMaterial} color="#f0d9a5" opacity={.25} /></mesh></group>; }

function UltraRings() {
  const mobile = window.matchMedia("(max-width: 800px)").matches;
  const material = useMemo(() => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: "varying float vRadius; varying float vAngle; void main(){ vRadius=length(position.xy); vAngle=atan(position.y,position.x); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }", fragmentShader: "varying float vRadius; varying float vAngle; void main(){ float edge=smoothstep(1.30,1.34,vRadius)*(1.0-smoothstep(2.27,2.32,vRadius)); float fine=.5+.5*sin(vRadius*760.0+sin(vAngle*11.0)*2.0); float grain=.5+.5*sin(vRadius*243.0+sin(vAngle*5.0)*1.7); float wave=.5+.5*sin(vRadius*71.0+sin(vAngle*3.0)); float density=mix(.18,.94,fine*.58+grain*.27+wave*.15); float cassini=1.0-smoothstep(.008,.026,abs(vRadius-1.78)); float division=1.0-smoothstep(.005,.018,abs(vRadius-1.94)); density*=mix(1.0,.12,cassini); density*=mix(1.0,.38,division); vec3 bronze=vec3(.19,.12,.07); vec3 gold=vec3(.84,.68,.39); vec3 silver=vec3(.80,.76,.63); vec3 color=mix(bronze,gold,smoothstep(1.31,2.17,vRadius)); color=mix(color,silver,(fine*wave)*.23); float alpha=edge*density*(.28+.42*wave); gl_FragColor=vec4(color,alpha); }" }), []);
  useEffect(() => () => material.dispose(), [material]);
  return <group rotation={[Math.PI / 2, 0, 0]}><mesh material={material}><ringGeometry args={[1.3, 2.32, mobile ? 256 : 512, mobile ? 96 : 192]} /></mesh></group>;
}

function SaturnModel({ reducedMotion, cinematic, autoRotate, quality }: { reducedMotion: boolean; cinematic: boolean; autoRotate: boolean; quality: SaturnQuality }) {
  const floatingSystem = useRef<THREE.Group>(null); const system = useRef<THREE.Group>(null); const tilt = useRef<THREE.Group>(null); const planetSpin = useRef<THREE.Group>(null);
  useFrame((state, delta) => { if (reducedMotion || !floatingSystem.current || !system.current || !tilt.current || !planetSpin.current) return; const time = state.clock.getElapsedTime(); if (cinematic) {
    const growth = time < 0.5 ? time / 0.5 : Math.min((time - 0.5) / 1.7, 1);
    const originalScale = time < 0.5 ? .82 + growth * .13 : time < 2.2 ? .95 + (1.95 - .95) * (1 - (1 - growth) * (1 - growth)) : 1.95 + (10 - 1.95) * Math.pow(Math.min((time - 2.2) / 1, 1), 3);
    const mobile = state.size.width <= 800;
    const camera = state.camera as THREE.PerspectiveCamera;
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.length();
    const planetLimit = Math.min(halfHeight * camera.aspect, halfHeight) * .94 / 1.026;
    const mobileIntroScale = Math.min(originalScale * .9, planetLimit);
    const transitionStart = Math.min(1.95 * .9, planetLimit);
    const diagonalCoverage = Math.hypot(halfHeight * camera.aspect, halfHeight) * 1.04 / 1.026;
    const transitionEnd = Math.max(10, diagonalCoverage);
    const transitionProgress = Math.pow(Math.min(Math.max((time - 2.2) / 1, 0), 1), 3);
    const mobileScale = time < 2.2 ? mobileIntroScale : transitionStart + (transitionEnd - transitionStart) * transitionProgress;
    const scale = mobile ? mobileScale : originalScale;
    const acceleration = Math.min((time - 2.2) / 1, 1); const speed = time < .5 ? .45 : time < 2.2 ? .7 + growth * 3.8 : 4.5 + acceleration * acceleration * 22; const tiltProgress = time < 2.2 ? Math.min(time / 2.2, 1) : 1 + acceleration * acceleration * .18;
    const floatingFade = time < 2.2 ? 1 : Math.max(0, 1 - (time - 2.2) / .28);
    const floatingAmplitude = halfHeight * 2 / state.size.height * 9;
    floatingSystem.current.position.y = mobile ? Math.sin(time * Math.PI * 2 / 3.5) * floatingAmplitude * floatingFade : 0;
    system.current.scale.setScalar(scale); planetSpin.current.rotateY(delta * speed); tilt.current.rotation.x = .16; tilt.current.rotation.z = .24 * tiltProgress; return;
  } floatingSystem.current.position.y = 0; if (autoRotate) planetSpin.current.rotateY(delta * .12); });
  return <group ref={floatingSystem}><group ref={system}><group ref={tilt} rotation={[.16, 0, 0]}><group ref={planetSpin}>{quality === "ultra" ? <UltraPlanet /> : <OriginalPlanet />}</group>{quality === "ultra" ? <UltraRings /> : <OriginalRings />}</group></group></group>;
}

function Scene({ reducedMotion, interactive, cinematic, autoRotate, quality, onReady }: { reducedMotion: boolean; interactive: boolean; cinematic: boolean; autoRotate: boolean; quality: SaturnQuality; onReady: () => void }) {
  const [compact, setCompact] = useState(false);
  useEffect(() => { const media = window.matchMedia("(max-width: 800px)"); const update = () => setCompact(media.matches); update(); media.addEventListener("change", update); return () => media.removeEventListener("change", update); }, []);
  return <Canvas className={styles.canvas} camera={{ position: cinematic ? [0, 0, 8] : compact ? [0, 1.25, 8] : [0, 1.25, 5.9], fov: cinematic ? 45 : 48, near: .01, far: 100 }} dpr={compact ? [1, 1.25] : quality === "ultra" ? [1, 2] : [1, 1.5]} gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }} onCreated={({ gl }) => { gl.setClearColor(0x000000, 0); requestAnimationFrame(onReady); }}><hemisphereLight color="#fff1c9" groundColor="#1a1009" intensity={.5} /><ambientLight intensity={.28} /><directionalLight position={[3, 3, 4]} intensity={2.35} color="#ffe4ae" /><pointLight position={[-3, -1, 1]} intensity={.38} color="#b9824b" /><SaturnModel reducedMotion={reducedMotion} cinematic={cinematic} autoRotate={autoRotate} quality={quality} />{interactive && <OrbitControls enableRotate enablePan={false} enableZoom={false} enableDamping dampingFactor={.075} autoRotate={autoRotate && !reducedMotion} autoRotateSpeed={.22} minPolarAngle={.18} maxPolarAngle={Math.PI - .18} target={[0, 0, 0]} />}</Canvas>;
}

export function Saturn({ className = "", interactive = true, cinematic = false, autoRotate = true, revealImmediately = false }: { className?: string; interactive?: boolean; cinematic?: boolean; autoRotate?: boolean; revealImmediately?: boolean }) {
  const [webgl, setWebgl] = useState<boolean | null>(null); const [ready, setReady] = useState(false); const [reducedMotion, setReducedMotion] = useState(false); const [quality, setQuality] = useState<SaturnQuality>("original");
  useEffect(() => { const media = window.matchMedia("(prefers-reduced-motion: reduce)"); const update = () => setReducedMotion(media.matches); update(); media.addEventListener("change", update); const canvas = document.createElement("canvas"); setWebgl(Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"))); const comparisonEnabled = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_SATURN_COMPARE === "true"; if (comparisonEnabled) setQuality(new URLSearchParams(window.location.search).get("saturn") === "ultra" ? "ultra" : "original"); return () => media.removeEventListener("change", update); }, []);
  return <div className={`${styles.shell} ${ready ? styles.ready : ""} ${revealImmediately ? styles.instant : ""} ${className}`} aria-label={interactive ? "Interactive 3D Saturn. Drag horizontally or vertically to orbit around the planet." : "Saturn animation"}>{webgl && <Scene reducedMotion={reducedMotion} interactive={interactive} cinematic={cinematic} autoRotate={autoRotate} quality={quality} onReady={() => setReady(true)} />}</div>;
}
