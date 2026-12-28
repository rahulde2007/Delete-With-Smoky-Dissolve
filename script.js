(function initPro6() {
        var stage = document.getElementById("skeleton");
        var card = document.getElementById("pv2c");
        var btn = document.getElementById("pv1m");
        var canvas = document.getElementById("pv1l");
        if (!stage || !card || !btn || !canvas) return;
        var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        var readNum = function (name, fb) {
          var v = parseFloat(getComputedStyle(card).getPropertyValue(name));
          return Number.isFinite(v) ? v : fb;
        };
        var readStr = function (name) { return getComputedStyle(card).getPropertyValue(name).trim(); };
        function makeEaseSampler(raw) {
          var kw = { "linear":[0,0,1,1], "ease":[0.25,0.1,0.25,1], "ease-in":[0.42,0,1,1], "ease-out":[0,0,0.58,1], "ease-in-out":[0.42,0,0.58,1] };
          var c = kw[(raw || "").trim()];
          if (!c) { var m = (raw || "").match(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/); if (m) c = [+m[1], +m[2], +m[3], +m[4]]; }
          if (!c) c = kw["ease"];
          var x1 = c[0], y1 = c[1], x2 = c[2], y2 = c[3];
          var cx = 3*x1, bx = 3*(x2-x1)-cx, ax = 1-cx-bx;
          var cy = 3*y1, by = 3*(y2-y1)-cy, ay = 1-cy-by;
          var sx = function (t) { return ((ax*t+bx)*t+cx)*t; };
          var dxf = function (t) { return (3*ax*t+2*bx)*t+cx; };
          var sy = function (t) { return ((ay*t+by)*t+cy)*t; };
          return function (x) {
            if (x <= 0) return 0; if (x >= 1) return 1;
            var t = x;
            for (var i = 0; i < 6; i++) { var e = sx(t)-x; if (Math.abs(e) < 1e-4) break; var d = dxf(t); if (Math.abs(d) < 1e-6) break; t -= e/d; }
            return sy(t);
          };
        }
        var ctx = canvas.getContext("2d");
        var workHalf = document.createElement("canvas");
        var snap = document.createElement("canvas");
        var whctx = workHalf.getContext("2d");
        var running = false;
        var LAT = 4;
        var snapPre = null, workData = null, halfData = null, blurTmp = null;
        var pad = 0, padDev = 0, latW = 0, latH = 0;
        var workW = 0, workH = 0, wW2 = 0, wH2 = 0;
        var latDX = null, latDY = null;
        function boxH(srcA, dstA, w, h, r) {
          var inv = 1 / (2 * r + 1);
          for (var y = 0; y < h; y++) {
            var base = y * w * 4, sr = 0, sg = 0, sb = 0, sa = 0;
            for (var x = 0; x <= r && x < w; x++) { var i = base + x * 4; sr += srcA[i]; sg += srcA[i+1]; sb += srcA[i+2]; sa += srcA[i+3]; }
            for (x = 0; x < w; x++) {
              var o = base + x * 4;
              dstA[o] = sr*inv; dstA[o+1] = sg*inv; dstA[o+2] = sb*inv; dstA[o+3] = sa*inv;
              var xa = x + r + 1; if (xa < w) { var ia = base + xa*4; sr += srcA[ia]; sg += srcA[ia+1]; sb += srcA[ia+2]; sa += srcA[ia+3]; }
              var xs = x - r; if (xs >= 0) { var is = base + xs*4; sr -= srcA[is]; sg -= srcA[is+1]; sb -= srcA[is+2]; sa -= srcA[is+3]; }
            }
          }
        }
        function boxV(srcA, dstA, w, h, r, straight) {
          var stride = w * 4, inv = 1 / (2 * r + 1);
          for (var x = 0; x < w; x++) {
            var base = x * 4, sr = 0, sg = 0, sb = 0, sa = 0;
            for (var y = 0; y <= r && y < h; y++) { var i = base + y*stride; sr += srcA[i]; sg += srcA[i+1]; sb += srcA[i+2]; sa += srcA[i+3]; }
            for (y = 0; y < h; y++) {
              var o = base + y*stride, aOut = sa*inv;
              if (straight && aOut > 0.5 && aOut < 254.6) { var k = 255/aOut; dstA[o] = sr*inv*k; dstA[o+1] = sg*inv*k; dstA[o+2] = sb*inv*k; }
              else { dstA[o] = sr*inv; dstA[o+1] = sg*inv; dstA[o+2] = sb*inv; }
              dstA[o+3] = aOut;
              var ya = y + r + 1; if (ya < h) { var ia = base + ya*stride; sr += srcA[ia]; sg += srcA[ia+1]; sb += srcA[ia+2]; sa += srcA[ia+3]; }
              var ys = y - r; if (ys >= 0) { var is = base + ys*stride; sr -= srcA[is]; sg -= srcA[is+1]; sb -= srcA[is+2]; sa -= srcA[is+3]; }
            }
          }
        }
        function remap(dstArr, dw, dh, s, straight) {
          var snapW = snap.width, snapH = snap.height, src = snapPre, invLat = 1 / LAT, di = 0;
          for (var yD = 0; yD < dh; yD++) {
            var yF = yD * s, gy = yF * invLat, gy0 = gy | 0, fy = gy - gy0, row0 = gy0 * latW, row1 = row0 + latW;
            for (var xD = 0; xD < dw; xD++, di += 4) {
              var xF = xD * s, gx = xF * invLat, gx0 = gx | 0, fx = gx - gx0, a = row0 + gx0, b = row1 + gx0;
              var dxv = (latDX[a] + (latDX[a+1]-latDX[a])*fx)*(1-fy) + (latDX[b] + (latDX[b+1]-latDX[b])*fx)*fy;
              var dyv = (latDY[a] + (latDY[a+1]-latDY[a])*fx)*(1-fy) + (latDY[b] + (latDY[b+1]-latDY[b])*fx)*fy;
              var sxf = xF - padDev + dxv, syf = yF - padDev + dyv, sx0 = Math.floor(sxf), sy0 = Math.floor(syf);
              var rC = 0, gC = 0, bC = 0, aC = 0;
              if (sx0 >= 0 && sx0 < snapW - 1 && sy0 >= 0 && sy0 < snapH - 1) {
                var u = sxf - sx0, v = syf - sy0, w00 = (1-u)*(1-v), w10 = u*(1-v), w01 = (1-u)*v, w11 = u*v;
                var i00 = (sy0*snapW+sx0)*4, i10 = i00+4, i01 = i00+snapW*4, i11 = i01+4;
                rC = src[i00]*w00+src[i10]*w10+src[i01]*w01+src[i11]*w11;
                gC = src[i00+1]*w00+src[i10+1]*w10+src[i01+1]*w01+src[i11+1]*w11;
                bC = src[i00+2]*w00+src[i10+2]*w10+src[i01+2]*w01+src[i11+2]*w11;
                aC = src[i00+3]*w00+src[i10+3]*w10+src[i01+3]*w01+src[i11+3]*w11;
              } else if (sx0 >= -1 && sx0 <= snapW - 1 && sy0 >= -1 && sy0 <= snapH - 1) {
                var u2 = sxf - sx0, v2 = syf - sy0, w, si;
                if (sx0 >= 0 && sy0 >= 0) { w = (1-u2)*(1-v2); si = (sy0*snapW+sx0)*4; rC += src[si]*w; gC += src[si+1]*w; bC += src[si+2]*w; aC += src[si+3]*w; }
                if (sx0+1 < snapW && sy0 >= 0) { w = u2*(1-v2); si = (sy0*snapW+sx0+1)*4; rC += src[si]*w; gC += src[si+1]*w; bC += src[si+2]*w; aC += src[si+3]*w; }
                if (sx0 >= 0 && sy0+1 < snapH) { w = (1-u2)*v2; si = ((sy0+1)*snapW+sx0)*4; rC += src[si]*w; gC += src[si+1]*w; bC += src[si+2]*w; aC += src[si+3]*w; }
                if (sx0+1 < snapW && sy0+1 < snapH) { w = u2*v2; si = ((sy0+1)*snapW+sx0+1)*4; rC += src[si]*w; gC += src[si+1]*w; bC += src[si+2]*w; aC += src[si+3]*w; }
              } else { dstArr[di] = 0; dstArr[di+1] = 0; dstArr[di+2] = 0; dstArr[di+3] = 0; continue; }
              if (straight && aC > 0.5 && aC < 254.6) { var k = 255/aC; rC *= k; gC *= k; bC *= k; }
              dstArr[di] = rC; dstArr[di+1] = gC; dstArr[di+2] = bC; dstArr[di+3] = aC;
            }
          }
        }
        var N = 64, noiseR = new Float32Array(N * N), noiseG = new Float32Array(N * N);
        (function seedNoise() { var s = 4; for (var i = 0; i < N*N; i++) { s = (s*1664525+1013904223)>>>0; noiseR[i] = s/2147483648-1; s = (s*1664525+1013904223)>>>0; noiseG[i] = s/2147483648-1; } })();
        function gridAt(gArr, x, y) {
          var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
          fx = fx*fx*(3-2*fx); fy = fy*fy*(3-2*fy);
          var x0 = ((xi%N)+N)%N, x1 = (x0+1)%N, y0 = ((yi%N)+N)%N, y1 = (y0+1)%N;
          var top = gArr[y0*N+x0] + (gArr[y0*N+x1]-gArr[y0*N+x0])*fx;
          var bot = gArr[y1*N+x0] + (gArr[y1*N+x1]-gArr[y1*N+x0])*fx;
          return top + (bot-top)*fy;
        }
        function noise2(gArr, px, py) { return (gridAt(gArr, px/28, py/28) + 0.5*gridAt(gArr, px/14+37.7, py/14+11.3)) / 1.5; }
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var cardX = 0, cardY = 0, cardW = 0, cardH = 0;
        function prepare(padCss) {
          // Layout (offset*) metrics, NOT getBoundingClientRect: the whole
          // stage sits inside a transform: scale() wrapper (.stage-scale),
          // so bounding rects come back pre-scaled — sizing the canvas
          // with them scales it TWICE and the smoke render pops smaller
          // than the card (the "scale down jump"). offsetLeft/offsetWidth
          // are unscaled and match the card's local coordinate space.
          cardX = card.offsetLeft; cardY = card.offsetTop;
          cardW = card.offsetWidth; cardH = card.offsetHeight;
          snap.width = Math.max(1, Math.round(cardW*dpr)); snap.height = Math.max(1, Math.round(cardH*dpr));
          pad = Math.min(Math.ceil(padCss) + 6, 80); padDev = Math.round(pad*dpr);
          workW = snap.width + padDev*2; workH = snap.height + padDev*2;
          canvas.width = workW; canvas.height = workH;
          canvas.style.left = (cardX - pad) + "px"; canvas.style.top = (cardY - pad) + "px";
          canvas.style.width = (cardW + pad*2) + "px"; canvas.style.height = (cardH + pad*2) + "px";
          ctx.imageSmoothingQuality = "high";
          var sc = snap.getContext("2d");
          sc.setTransform(dpr, 0, 0, dpr, 0, 0); sc.clearRect(0, 0, cardW, cardH);
          var r = 16;
          sc.beginPath(); sc.moveTo(r, 0); sc.arcTo(cardW, 0, cardW, cardH, r); sc.arcTo(cardW, cardH, 0, cardH, r); sc.arcTo(0, cardH, 0, 0, r); sc.arcTo(0, 0, cardW, 0, r); sc.closePath(); sc.clip();
          var img = card.querySelector("img");
          if (img && img.naturalWidth) { var s = Math.max(cardW/img.naturalWidth, cardH/img.naturalHeight), dw = img.naturalWidth*s, dh = img.naturalHeight*s; sc.drawImage(img, (cardW-dw)/2, (cardH-dh)/2, dw, dh); }
          else { sc.fillStyle = "#e9e9ec"; sc.fillRect(0, 0, cardW, cardH); }
          var bx = cardW - 8 - 12, by = 8 + 12;
          sc.beginPath(); sc.arc(bx, by, 12, 0, Math.PI*2); sc.fillStyle = "rgba(255,255,255,0.92)"; sc.fill();
          sc.strokeStyle = "#17181c"; sc.lineWidth = 1.5; sc.lineCap = "round";
          sc.beginPath(); sc.moveTo(bx-3.5, by-3.5); sc.lineTo(bx+3.5, by+3.5); sc.moveTo(bx+3.5, by-3.5); sc.lineTo(bx-3.5, by+3.5); sc.stroke();
          var sd = sc.getImageData(0, 0, snap.width, snap.height).data;
          snapPre = new Uint8ClampedArray(sd.length);
          for (var i = 0; i < sd.length; i += 4) { var aP = sd[i+3]; snapPre[i] = sd[i]*aP/255; snapPre[i+1] = sd[i+1]*aP/255; snapPre[i+2] = sd[i+2]*aP/255; snapPre[i+3] = aP; }
          workData = ctx.createImageData(workW, workH);
          wW2 = Math.ceil(workW/2); wH2 = Math.ceil(workH/2);
          workHalf.width = wW2; workHalf.height = wH2;
          halfData = whctx.createImageData(wW2, wH2); blurTmp = new Uint8ClampedArray(halfData.data.length);
          latW = Math.ceil(workW/LAT) + 2; latH = Math.ceil(workH/LAT) + 2;
          latDX = new Float32Array(latW*latH); latDY = new Float32Array(latW*latH);
        }
        function dissolve() {
          if (running || reduced) return;
          running = true;
          // When the document is hidden, requestAnimationFrame is paused, so
          // the per-frame canvas smoke can't animate. CSS transitions still
          // render, so approximate the dissolve with a fall + blur + fade,
          // then respawn after the same --pv1a delay as the real effect.
          if (document.hidden) {
            var fallMs = readNum("--pv2k", 550);
            card.style.transition =
              "opacity " + fallMs + "ms ease-out, " +
              "transform " + fallMs + "ms ease-in, " +
              "filter " + fallMs + "ms ease-in";
            card.offsetWidth;
            card.style.transform = "translateY(16px) rotate(2deg)";
            card.style.filter = "blur(8px)";
            card.style.opacity = "0";
            setTimeout(function () {
              // Respawn with a transition (not the keyframe animation):
              // hidden documents pause CSS animations but still run
              // transitions, so this fades back in reliably everywhere.
              card.style.transition = "none";
              card.style.transform = "";
              card.style.filter = "";
              card.style.opacity = "0";
              card.offsetWidth;
              card.style.transition = "opacity 250ms cubic-bezier(0.22, 1, 0.36, 1)";
              card.style.opacity = "1";
              setTimeout(function () {
                card.style.transition = "";
                card.style.opacity = "";
                running = false;
              }, 300);
            }, fallMs + readNum("--pv1a", 800));
            return;
          }
          var durMs = readNum("--pv2k", 900), g = readNum("--pv19", 900), warp = readNum("--pv2g", 90);
          var maxBlur = readNum("--pv2b", 18), sway = readNum("--pv2f", 14), spin = readNum("--pv2e", 8);
          var churn = readNum("--pv1x", 200), spread = readNum("--pv1n", 30);
          var warpEase = makeEaseSampler(readStr("--pvz")), blurEase = makeEaseSampler(readStr("--pvy"));
          var gravityEase = makeEaseSampler(readStr("--pvc")), dissolveEase = makeEaseSampler(readStr("--pv8"));
          var warpDurRaw = readNum("--pv14", 0), warpDurMs = warpDurRaw > 0 ? warpDurRaw : durMs;
          prepare(warp/2 + maxBlur*2);
          // Hide the DOM card in a SINGLE frame (matches index): the
          // synchronous first tick below draws the identical image onto
          // the canvas in the same JS turn, so the swap is atomic — no
          // fade, no settle, no perceived scale-down. (Easing the shadow
          // out over time instead reads as the card "shrinking".)
          card.style.visibility = "hidden";
          var t0 = performance.now(), frame = 0;
          (function tick(now) {
            var t = (now - t0) / 1000, rawP = Math.min((now - t0) / Math.max(durMs, 1), 1), p = dissolveEase(rawP);
            var teff = gravityEase(p) * (durMs / 1000), fallY = 0.5 * g * teff * teff, swayX = Math.sin(t*5) * sway * p;
            var pw = Math.min((now - t0) / Math.max(warpDurMs, 1), 1), dispScale = warp * warpEase(pw);
            var blur = maxBlur * blurEase(p), alpha = 1 - Math.pow(p, 1.6), driftY = churn * t, driftX = Math.sin(t*3.2) * churn * 0.3;
            if (frame % 2 === 0 || rawP >= 1) {
              var halfDev = (dispScale / 2) * dpr;
              for (var ly = 0; ly < latH; ly++) {
                var py = (ly * LAT - padDev) / dpr;
                for (var lx = 0; lx < latW; lx++) { var px = (lx * LAT - padDev) / dpr, li = ly*latW+lx; latDX[li] = halfDev * noise2(noiseR, px - driftX, py - driftY); latDY[li] = halfDev * noise2(noiseG, px - driftX, py - driftY); }
              }
              var rBox = blur > 0.3 ? Math.round(blur * dpr * 1.22) : 0;
              if (rBox >= 2) {
                remap(halfData.data, wW2, wH2, 2, false);
                var rHalf = Math.max(1, Math.round(rBox / 2));
                boxH(halfData.data, blurTmp, wW2, wH2, rHalf); boxH(blurTmp, halfData.data, wW2, wH2, rHalf);
                boxV(halfData.data, blurTmp, wW2, wH2, rHalf, false); boxV(blurTmp, halfData.data, wW2, wH2, rHalf, true);
                whctx.putImageData(halfData, 0, 0); ctx.clearRect(0, 0, workW, workH); ctx.drawImage(workHalf, 0, 0, wW2, wH2, 0, 0, workW, workH);
              } else { remap(workData.data, workW, workH, 1, true); ctx.putImageData(workData, 0, 0); }
            }
            frame++;
            canvas.style.transform = "translate(" + swayX.toFixed(1) + "px, " + fallY.toFixed(1) + "px) rotate(" + (spin*p).toFixed(2) + "deg) scale(" + (1 + (spread/100)*p).toFixed(3) + ")";
            canvas.style.opacity = alpha.toFixed(3);
            if (rawP < 1) { requestAnimationFrame(tick); return; }
            ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.style.transform = ""; canvas.style.opacity = "";
            window.setTimeout(function () {
              card.style.visibility = "";
              card.classList.remove("is-respawning");
              card.offsetWidth;
              card.classList.add("is-respawning");
              running = false;
            }, readNum("--pv1a", 800));
          })(t0);
        }
        btn.addEventListener("click", dissolve);
        // Drop .is-respawning once the pop-in finishes (matches index):
        // leaving it on means the next respawn restarts from a dirty
        // state and the card visibly jumps.
        card.addEventListener("animationend", function (e) {
          if (e.animationName === "pv1a") card.classList.remove("is-respawning");
        });
      })();