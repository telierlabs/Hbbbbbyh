window.TNGlobe = function (canvas, opt) {
  var d3 = window.d3, world = window.TN_WORLD, RAD = Math.PI / 180;
  var gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) {
    var g2 = canvas.getContext('2d');
    canvas.width = 360; canvas.height = 374;
    g2.fillStyle = '#ffffff'; g2.textAlign = 'center'; g2.fillText('Browser ini belum mendukung globe 3D', 180, 187);
    return { zoom: function () {}, destroy: function () {} };
  }
  var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var fs = [
    'precision highp float;',
    'uniform vec2 res;uniform float R,t;uniform vec2 c;uniform vec3 sun;uniform sampler2D earth,lines;uniform float cloudA;',
    'void main(){',
    ' vec2 q=(gl_FragCoord.xy-res*.5)/R;float r=length(q);',
    ' float s0=sin(c.y),c0=cos(c.y);',
    ' if(r>1.){float g=exp(-(r-1.)*22.);',
    '  vec3 dir=vec3(q/r,0.);vec3 w=vec3(-s0*dir.y*cos(c.x)-sin(c.x)*dir.x,-s0*dir.y*sin(c.x)+cos(c.x)*dir.x,c0*dir.y);',
    '  float lit=.25+.75*smoothstep(-.4,.5,dot(w,sun));',
    '  float al=g*.9*lit;gl_FragColor=vec4(vec3(.33,.66,1.)*al,al);return;}',
    ' float z=sqrt(1.-r*r);',
    ' float lat=asin(clamp(q.y*c0+z*s0,-1.,1.));float lon=c.x+atan(q.x,z*c0-q.y*s0);',
    ' vec2 uv=vec2(fract(lon/6.2831853+.5),.5-lat/3.14159265);',
    ' vec3 N=vec3(cos(lat)*cos(lon),cos(lat)*sin(lon),sin(lat));',
    ' vec3 col=texture2D(earth,uv).rgb;',
    ' float water=smoothstep(.02,.14,col.b-col.r);',
    ' float cl=0.;',
    ' float d=dot(N,sun);float day=smoothstep(-.14,.22,d);',
    ' vec3 night=col*vec3(.15,.21,.36)+vec3(.004,.008,.022);',
    ' vec3 lit=col*(.62+.55*max(d,0.));',
    ' vec3 o=mix(night,lit,day);',
    ' o+=vec3(.55,.22,.06)*exp(-d*d*70.)*.22;',
    ' vec3 V=vec3(cos(c.y)*cos(c.x),cos(c.y)*sin(c.x),sin(c.y));',
    ' o+=vec3(.55,.7,.9)*pow(max(dot(N,normalize(sun+V)),0.),45.)*.45*water*(1.-cl)*day;',
    ' vec4 ln=texture2D(lines,uv);o=mix(o,ln.rgb,ln.a*(.55+.45*day));',
    ' float rim=pow(1.-z,2.6);o+=vec3(.25,.55,1.)*rim*(.2+.8*day);',
    ' float e=smoothstep(1.,1.-2./R,r);gl_FragColor=vec4(o*e,e);}'
  ].join('\n');
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['res', 'R', 't', 'c', 'sun', 'earth', 'lines', 'cloudA'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
  var big = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 2048, TW = big ? 2048 : 1024, TH = TW / 2;
  function tex(unit, source) {
    var x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return x;
  }
  function make() { var c = document.createElement('canvas'); c.width = TW; c.height = TH; return c; }
  var overlay = make(), og = overlay.getContext('2d'), eq = d3.geoEquirectangular().scale(TW / (2 * Math.PI)).translate([TW / 2, TH / 2]).precision(0);
  var op = d3.geoPath(eq, og), selected = opt.selected;
  var borders;
  function drawLines() {
    og.clearRect(0, 0, TW, TH);
    og.lineJoin = 'round';
    if (!borders) { borders = make(); var x = borders.getContext('2d'), xp = d3.geoPath(eq, x); x.strokeStyle = 'rgba(255,255,255,0.32)'; x.lineWidth = 1.1; x.beginPath(); world.forEach(function (f) { xp(f); }); x.stroke(); }
    og.drawImage(borders, 0, 0);
    var f = world.find(function (x) { return x.properties.e === selected; });
    if (f) { og.beginPath(); op(f); og.fillStyle = 'rgba(255,208,80,0.30)'; og.fill(); og.strokeStyle = 'rgba(255,220,120,1)'; og.lineWidth = 2.4; og.stroke(); }
  }
  // gambar cadangan kalau foto bumi gagal dimuat
  var base = make(), bg = base.getContext('2d'), bp = d3.geoPath(eq, bg);
  bg.fillStyle = '#0a2448'; bg.fillRect(0, 0, TW, TH); bg.fillStyle = '#4c6b39'; world.forEach(function (f) { bg.beginPath(); bp(f); bg.fill(); });
  var earthTex = tex(0, base); drawLines(); var lineTex = tex(1, overlay);
  var dead = false, loaded = 0;
  fetch(opt.texture).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b); }).then(function (img) {
    if (dead) return;
    var src = img; if (!big) { src = make(); src.getContext('2d').drawImage(img, 0, 0, TW, TH); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, earthTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); loaded = 1;
  }).catch(function (e) { console.warn('Foto bumi gagal dimuat', e); });

  var lon = 112, lat = 4, zoom = 1, goal = null, vx = 0, vy = 0, touched = false;
  // opt.focus: buka langsung mengarah ke negara terpilih dan tidak berputar sendiri
  var preset = false;
  if (opt.focus) {
    var ff = world.find(function (x) { return x.properties.e === selected; }), at = opt.focus.point;
    if (ff) {
      var g = ff.geometry, polys = (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]).map(function (c) { return { type: 'Polygon', coordinates: c }; });
      var main = polys.reduce(function (a, b) { return d3.geoArea(b) > d3.geoArea(a) ? b : a; }), mid = d3.geoCentroid(main);
      at = d3.geoCentroid({ type: 'GeometryCollection', geometries: polys.filter(function (p) { return d3.geoDistance(d3.geoCentroid(p), mid) < 0.6; }) });
    }
    if (at) { lon = at[0]; lat = Math.max(-60, Math.min(60, at[1])); zoom = opt.focus.zoom || 1.08; preset = true; }
  }
  var pts = new Map(), moved = 0, pinch = 0, raf, start = performance.now(), prev = start;
  if (preset) touched = true;
  var key = '', visible = true, io = window.IntersectionObserver ? new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }) : null;
  if (io) io.observe(canvas);
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  // layar lebar (desktop): ukuran bumi ikut tinggi bingkai, dibuat sedikit lebih besar
  function radius() { var w = canvas.clientWidth, h = canvas.clientHeight; return (w > h * 1.3 ? h * 0.47 : w * 0.43) * zoom; }
  function local(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.clientWidth / r.width, (e.clientY - r.top) * canvas.clientHeight / r.height]; }
  function invert(x, y) {
    var R = radius(), qx = (x - canvas.clientWidth / 2) / R, qy = (canvas.clientHeight / 2 - y) / R, r2 = qx * qx + qy * qy;
    if (r2 > 1) return null;
    var z = Math.sqrt(1 - r2), s0 = Math.sin(lat * RAD), c0 = Math.cos(lat * RAD);
    return [((lon + Math.atan2(qx, z * c0 - qy * s0) / RAD + 540) % 360) - 180, Math.asin(clamp(qy * c0 + z * s0, -1, 1)) / RAD];
  }
  function down(e) { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, local(e)); touched = true; goal = null; vx = vy = 0; if (pts.size === 1) moved = 0; else { moved = 99; var a = Array.from(pts.values()); pinch = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); } }
  function move(e) {
    if (!pts.has(e.pointerId)) return;
    var old = pts.get(e.pointerId), now = local(e); pts.set(e.pointerId, now);
    if (pts.size >= 2) { var a = Array.from(pts.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinch) zoom = clamp(zoom * d / pinch, 0.8, 4); pinch = d; return; }
    var dx = now[0] - old[0], dy = now[1] - old[1], k = 57.3 / radius();
    moved += Math.abs(dx) + Math.abs(dy); vx = vx * 0.5 - dx * k * 0.5; vy = vy * 0.5 + dy * k * 0.5; lon -= dx * k; lat = clamp(lat + dy * k, -75, 75);
  }
  function up(e) {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId); pinch = 0;
    if (pts.size || moved > 8 || e.type === 'pointercancel') return;
    vx = vy = 0;
    var xy = local(e), p = invert(xy[0], xy[1]); if (!p) return;
    var f = world.find(function (x) { return d3.geoContains(x, p); }); if (!f) return;
    selected = f.properties.e; drawLines();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, lineTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, overlay);
    goal = { lon: p[0], lat: clamp(p[1], -60, 60), zoom: Math.max(zoom, 1.5) };
    opt.onPick(selected);
  }
  function wheel(e) { e.preventDefault(); zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0015), 0.8, 4); }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false });
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !visible) { prev = now; return; }
    var dt = Math.min((now - prev) / 16.7, 3); prev = now;
    if (goal) {
      var k = still.matches ? 1 : 1 - Math.pow(0.9, dt), dl = ((goal.lon - lon + 540) % 360) - 180;
      lon += dl * k; lat += (goal.lat - lat) * k; zoom += (goal.zoom - zoom) * k;
      if (Math.abs(dl) + Math.abs(goal.lat - lat) + Math.abs(goal.zoom - zoom) < 0.05) goal = null;
    } else if (!pts.size && !still.matches) {
      if (Math.abs(vx) + Math.abs(vy) > 0.02) { lon += vx * dt; lat = clamp(lat + vy * dt, -75, 75); var fr = Math.pow(0.95, dt); vx *= fr; vy *= fr; }
      else if (!touched) lon += 0.04 * dt;
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5), W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    var date = new Date(opt.time()), doy = (date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000;
    var dec = -23.44 * Math.cos(2 * Math.PI / 365 * (doy + 10)) * RAD;
    var sl = -((date.getUTCHours() + date.getUTCMinutes() / 60) - 12) * 15 * RAD;
    var next = [W, H, lon.toFixed(3), lat.toFixed(3), zoom.toFixed(4), sl.toFixed(3), loaded, selected].join();
    if (next === key) return; key = next;
    gl.viewport(0, 0, W, H);
    gl.uniform2f(U.res, W, H); gl.uniform1f(U.R, radius() * dpr); gl.uniform1f(U.t, still.matches ? 0 : (now - start) / 1000);
    gl.uniform2f(U.c, lon * RAD, lat * RAD); gl.uniform3f(U.sun, Math.cos(dec) * Math.cos(sl), Math.cos(dec) * Math.sin(sl), Math.sin(dec));
    gl.uniform1i(U.earth, 0); gl.uniform1i(U.lines, 1); gl.uniform1f(U.cloudA, clamp(1.05 - zoom * 0.45, 0.08, 0.65));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  raf = requestAnimationFrame(frame);
  // kembali dari aplikasi lain: gambar ulang
  function wake() { key = ''; }
  document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); window.addEventListener('focus', wake);
  return {
    zoom: function (f) { touched = true; goal = { lon: lon, lat: lat, zoom: clamp(zoom * f, 0.8, 4) }; },
    destroy: function () {
      dead = true; cancelAnimationFrame(raf); if (io) io.disconnect();
      document.removeEventListener('visibilitychange', wake); window.removeEventListener('pageshow', wake); window.removeEventListener('focus', wake);
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel);
    }
  };
};
