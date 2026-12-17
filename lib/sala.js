import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

/**
 * Sala 3D dirigida por el scroll.
 * Cada sección con data-s="N" es un capítulo. S = N + avance dentro del capítulo.
 *   0 portada · 1 Salas (plano, armado, aire, riego) · 2 Cultivo (crecen las plantas)
 *   3 Laboratorio (escáner) · 4 Extracciones · 4.5 Formación (al final se apaga: linterna verde)
 *   6 Quiénes somos (sigue la noche) · 7 Planes · 8 Contacto (vuelve la luz)
 * Los umbrales ss(desde, hasta, S) de frame() marcan cuándo pasa cada cosa; K es el recorrido de la cámara.
 * @returns {() => void} función de limpieza
 */
export function initSala() {
  const ss = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let seed = 12;
  const rnd = (a = 0, b = 1) => {
    seed = (seed * 16807) % 2147483647;
    return a + ((b - a) * seed) / 2147483647;
  };
  const ac = new AbortController(),
    { signal } = ac;
  let stop = () => {};
  const $ = (q) => document.querySelector(q),
    $$ = (q) => [...document.querySelectorAll(q)];

  /* ---------- scroll: en qué capítulo estamos ---------- */
  const secs = $$("[data-s]"),
    words = $$("[data-kin]"),
    items = $$(".ch li");
  function readScroll() {
    const mid = innerHeight * 0.5;
    let s = 0;
    for (const el of secs) {
      const r = el.getBoundingClientRect();
      if (r.top <= mid) s = +el.dataset.s + Math.min(0.9999, (mid - r.top) / r.height) * +(el.dataset.tramo || 1);
    }
    return s;
  }
  function type(s) {
    for (const w of words) {
      const r = w.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      const k = still.matches ? 1 : ss(innerHeight * 1.02, innerHeight * 0.12, w.getBoundingClientRect().top);
      w.style.fontStretch = (62 + 63 * k).toFixed(1) + "%";
    }
    const mid = innerHeight * 0.5;
    for (const li of items) {
      const r = li.closest(".ch").getBoundingClientRect(),
        t = (mid - r.top) / r.height,
        n = +li.dataset.n,
        on = t >= 0 && t < 1 && (still.matches || Math.min(+li.dataset.of - 1, Math.floor(t * +li.dataset.of)) === n);
      li.classList.toggle("on", on);
    }
  }

  /* ---------- botón de luz ---------- */
  let force = null,
    autoNight = false;
  const sw = $("#luz");
  const isNight = () => force ?? autoNight;
  const label = () => {
    sw.textContent = isNight() ? "Prender luces" : "Apagar luces";
    sw.setAttribute("aria-pressed", isNight());
  };
  sw.onclick = () => {
    force = !isNight();
    label();
    kick();
  };

  let kick = () => {};
  try {
    start();
  } catch (e) {
    console.warn(e);
    document.documentElement.classList.add("nogl");
    sw.hidden = true;
    const f = () => type(readScroll());
    addEventListener("scroll", f, { passive: true, signal });
    addEventListener("resize", f, { signal });
    f();
  }

  function start() {
    const canvas = $("#sala"),
      small = Math.min(innerWidth, innerHeight) < 600;
    const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    R.outputColorSpace = T.LinearSRGBColorSpace;
    T.ColorManagement.enabled = false;
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(52, 1, 0.05, 60);
    scene.background = new T.Color(0x050006);

    const U = {
      uT: { value: 0 },
      uOn: { value: 0 },
      uWave: { value: 0 },
      uGrow: { value: 1 },
      uBloom: { value: 1 },
      uPlan: { value: 0 },
      uDraw: { value: 1 },
      uLamp: { value: new T.Vector3(0, 1, -5) },
      uGreen: { value: 0 },
      uScan: { value: -99 },
      uScanOn: { value: 0 },
      uDrip: { value: 0 },
      uAir: { value: 0 },
    };
    const LIT = `
      uniform float uT,uOn,uWave,uPlan,uDraw,uGreen,uScan,uScanOn,uDrip,uAir; uniform vec3 uLamp;
      vec3 ramp(float v){ v=clamp(v,0.,1.); vec3 a=vec3(.02,0.,.028),b=vec3(.19,.025,.25),c=vec3(.84,.13,.56),d=vec3(1.,.42,.74),e=vec3(1.,.9,.97);
        return v<.25?mix(a,b,v*4.):v<.52?mix(b,c,(v-.25)/.27):v<.78?mix(c,d,(v-.52)/.26):mix(d,e,(v-.78)/.22); }
      vec3 lit(float sh, vec3 w, float dist){
        float on=uOn*smoothstep(0.,2.5,uWave+w.z+26.>0.? uWave-(-w.z):0.);
        vec3 c=ramp(sh*on);
        float fog=1.-exp(-dist*dist*.0032); c=mix(c,ramp(.6*on),fog*.8*on);
        c+=vec3(.028,.012,.06)*sh*(1.-on);
        float d=distance(w,uLamp); c+=vec3(.10,1.,.42)*sh*uGreen*(1.5*exp(-d*d*.62)+.16*exp(-d*.55));
        float b=abs(w.z-uScan); c+=vec3(.35,1.,.6)*uScanOn*(exp(-b*b*160.)*1.3+.28*exp(-b*3.)*sh);
        return c; }`;
    const mat = (vs, fs, o = {}) =>
      new T.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: LIT + fs, side: T.DoubleSide, ...o });
    const WV =
      "varying vec3 w; varying vec2 vUv; varying vec3 nn; varying float vd; void main(){ vUv=uv; mat4 m=modelMatrix; \n#ifdef USE_INSTANCING\n m=m*instanceMatrix;\n#endif\n vec4 p=m*vec4(position,1.); w=p.xyz; nn=normalize(mat3(m)*normal); vec4 v=viewMatrix*p; vd=length(v.xyz); gl_Position=projectionMatrix*v; }";
    const WF = "varying vec3 w; varying vec2 vUv; varying vec3 nn; varying float vd;";

    /* cuarto */
    const X = 3.4,
      Y = 3.1,
      Z0 = 3.4,
      Z1 = -26,
      L = Z0 - Z1;
    const wall = mat(
      WV,
      WF +
        `
      uniform float uK; float line(float v,float k){ float f=fract(v); f=min(f,1.-f); return 1.-smoothstep(0.,k*fwidth(v),f); }
      void main(){ float h=w.y/3.1; float sh;
        if(abs(nn.y)>.5) sh = w.y>1.5 ? .2+.1*sin(w.z*3.9) : .3+.16*exp(-w.x*w.x*2.);
        else if(abs(nn.z)>.5) sh=.62; else sh=.22+.34*smoothstep(.25,.82,h)*(.72+.28*sin(w.z*3.92));
        sh*=.96+.04*line(abs(nn.x)>.5?w.z/1.2:w.x/1.2,1.);
        vec3 c=lit(sh,w,vd)*(1.-uPlan*.93);
        vec2 g=abs(nn.x)>.5?w.zy:(abs(nn.z)>.5?w.xy:w.xz);
        float fine=max(line(g.x*2.,1.1),line(g.y*2.,1.1))*.13, bold=max(line(g.x*.5,1.5),line(g.y*.5,1.5))*.55;
        float r=smoothstep(-.6,.6,uDraw*32.-(3.4-w.z));
        c+=vec3(1.,.36,.72)*(fine+bold)*uPlan*r*exp(-vd*.085);
        gl_FragColor=vec4(c,1.); }`,
    );
    const plane = (a, b, p, r) => {
      const m = new T.Mesh(new T.PlaneGeometry(a, b), wall);
      m.position.set(...p);
      m.rotation.set(...r);
      scene.add(m);
    };
    const zc = (Z0 + Z1) / 2,
      q = Math.PI / 2;
    plane(2 * X, L, [0, 0, zc], [-q, 0, 0]);
    plane(2 * X, L, [0, Y, zc], [q, 0, 0]);
    plane(L, Y, [-X, Y / 2, zc], [0, q, 0]);
    plane(L, Y, [X, Y / 2, zc], [0, -q, 0]);
    plane(2 * X, Y, [0, Y / 2, Z1], [0, 0, 0]);

    /* piezas sólidas */
    const solid = mat(WV, WF + "void main(){ float s=nn.y>.5?.5:nn.y<-.5?.1:.24; gl_FragColor=vec4(lit(s,w,vd),1.); }");
    const box = new T.BoxGeometry(1, 1, 1),
      inst = (n, m) => {
        const i = new T.InstancedMesh(box, m, n);
        i.frustumCulled = false;
        scene.add(i);
        return i;
      };
    const M = new T.Matrix4(),
      QI = new T.Quaternion(),
      V = new T.Vector3(),
      SC = new T.Vector3();
    const put = (im, i, x, y, z, a, b, c) => im.setMatrixAt(i, M.compose(V.set(x, y, z), QI, SC.set(a, b, c)));
    const BX = 1.85,
      BW = 2.3,
      SEG = 7,
      SL = 3.5,
      TOP = 0.72;
    const bench = inst(SEG * 2 * 6, solid);
    const FN = 15,
      FZ = 1.65,
      lamps = [];
    for (let i = 0; i < FN; i++) for (const sx of [-1, 1]) lamps.push([sx * BX, 0.6 - i * FZ, i, rnd()]);
    const bars = inst(lamps.length * 6, new T.MeshBasicMaterial()),
      rails = inst(lamps.length * 2, solid),
      C = new T.Color();
    for (let i = 0; i < lamps.length * 6; i++) bars.setColorAt(i, C.set(0));

    /* plano: contornos */
    const pts = [],
      edge = (x, y, z, a, b, c) => {
        const x0 = x - a / 2,
          x1 = x + a / 2,
          y0 = y - b / 2,
          y1 = y + b / 2,
          z0 = z - c / 2,
          z1 = z + c / 2;
        for (const [p, r] of [
          [
            [x0, y0, z0],
            [x1, y0, z0],
          ],
          [
            [x0, y0, z1],
            [x1, y0, z1],
          ],
          [
            [x0, y1, z0],
            [x1, y1, z0],
          ],
          [
            [x0, y1, z1],
            [x1, y1, z1],
          ],
          [
            [x0, y0, z0],
            [x0, y1, z0],
          ],
          [
            [x1, y0, z0],
            [x1, y1, z0],
          ],
          [
            [x0, y0, z1],
            [x0, y1, z1],
          ],
          [
            [x1, y0, z1],
            [x1, y1, z1],
          ],
          [
            [x0, y0, z0],
            [x0, y0, z1],
          ],
          [
            [x1, y0, z0],
            [x1, y0, z1],
          ],
          [
            [x0, y1, z0],
            [x0, y1, z1],
          ],
          [
            [x1, y1, z0],
            [x1, y1, z1],
          ],
        ])
          pts.push(...p, ...r);
      };
    for (let i = 0; i < SEG; i++) for (const sx of [-1, 1]) edge(sx * BX, TOP / 2, 0.1 - i * SL, BW, TOP, SL - 0.12);
    for (const [x, z] of lamps) edge(x, 2.5, z, 2.1, 0.06, 1.15);
    const lg = new T.BufferGeometry();
    lg.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    const blue = new T.LineSegments(
      lg,
      new T.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          "varying float z,d; void main(){ z=position.z; vec4 v=modelViewMatrix*vec4(position,1.); d=length(v.xyz); gl_Position=projectionMatrix*v; }",
        fragmentShader:
          "uniform float uPlan,uDraw; varying float z,d; void main(){ float r=smoothstep(-.4,.4,uDraw*32.-(5.-z)); gl_FragColor=vec4(vec3(1.,.72,.9)*uPlan*r*exp(-d*.07)*1.1,1.); }",
      }),
    );
    scene.add(blue);

    /* hojas */
    const tri = [];
    for (let k = -3; k <= 3; k++) {
      const a = k * 0.43,
        l = 1 - 0.12 * Math.abs(k),
        wd = l * 0.115,
        d = [Math.sin(a), Math.cos(a)],
        n = [d[1], -d[0]];
      const P = (u, v, z) => [d[0] * l * u + n[0] * wd * v, d[1] * l * u + n[1] * wd * v, z - 0.12 * u * u];
      const A = P(0, 0, 0),
        B = P(0.45, 1, -0.035),
        D = P(0.45, -1, -0.035),
        E2 = P(1, 0, 0),
        F = P(0.45, 0, 0.03);
      tri.push(...A, ...B, ...F, ...B, ...E2, ...F, ...E2, ...D, ...F, ...D, ...A, ...F);
    }
    const petal = [0, 0, 0, 0.16, 0.4, 0.05, 0, 1, 0, 0, 0, 0, 0, 1, 0, -0.16, 0.4, 0.05];
    const plants = [];
    const dz = small ? 0.78 : 0.6;
    for (let z = 1.5; z > -24; z -= dz)
      for (const sx of [-1, 1])
        for (let k = 0; k < 4; k++)
          plants.push([sx * BX - 0.84 + k * 0.56 + rnd(-0.06, 0.06), z + rnd(-0.09, 0.09), rnd(), rnd(0.8, 1.1)]);
    function foliage(verts, per, make, cola) {
      const g = new T.InstancedBufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      g.computeVertexNormals();
      const a = [],
        b = [];
      for (const p of plants)
        for (let i = 0; i < per; i++) {
          const m = make(i / per, i);
          a.push(p[0], p[1], p[2], p[3]);
          b.push(...m);
        }
      g.setAttribute("aP", new T.InstancedBufferAttribute(new Float32Array(a), 4));
      g.setAttribute("aL", new T.InstancedBufferAttribute(new Float32Array(b), 4));
      g.instanceCount = plants.length * per;
      const m = new T.Mesh(
        g,
        mat(
          `attribute vec4 aP,aL; uniform float uT,uGrow,uBloom; varying vec3 w; varying float vs,vd;
        void main(){ float g=clamp(uGrow*1.4-aP.z*.4,0.,1.), bl=clamp(uBloom*1.4-aP.z*.4,0.,1.); float H=mix(.05,1.02*aP.w,g);
          float h=aL.x, ap=smoothstep(h*.72,h*.72+.22,g+.03);
          float sz=aL.w*mix(.35,1.,g)*ap; ${cola ? "sz*=bl;" : ""}
          vec3 p=position*sz, n=normal; float c=cos(aL.z),s=sin(aL.z); p.yz=mat2(c,s,-s,c)*p.yz; n.yz=mat2(c,s,-s,c)*n.yz;
          float off=${cola ? ".028*(1.-.6*fract(h*7.))" : "(.05+.2*(1.-h))*g"}; p.z+=off; c=cos(aL.y);s=sin(aL.y); p.xz=mat2(c,s,-s,c)*p.xz; n.xz=mat2(c,s,-s,c)*n.xz;
          vec3 b=vec3(aP.x,${TOP.toFixed(2)}+.04,aP.y); b.y+=h*H; ${cola ? "b.y+=.1*H*bl*(h-.75)*4.;" : ""}
          float sw=sin(uT*1.5+aP.x*2.+aP.y*1.4)*.025+sin(uT*3.1+aL.y*3.+aP.y)*.01; b.x+=sw*h*h*1.6; w=b+p;
          vs=(.1+.62*pow(h,1.5))*(.62+.5*abs(n.y))*(.85+.3*aP.z)${cola ? "*1.28+.06" : ""};
          vec4 v=viewMatrix*vec4(w,1.); vd=length(v.xyz); gl_Position=projectionMatrix*v; }`,
          "varying vec3 w; varying float vs,vd; void main(){ gl_FragColor=vec4(lit(vs,w,vd),1.); }",
        ),
      );
      m.frustumCulled = false;
      scene.add(m);
    }
    const per = small ? 30 : 44;
    foliage(
      tri,
      per,
      (f, i) => [
        0.12 + 0.88 * Math.pow(f, 0.75),
        i * 2.4 + rnd(-0.3, 0.3),
        rnd(0.75, 1.5) + (1 - f) * 0.25,
        (0.3 - 0.13 * f) * rnd(0.85, 1.15),
      ],
      false,
    );
    foliage(
      petal,
      small ? 26 : 44,
      (f, i) => [0.74 + 0.26 * f, i * 2.4, rnd(0.35, 0.95) * (1.15 - f * 0.7), rnd(0.075, 0.115) * (1.12 - 0.45 * f)],
      true,
    );

    /* aire, riego, polvo, escáner */
    const duct = new T.Mesh(
      new T.CylinderGeometry(0.19, 0.19, L, 18, 1, true),
      mat(
        WV,
        WF +
          "void main(){ float s=(.2+.4*max(0.,-nn.y)+.12*abs(nn.x))*(1.+.3*sin(w.z*24.)*exp(-vd*.22)); gl_FragColor=vec4(lit(s,w,vd),1.); }",
      ),
    );
    duct.rotation.x = q;
    scene.add(duct);
    const pipe = inst(
      4,
      mat(
        WV,
        WF +
          "void main(){ float p=fract(w.z*.42+uT*.55+floor(w.x*2.)*.37); float k=pow(p,9.); gl_FragColor=vec4(lit(.2,w,vd)+vec3(.35,1.,.6)*k*uDrip*1.5+vec3(.05,.2,.1)*uDrip,1.); }",
      ),
    );
    const DN = small ? 260 : 700,
      dp = new Float32Array(DN * 3),
      dr = new Float32Array(DN);
    for (let i = 0; i < DN; i++) {
      dp.set([rnd(-3.2, 3.2), rnd(0.2, 3), rnd(-24, 3)], i * 3);
      dr[i] = rnd();
    }
    const dg = new T.BufferGeometry();
    dg.setAttribute("position", new T.BufferAttribute(dp, 3));
    dg.setAttribute("r", new T.BufferAttribute(dr, 1));
    const dust = new T.Points(
      dg,
      new T.ShaderMaterial({
        uniforms: { ...U, uPx: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          "attribute float r; uniform float uT,uAir,uPx; varying float a; varying vec3 w; void main(){ vec3 p=position; p.z=mod(p.z+uT*(.12+uAir*2.6)*(.6+r)+24.,27.)-24.; p.x+=sin(uT*.3+r*30.)*.2; p.y+=sin(uT*.4+r*50.)*.15; w=p; vec4 v=viewMatrix*vec4(p,1.); a=(.25+.75*r)*smoothstep(.3,1.5,-v.z); gl_PointSize=uPx*(1.6+2.6*r)*(1.+uAir)*3./max(.8,-v.z); gl_Position=projectionMatrix*v; }",
        fragmentShader:
          "uniform float uOn,uAir,uGreen; uniform vec3 uLamp; varying float a; varying vec3 w; void main(){ float d=length(gl_PointCoord-.5); float g=uGreen*exp(-distance(w,uLamp)*.8); gl_FragColor=vec4((vec3(1.,.7,.9)*uOn*(.35+uAir*.6)+vec3(.3,1.,.6)*g)*a*smoothstep(.5,.1,d),1.); }",
      }),
    );
    dust.frustumCulled = false;
    scene.add(dust);
    const scan = new T.Mesh(
      new T.PlaneGeometry(2 * X, Y),
      new T.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        vertexShader:
          "varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader:
          "uniform float uScanOn; varying vec2 u; void main(){ vec2 g=abs(fract(u*vec2(34.,15.5))-.5); float l=smoothstep(.47,.5,max(g.x,g.y)); gl_FragColor=vec4(vec3(.3,1.,.58)*(l*.2+.025)*uScanOn,1.); }",
      }),
    );
    scene.add(scan);

    /* cámara: posición, mirada */
    const K = [
      [0, [0, 1.72, 3.1], [0, 1.5, -8]],
      [0.9, [-0.7, 2.35, 3.2], [0.2, 0.95, -5]],
      [1.3, [-0.5, 2.2, 3.1], [0.2, 1, -5]],
      [1.7, [0, 1.75, 1.6], [0, 1.65, -8]],
      [2, [0, 1.6, 0.6], [0.3, 1.2, -7]],
      [2.5, [-0.15, 1.45, -2.4], [1.1, 1.15, -8]],
      [3, [-0.5, 1.62, -6], [1.7, 1.2, -9]],
      [3.5, [-0.6, 1.6, -7.2], [1.9, 1.2, -9.6]],
      [4, [-0.2, 2, -9], [0.4, 1.2, -15]],
      [4.6, [0, 2.35, -10.5], [0, 1.2, -18]],
      [5, [0, 1.72, -11], [0, 1.45, -18]],
      [5.6, [0.2, 1.6, -12.5], [-0.6, 1.35, -18]],
      [6.5, [0.5, 1.75, -13.5], [1.6, 1.3, -17]],
      [7.5, [0, 1.9, -13], [0, 1.6, -20]],
      [8, [0, 1.85, -13], [0, 1.65, -22]],
      [9, [0, 2, -12], [0, 1.6, -22]],
    ];
    const P = new T.Vector3(),
      Q = new T.Vector3(),
      tmp = new T.Vector3(),
      ray = new T.Vector3();
    function path(s) {
      let i = 0;
      while (i < K.length - 2 && K[i + 1][0] < s) i++;
      const a = K[i],
        b = K[i + 1],
        t = ss(a[0], b[0], s);
      P.fromArray(a[1]).lerp(tmp.fromArray(b[1]), t);
      Q.fromArray(a[2]).lerp(tmp.fromArray(b[2]), t);
    }

    const comp = new EffectComposer(R);
    comp.addPass(new RenderPass(scene, cam));
    const bloom = new UnrealBloomPass(new T.Vector2(256, 256), 0.38, 0.5, 0.78);
    comp.addPass(bloom);
    let W,
      H,
      dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
    function size() {
      W = innerWidth;
      H = innerHeight;
      R.setPixelRatio(dpr);
      R.setSize(W, H, false);
      comp.setPixelRatio(dpr);
      comp.setSize(W, H);
      cam.aspect = W / H;
      cam.fov = W < H ? 66 : 52;
      if (W > 860) cam.setViewOffset(W, H, -W * 0.15, 0, W, H);
      else cam.setViewOffset(W, H, 0, H * 0.16, W, H);
      dust.material.uniforms.uPx.value = dpr;
      cam.updateProjectionMatrix();
      kick();
    }

    const ptr = { x: 0.35, y: 0.05, tx: 0.35, ty: 0.05, used: false };
    addEventListener(
      "pointermove",
      (e) => {
        ptr.tx = (e.clientX / innerWidth) * 2 - 1;
        ptr.ty = 1 - (e.clientY / innerHeight) * 2;
        ptr.used = true;
      },
      { passive: true, signal },
    );

    let S = readScroll(),
      night = 0,
      t0 = performance.now(),
      last = t0,
      slow = 0,
      frames = 0,
      raf = 0;
    function frame(now) {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const calm = still.matches,
        T1 = (now - t0) / 1000;
      const raw = readScroll(),
        goal = calm ? Math.floor(raw) + [0.1, 0.8, 0.97, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5][Math.floor(raw)] : raw;
      S = calm ? goal : S + (goal - S) * (1 - Math.exp(-dt * 7));
      type(raw);
      const an = S > 4.9 && S < 7.93;
      if (an !== autoNight) {
        autoNight = an;
        force = null;
        label();
      }
      night = calm ? +isNight() : night + (+isNight() - night) * (1 - Math.exp(-dt * 5));
      const tt = calm ? 0 : T1;
      const out = ss(0.5, 0.92, S),
        back = ss(1.24, 1.5, S),
        gear = S < 1.1 ? 1 - out : back;
      U.uT.value = tt;
      U.uPlan.value = ss(0.5, 0.85, S) * (1 - ss(1.34, 1.58, S));
      U.uDraw.value = S < 1.2 ? ss(0.5, 1.12, S) : 1;
      U.uGrow.value = S < 1.2 ? 1 - ss(0.22, 0.75, S) : 0.16 * ss(1.9, 2.02, S) + 0.84 * ss(2.12, 2.8, S);
      U.uBloom.value = S < 1.2 ? 1 - ss(0.1, 0.5, S) : ss(2.6, 3, S);
      const on = S < 1.1 ? 1 - ss(0.42, 0.8, S) : ss(1.36, 1.58, S);
      U.uOn.value = on * (1 - night);
      U.uGreen.value = night;
      U.uWave.value = calm ? 60 : T1 * 17 - 1.5;
      U.uAir.value = calm ? 0 : ss(1.5, 1.6, S) * (1 - ss(1.74, 1.9, S));
      U.uDrip.value = ss(1.74, 1.84, S) * (1 - ss(2.8, 3, S)) * (1 - night);
      U.uScanOn.value = ss(3.02, 3.12, S) * (1 - ss(3.86, 3.99, S)) * (1 - night * 0.6);
      U.uScan.value = -9.6 + (calm ? 0 : Math.sin(tt * 0.8)) * 1.9;
      scan.position.set(0, Y / 2, U.uScan.value);
      scan.visible = U.uScanOn.value > 0.01;

      let n = 0;
      for (let i = 0; i < SEG; i++)
        for (const sx of [-1, 1]) {
          const k = ss(i * 0.07, i * 0.07 + 0.55, gear),
            y = (k - 1) * 1.1,
            z = 0.1 - i * SL,
            x = sx * BX;
          put(bench, n++, x, TOP - 0.05 + y, z, BW, 0.09, SL - 0.04);
          for (const [a, b] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ])
            put(bench, n++, x + a * (BW / 2 - 0.1), TOP / 2 - 0.05 + y, z + b * (SL / 2 - 0.2), 0.06, TOP, 0.06);
          put(bench, n++, x, 0.25 + y, z, BW - 0.2, 0.03, 0.04);
        }
      bench.instanceMatrix.needsUpdate = true;
      n = 0;
      let m = 0;
      lamps.forEach(([x, z, i, r]) => {
        const k = ss(i * 0.03, i * 0.03 + 0.55, gear),
          y = 2.48 + (1 - k) * 1.1;
        let w = Math.min(1, Math.max(0, (U.uWave.value + z) / 1.4));
        if (w > 0 && w < 1) w *= Math.sin(now * 0.07 + r * 40) > -0.2 ? 1 : 0.15;
        const b = U.uOn.value * w;
        for (let j = 0; j < 6; j++) {
          put(bars, n, x - 0.95 + j * 0.38, y, z, 0.085, 0.035, 1.12);
          bars.setColorAt(n++, C.setRGB(0.06 + 0.94 * b, 0.03 + 0.84 * b, 0.06 + 0.92 * b));
        }
        put(rails, m++, x, y + 0.05, z - 0.35, 2.1, 0.04, 0.07);
        put(rails, m++, x, y + 0.05, z + 0.35, 2.1, 0.04, 0.07);
      });
      for (const i of [bars, rails]) i.instanceMatrix.needsUpdate = true;
      bars.instanceColor.needsUpdate = true;
      bars.visible = rails.visible = gear > 0.02;
      const da = S < 1.1 ? 1 - out : ss(1.48, 1.62, S);
      duct.visible = da > 0.01;
      duct.position.set(0, 2.82, zc - (1 - da) * L);
      pipe.visible = U.uDrip.value > 0.01;
      [-1, 1].forEach((sx, a) =>
        [-0.28, 0.28].forEach((o, b) => put(pipe, a * 2 + b, sx * BX + o * 2, TOP + 0.05, zc, 0.035, 0.035, L * 0.92)),
      );
      pipe.instanceMatrix.needsUpdate = true;

      path(S);
      const ez = 1 - Math.exp(-dt * 6);
      if (!ptr.used && !calm) {
        ptr.tx = 0.3 + Math.sin(tt * 0.55) * 0.4;
        ptr.ty = -0.05 + Math.sin(tt * 0.83) * 0.22;
      }
      ptr.x += (ptr.tx - ptr.x) * ez;
      ptr.y += (ptr.ty - ptr.y) * ez;
      cam.position.copy(P);
      if (!calm) {
        cam.position.x += ptr.x * 0.16;
        cam.position.y += ptr.y * 0.07;
      }
      cam.lookAt(Q);
      cam.updateMatrixWorld();
      ray.set(ptr.x, ptr.y, 0.5).unproject(cam).sub(cam.position).normalize();
      U.uLamp.value.copy(cam.position).addScaledVector(ray, 3.4);
      if (U.uLamp.value.y < 0.9) U.uLamp.value.y = 0.9;
      comp.render();
      if (frames++ === (calm ? 0 : 3)) document.documentElement.classList.add("ready");
      if (frames > 40 && !calm) {
        slow += dt > 0.03 ? 1 : -0.5;
        if (slow < 0) slow = 0;
        if (slow > 45 && dpr > 0.75) {
          dpr *= 0.78;
          slow = 0;
          size();
        }
      }
      if (!calm && !document.hidden) raf = requestAnimationFrame(frame);
    }
    kick = () => {
      if (!raf && !signal.aborted) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    addEventListener("resize", size, { signal });
    addEventListener("scroll", kick, { passive: true, signal });
    document.addEventListener("visibilitychange", kick, { signal });
    still.addEventListener("change", kick, { signal });
    canvas.addEventListener("webglcontextlost", () => document.documentElement.classList.add("nogl"), { signal });
    document.fonts?.ready.then(kick);
    size();
    label();
    stop = () => {
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        o.geometry?.dispose();
        [o.material].flat().forEach((m) => m?.dispose());
      });
      comp.dispose();
      R.dispose();
    };
  }

  return () => {
    ac.abort();
    sw.onclick = null;
    stop();
  };
}
