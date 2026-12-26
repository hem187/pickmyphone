"use client";
import { useEffect, useRef } from "react";
import { Schematic } from "./Schematic";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;uniform float t;uniform float light;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float sheet(vec2 p){
  float w=n(p*.9+vec2(t*.035,-t*.02));
  float v=n(p*vec2(.7,1.3)+w*1.6-t*.025);
  return sin((p.x*.55+p.y*1.05+w*1.5+v*1.1)*5.2-t*.09);
}
void main(){
  vec2 u=gl_FragCoord.xy/r;vec2 p=vec2(u.x*r.x/r.y,u.y);
  float e=.012,s=sheet(p);
  vec2 g=vec2(sheet(p+vec2(e,0))-s,sheet(p+vec2(0,e))-s)/e;
  vec3 N=normalize(vec3(-g*.2,1.));
  float d=clamp(dot(N,normalize(vec3(-.55,.6,.55))),0.,1.);
  float rim=pow(d,7.),body=d*d;
  vec3 dark=vec3(.038)+vec3(.98,1.,.96)*(body*.075+rim*.2);
  vec3 pale=vec3(.8)+vec3(.15)*body+vec3(.05)*rim;
  vec3 col=mix(dark,pale,light);
  gl_FragColor=vec4(col+(h(gl_FragCoord.xy)-.5)*.008,1.);
}`;

/** Slow folds of light, like frosted plastic, with a faint drawing of phone parts behind every page. Drawn small and scaled up, at 24 frames a second, so it stays cheap. */
export function Aurora() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const gl = c?.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!c || !gl) return; // the CSS gradient underneath stays
    const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, "r"), uT = gl.getUniformLocation(prog, "t"), uL = gl.getUniformLocation(prog, "light");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, last = 0;
    const draw = (now: number) => {
      gl.uniform2f(uR, c.width, c.height); gl.uniform1f(uT, 20 + now / 1000); gl.uniform1f(uL, document.documentElement.dataset.theme === "light" ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => { raf = requestAnimationFrame(loop); if (now - last > 41) { last = now; draw(now); } };
    const start = () => { cancelAnimationFrame(raf); draw(performance.now()); if (!motion.matches && !document.hidden) raf = requestAnimationFrame(loop); };
    const size = () => { c.width = Math.max(1, Math.round(innerWidth / 2.5)); c.height = Math.max(1, Math.round(innerHeight / 2.5)); gl.viewport(0, 0, c.width, c.height); start(); };
    size(); c.style.opacity = "1";
    const theme = new MutationObserver(start);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", size); document.addEventListener("visibilitychange", start); motion.addEventListener("change", start);
    return () => { cancelAnimationFrame(raf); theme.disconnect(); window.removeEventListener("resize", size); document.removeEventListener("visibilitychange", start); motion.removeEventListener("change", start); };
  }, []);
  return <div aria-hidden="true" className="aurora fixed inset-0 -z-20"><canvas ref={ref} className="h-full w-full opacity-0 transition-opacity duration-700" /><Schematic /></div>;
}
