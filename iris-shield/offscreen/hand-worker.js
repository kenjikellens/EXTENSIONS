(() => {
  // node_modules/@mediapipe/tasks-vision/vision_bundle.mjs
  var t = "undefined" != typeof self ? self : {};
  function e(e2, r2) {
    t: {
      for (var n2 = ["CLOSURE_FLAGS"], i2 = t, s2 = 0; s2 < n2.length; s2++) if (null == (i2 = i2[n2[s2]])) {
        n2 = null;
        break t;
      }
      n2 = i2;
    }
    return null != (e2 = n2 && n2[e2]) ? e2 : r2;
  }
  function r(e2, r2) {
    e2 = e2.split(".");
    for (var n2, i2 = t; e2.length && (n2 = e2.shift()); ) e2.length || void 0 === r2 ? i2 = i2[n2] && i2[n2] !== Object.prototype[n2] ? i2[n2] : i2[n2] = {} : i2[n2] = r2;
  }
  function n() {
    throw Error("Invalid UTF8");
  }
  function i(t2, e2) {
    return e2 = String.fromCharCode.apply(null, e2), null == t2 ? e2 : t2 + e2;
  }
  var s;
  var a;
  var o = void 0;
  var h = "undefined" != typeof TextDecoder;
  var u = "undefined" != typeof TextEncoder;
  function c(t2) {
    if (u) t2 = (a ||= new TextEncoder()).encode(t2);
    else {
      let r2 = 0, n2 = new Uint8Array(3 * t2.length);
      for (let i2 = 0; i2 < t2.length; i2++) {
        var e2 = t2.charCodeAt(i2);
        if (e2 < 128) n2[r2++] = e2;
        else {
          if (e2 < 2048) n2[r2++] = e2 >> 6 | 192;
          else {
            if (e2 >= 55296 && e2 <= 57343) {
              if (e2 <= 56319 && i2 < t2.length) {
                let s2 = t2.charCodeAt(++i2);
                if (s2 >= 56320 && s2 <= 57343) {
                  e2 = 1024 * (e2 - 55296) + s2 - 56320 + 65536, n2[r2++] = e2 >> 18 | 240, n2[r2++] = e2 >> 12 & 63 | 128, n2[r2++] = e2 >> 6 & 63 | 128, n2[r2++] = 63 & e2 | 128;
                  continue;
                }
                i2--;
              }
              e2 = 65533;
            }
            n2[r2++] = e2 >> 12 | 224, n2[r2++] = e2 >> 6 & 63 | 128;
          }
          n2[r2++] = 63 & e2 | 128;
        }
      }
      t2 = r2 === n2.length ? n2 : n2.subarray(0, r2);
    }
    return t2;
  }
  var l = e(748402147, true);
  var d = e(1904398745, false);
  function f() {
    var e2 = t.navigator;
    return e2 && (e2 = e2.userAgent) ? e2 : "";
  }
  function p(t2) {
    return p[" "](t2), t2;
  }
  p[" "] = function() {
  };
  var m = {};
  var g = null;
  function v(t2) {
    var e2 = t2.length, r2 = 3 * e2 / 4;
    r2 % 3 ? r2 = Math.floor(r2) : -1 != "=.".indexOf(t2[e2 - 1]) && (r2 = -1 != "=.".indexOf(t2[e2 - 2]) ? r2 - 2 : r2 - 1);
    var n2 = new Uint8Array(r2), i2 = 0;
    return (function(t3, e3) {
      function r3(e4) {
        for (; n3 < t3.length; ) {
          let e5 = t3.charAt(n3++), r4 = g[e5];
          if (null != r4) return r4;
          if (!/^[\s\xa0]*$/.test(e5)) throw Error("Unknown base64 encoding at char: " + e5);
        }
        return e4;
      }
      _();
      for (var n3 = 0; ; ) {
        let t4 = r3(-1), n4 = r3(0), i3 = r3(64), s2 = r3(64);
        if (64 === s2 && -1 === t4) break;
        e3(t4 << 2 | n4 >> 4), 64 != i3 && (e3(n4 << 4 & 240 | i3 >> 2), 64 != s2 && e3(i3 << 6 & 192 | s2));
      }
    })(t2, function(t3) {
      n2[i2++] = t3;
    }), i2 !== r2 ? n2.subarray(0, i2) : n2;
  }
  function _() {
    if (!g) {
      g = {};
      var t2 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split(""), e2 = ["+/=", "+/", "-_=", "-_.", "-_"];
      for (let r2 = 0; r2 < 5; r2++) {
        let n2 = t2.concat(e2[r2].split(""));
        m[r2] = n2;
        for (let t3 = 0; t3 < n2.length; t3++) {
          let e3 = n2[t3];
          void 0 === g[e3] && (g[e3] = t3);
        }
      }
    }
  }
  var y = "undefined" != typeof Uint8Array;
  var E = !(-1 != f().indexOf("Trident") || -1 != f().indexOf("MSIE")) && "function" == typeof btoa;
  var w = /[-_.]/g;
  var A = { "-": "+", _: "/", ".": "=" };
  function b(t2) {
    return A[t2] || "";
  }
  function T(t2) {
    if (!E) return v(t2);
    t2 = w.test(t2) ? t2.replace(w, b) : t2, t2 = atob(t2);
    var e2 = new Uint8Array(t2.length);
    for (let r2 = 0; r2 < t2.length; r2++) e2[r2] = t2.charCodeAt(r2);
    return e2;
  }
  function k(t2) {
    return y && null != t2 && t2 instanceof Uint8Array;
  }
  var S = {};
  function L(t2) {
    R(S);
    var e2 = t2.h;
    return null == (e2 = null == e2 || k(e2) ? e2 : "string" == typeof e2 ? T(e2) : null) ? e2 : t2.h = e2;
  }
  var x;
  var F = class {
    j() {
      return new Uint8Array(L(this) || 0);
    }
    constructor(t2, e2) {
      if (R(e2), this.h = t2, null != t2 && 0 === t2.length) throw Error("ByteString should be constructed with non-empty values");
    }
  };
  function I() {
    return x ||= new F(null, S);
  }
  function R(t2) {
    if (t2 !== S) throw Error("illegal external caller");
  }
  function C(t2, e2) {
    t2.__closure__error__context__984382 || (t2.__closure__error__context__984382 = {}), t2.__closure__error__context__984382.severity = e2;
  }
  var O = void 0;
  function P(t2) {
    return C(t2 = Error(t2), "warning"), t2;
  }
  function N(e2, r2) {
    if (null != e2) {
      var n2 = O ??= {}, i2 = n2[e2] || 0;
      i2 >= r2 || (n2[e2] = i2 + 1, C(e2 = Error(), "incident"), (function(e3) {
        t.setTimeout(() => {
          throw e3;
        }, 0);
      })(e2));
    }
  }
  function D() {
    return "function" == typeof BigInt;
  }
  var M = "function" == typeof Symbol && "symbol" == typeof Symbol();
  function $(t2, e2, r2 = false) {
    return "function" == typeof Symbol && "symbol" == typeof Symbol() ? r2 && Symbol.for && t2 ? Symbol.for(t2) : null != t2 ? Symbol(t2) : Symbol() : e2;
  }
  var U;
  var B = $("jas", void 0, true);
  var j = $(void 0, "0di");
  var G = $(void 0, "1oa");
  var H = $(void 0, Symbol());
  var V = $(void 0, "0ub");
  var W = $(void 0, "0ubs");
  var K = $(void 0, "0ubsb");
  var X = $(void 0, "0actk");
  var z = $("m_m", "Oa", true);
  var Y = { Fa: { value: 0, configurable: true, writable: true, enumerable: false } };
  var q = Object.defineProperties;
  var J = M ? B : "Fa";
  var Z = [];
  function Q(t2, e2) {
    M || J in t2 || q(t2, Y), t2[J] |= e2;
  }
  function tt(t2, e2) {
    M || J in t2 || q(t2, Y), t2[J] = e2;
  }
  function et(t2) {
    return Q(t2, 34), t2;
  }
  function rt(t2) {
    return Q(t2, 8192), t2;
  }
  function nt(t2, e2) {
    return 2 & e2 && (t2 |= 2), 1 | t2;
  }
  tt(Z, 7), U = Object.freeze(Z);
  var it = {};
  function st(t2) {
    return null != t2 && t2[z] === it;
  }
  function at(t2, e2) {
    return void 0 === e2 ? t2.j !== ot && !!(2 & t2.B[J]) : !!(2 & e2) && t2.j !== ot;
  }
  var ot = {};
  function ht(t2, e2) {
    if (null != t2) {
      if ("string" == typeof t2) t2 = t2 ? new F(t2, S) : I();
      else if (!(t2 instanceof F)) if (k(t2)) t2 = t2.length ? new F(new Uint8Array(t2), S) : I();
      else {
        if (!e2) throw Error();
        t2 = void 0;
      }
    }
    return t2;
  }
  var ut = class {
    constructor(t2, e2, r2) {
      this.h = t2, this.j = e2, this.i = r2;
    }
    next() {
      var t2 = this.h.next();
      return t2.done || (t2.value = this.j.call(this.i, t2.value)), t2;
    }
    [Symbol.iterator]() {
      return this;
    }
  };
  function ct(t2, e2, r2) {
    var n2, i2 = 128 & e2 ? 0 : -1, s2 = t2.length;
    (n2 = !!s2) && (n2 = null != (n2 = t2[s2 - 1]) && "object" == typeof n2 && n2.constructor === Object);
    var a2 = s2 + (n2 ? -1 : 0);
    for (e2 = 128 & e2 ? 1 : 0; e2 < a2; e2++) r2(e2 - i2, t2[e2]);
    if (n2) {
      t2 = t2[s2 - 1];
      for (let e3 in t2) !isNaN(e3) && r2(+e3, t2[e3]);
    }
  }
  Object.freeze({});
  var lt = {};
  function dt(t2) {
    return 128 & t2 ? lt : void 0;
  }
  function ft(t2) {
    return t2.Na = true, t2;
  }
  var pt = ft((t2) => "number" == typeof t2);
  var mt = ft((t2) => "string" == typeof t2);
  var gt = ft((t2) => "boolean" == typeof t2);
  var vt = "function" == typeof t.BigInt && "bigint" == typeof t.BigInt(0);
  function _t(t2) {
    var e2 = t2;
    if (mt(e2)) {
      if (!/^\s*(?:-?[1-9]\d*|0)?\s*$/.test(e2)) throw Error(String(e2));
    } else if (pt(e2) && !Number.isSafeInteger(e2)) throw Error(String(e2));
    return vt ? BigInt(t2) : t2 = gt(t2) ? t2 ? "1" : "0" : mt(t2) ? t2.trim() || "0" : String(t2);
  }
  var yt = ft((t2) => vt ? t2 >= wt && t2 <= bt : "-" === t2[0] ? Tt(t2, Et) : Tt(t2, At));
  var Et = Number.MIN_SAFE_INTEGER.toString();
  var wt = vt ? BigInt(Number.MIN_SAFE_INTEGER) : void 0;
  var At = Number.MAX_SAFE_INTEGER.toString();
  var bt = vt ? BigInt(Number.MAX_SAFE_INTEGER) : void 0;
  function Tt(t2, e2) {
    if (t2.length > e2.length) return false;
    if (t2.length < e2.length || t2 === e2) return true;
    for (let r2 = 0; r2 < t2.length; r2++) {
      let n2 = t2[r2], i2 = e2[r2];
      if (n2 > i2) return false;
      if (n2 < i2) return true;
    }
  }
  var kt;
  var St = "function" == typeof Uint8Array.prototype.slice;
  function Lt(t2, e2, r2) {
    var n2 = t2 < 0;
    n2 && (t2 = 0 - t2);
    var i2 = t2 >>> 0;
    return t2 = (t2 - i2) / 4294967296 >>> 0, n2 ? Mt(i2, t2, e2, r2) : e2.call(r2, i2, t2);
  }
  function xt(t2) {
    var e2 = kt ||= new DataView(new ArrayBuffer(8));
    return e2.setFloat32(0, +t2, true), e2.getUint32(0, true);
  }
  function Ft(t2, e2) {
    var r2 = 4294967296 * e2 + (t2 >>> 0);
    return Number.isSafeInteger(r2) ? r2 : Ot(t2, e2);
  }
  function It(t2, e2) {
    return _t(D() ? BigInt.asUintN(64, (BigInt(e2 >>> 0) << BigInt(32)) + BigInt(t2 >>> 0)) : Ot(t2, e2));
  }
  function Rt(t2, e2) {
    var r2 = 2147483648 & e2;
    return r2 && (e2 = ~e2 >>> 0, 0 == (t2 = 1 + ~t2 >>> 0) && (e2 = e2 + 1 >>> 0)), "number" == typeof (t2 = Ft(t2, e2)) ? r2 ? -t2 : t2 : r2 ? "-" + t2 : t2;
  }
  function Ct(t2, e2) {
    return D() ? _t(BigInt.asIntN(64, (BigInt.asUintN(32, BigInt(e2)) << BigInt(32)) + BigInt.asUintN(32, BigInt(t2)))) : _t(Nt(t2, e2));
  }
  function Ot(t2, e2) {
    if (t2 >>>= 0, (e2 >>>= 0) <= 2097151) var r2 = "" + (4294967296 * e2 + t2);
    else D() ? r2 = "" + (BigInt(e2) << BigInt(32) | BigInt(t2)) : (t2 = (16777215 & t2) + 6777216 * (r2 = 16777215 & (t2 >>> 24 | e2 << 8)) + 6710656 * (e2 = e2 >> 16 & 65535), r2 += 8147497 * e2, e2 *= 2, t2 >= 1e7 && (r2 += t2 / 1e7 >>> 0, t2 %= 1e7), r2 >= 1e7 && (e2 += r2 / 1e7 >>> 0, r2 %= 1e7), r2 = e2 + Pt(r2) + Pt(t2));
    return r2;
  }
  function Pt(t2) {
    return t2 = String(t2), "0000000".slice(t2.length) + t2;
  }
  function Nt(t2, e2) {
    return 2147483648 & e2 ? D() ? "" + (BigInt(0 | e2) << BigInt(32) | BigInt(t2 >>> 0)) : "-" + Mt(t2, e2, Ot) : Ot(t2, e2);
  }
  function Dt(t2, e2, r2) {
    if (t2.length < 16) return Lt(Number(t2), e2, r2);
    if (D()) return t2 = BigInt(t2), e2.call(r2, Number(t2 & BigInt(4294967295)) >>> 0, Number(t2 >> BigInt(32) & BigInt(4294967295)));
    var n2 = +("-" === t2[0]), i2 = 0, s2 = 0, a2 = t2.length;
    for (let e3 = 0 + n2, r3 = (a2 - n2) % 6 + n2; r3 <= a2; e3 = r3, r3 += 6) {
      s2 *= 1e6, (i2 = 1e6 * i2 + Number(t2.slice(e3, r3))) >= 4294967296 && (s2 += Math.trunc(i2 / 4294967296), i2 >>>= 0), s2 >>>= 0;
    }
    return n2 ? Mt(i2, s2, e2, r2) : e2.call(r2, i2, s2);
  }
  function Mt(t2, e2, r2, n2) {
    return e2 = ~e2, t2 ? t2 = 1 + ~t2 : e2 += 1, r2.call(n2, t2 >>> 0, e2 >>> 0);
  }
  function $t(t2) {
    return Array.prototype.slice.call(t2);
  }
  function Ut(t2) {
    return (function(t3, e2 = `unexpected value ${t3}!`) {
      throw Error(e2);
    })(t2, "Unknown format requested type for int64");
  }
  var Bt = "function" == typeof BigInt ? BigInt.asIntN : void 0;
  var jt = "function" == typeof BigInt ? BigInt.asUintN : void 0;
  var Gt = Number.isSafeInteger;
  var Ht = Number.isFinite;
  var Vt = Math.trunc;
  var Wt = _t(0);
  function Kt(t2) {
    if ("number" != typeof t2) throw Error(`Value of float/double field must be a number, found ${typeof t2}: ${t2}`);
    return t2;
  }
  function Xt(t2) {
    return null == t2 || "number" == typeof t2 ? t2 : "NaN" === t2 || "Infinity" === t2 || "-Infinity" === t2 ? Number(t2) : void 0;
  }
  function zt(t2) {
    if (null != t2 && "boolean" != typeof t2) {
      var e2 = typeof t2;
      throw Error(`Expected boolean but got ${"object" != e2 ? e2 : t2 ? Array.isArray(t2) ? "array" : e2 : "null"}: ${t2}`);
    }
    return t2;
  }
  var Yt = /^-?([1-9][0-9]*|0)(\.[0-9]+)?$/;
  function qt(t2) {
    switch (typeof t2) {
      case "bigint":
        return true;
      case "number":
        return Ht(t2);
      case "string":
        return Yt.test(t2);
      default:
        return false;
    }
  }
  function Jt(t2) {
    if (null != t2) {
      if (!Ht(t2)) throw P("enum");
      t2 |= 0;
    }
    return t2;
  }
  function Zt(t2) {
    if (null == t2) return t2;
    if ("string" == typeof t2 && t2) t2 = +t2;
    else if ("number" != typeof t2) return;
    return Ht(t2) ? 0 | t2 : void 0;
  }
  function Qt(t2) {
    if (null == t2) return t2;
    if ("string" == typeof t2 && t2) t2 = +t2;
    else if ("number" != typeof t2) return;
    return Ht(t2) ? t2 >>> 0 : void 0;
  }
  function te(t2, e2) {
    if (e2 ??= 1024, !qt(t2)) throw P("int64");
    var r2 = typeof t2;
    switch (e2) {
      case 512:
        switch (r2) {
          case "string":
            return he(t2);
          case "bigint":
            return String(Bt(64, t2));
          default:
            return ae(t2);
        }
      case 1024:
        switch (r2) {
          case "string":
            return ue(t2);
          case "bigint":
            return _t(Bt(64, t2));
          default:
            return _t(Gt(t2) ? t2 : ae(t2));
        }
      case 0:
        switch (r2) {
          case "string":
            return he(t2);
          case "bigint":
            return _t(Bt(64, t2));
          default:
            return ie(t2);
        }
      default:
        return Ut(e2);
    }
  }
  function ee(t2) {
    return null == t2 ? t2 : te(t2);
  }
  function re(t2) {
    if ("-" === t2[0]) return false;
    var e2 = t2.length;
    return e2 < 20 || 20 === e2 && t2 <= "18446744073709551615";
  }
  function ne(t2) {
    var e2 = t2.length;
    return "-" === t2[0] ? e2 < 20 || 20 === e2 && t2 <= "-9223372036854775808" : e2 < 19 || 19 === e2 && t2 <= "9223372036854775807";
  }
  function ie(t2) {
    return t2 = Vt(t2), Gt(t2) ? t2 : Lt(t2, Rt);
  }
  function se(t2) {
    return (t2 = Vt(t2)) >= 0 && Gt(t2) ? t2 : Lt(t2, Ft);
  }
  function ae(t2) {
    return t2 = Vt(t2), Gt(t2) ? String(t2) : Lt(t2, Nt);
  }
  function oe(t2) {
    return (t2 = Vt(t2)) >= 0 && Gt(t2) ? String(t2) : Lt(t2, Ot);
  }
  function he(t2) {
    var e2 = Vt(Number(t2));
    return Gt(e2) ? String(e2) : (-1 !== (e2 = t2.indexOf(".")) && (t2 = t2.substring(0, e2)), ne(t2) ? t2 : Dt(t2, Nt));
  }
  function ue(t2) {
    var e2 = Vt(Number(t2));
    return Gt(e2) ? _t(e2) : (-1 !== (e2 = t2.indexOf(".")) && (t2 = t2.substring(0, e2)), D() ? _t(Bt(64, BigInt(t2))) : _t(ne(t2) ? t2 : Dt(t2, Nt)));
  }
  function ce(t2) {
    var e2 = Vt(Number(t2));
    return Gt(e2) && e2 >= 0 ? String(e2) : (-1 !== (e2 = t2.indexOf(".")) && (t2 = t2.substring(0, e2)), re(t2) ? t2 : Dt(t2, Ot));
  }
  function le(t2) {
    var e2 = typeof t2;
    return null == t2 ? t2 : "bigint" === e2 ? _t(Bt(64, t2)) : qt(t2) ? "string" === e2 ? ue(t2) : _t(Gt(t2) ? t2 : ae(t2)) : void 0;
  }
  function de(t2) {
    if (null == t2) return t2;
    var e2 = typeof t2;
    if ("bigint" === e2) return _t(Bt(64, t2));
    if (qt(t2)) {
      if ("string" === e2) return he(t2);
      if ("number" === e2) return ie(t2);
    }
  }
  function fe(t2) {
    if (null == t2 || "string" == typeof t2 || t2 instanceof F) return t2;
  }
  function pe(t2) {
    if ("string" != typeof t2) throw Error();
    return t2;
  }
  function me(t2) {
    if (null != t2 && "string" != typeof t2) throw Error();
    return t2;
  }
  function ge(t2) {
    return null == t2 || "string" == typeof t2 ? t2 : void 0;
  }
  function ve(t2, e2, r2, n2) {
    return st(t2) ? t2 : Array.isArray(t2) ? ((n2 = (r2 = 0 | t2[J]) | 32 & n2 | 2 & n2) !== r2 && tt(t2, n2), new e2(t2)) : (r2 ? 2 & n2 ? ((t2 = e2[j]) || (et((t2 = new e2()).B), t2 = e2[j] = t2), e2 = t2) : e2 = new e2() : e2 = void 0, e2);
  }
  function _e(t2, e2, r2) {
    return e2 ? te(t2, 1024) : le(t2) ?? (r2 ? Wt : void 0);
  }
  function ye(t2) {
    return t2;
  }
  var Ee = {};
  var we = (function() {
    try {
      return p(new class extends Map {
        constructor() {
          super();
        }
      }()), false;
    } catch {
      return true;
    }
  })();
  var Ae = class {
    constructor() {
      this.h = /* @__PURE__ */ new Map();
    }
    get(t2) {
      return this.h.get(t2);
    }
    set(t2, e2) {
      return this.h.set(t2, e2), this.size = this.h.size, this;
    }
    delete(t2) {
      return t2 = this.h.delete(t2), this.size = this.h.size, t2;
    }
    clear() {
      this.h.clear(), this.size = this.h.size;
    }
    has(t2) {
      return this.h.has(t2);
    }
    entries() {
      return this.h.entries();
    }
    keys() {
      return this.h.keys();
    }
    values() {
      return this.h.values();
    }
    forEach(t2, e2) {
      return this.h.forEach(t2, e2);
    }
    [Symbol.iterator]() {
      return this.entries();
    }
  };
  var be = we ? (Object.setPrototypeOf(Ae.prototype, Map.prototype), Object.defineProperties(Ae.prototype, { size: { value: 0, configurable: true, enumerable: true, writable: true } }), Ae) : class extends Map {
    constructor() {
      super();
    }
  };
  function Te(t2) {
    return t2;
  }
  function ke(t2) {
    if (2 & t2.N) throw Error("Cannot mutate an immutable Map");
  }
  var Se;
  var Le = class extends be {
    constructor(t2, e2, r2 = Te, n2 = Te) {
      super(), this.N = 0 | t2[J], this.P = e2, this.aa = r2, this.pa = this.P ? xe : n2;
      for (let i2 = 0; i2 < t2.length; i2++) {
        let s2 = t2[i2], a2 = r2(s2[0], false, true), o2 = s2[1];
        e2 ? void 0 === o2 && (o2 = null) : o2 = n2(s2[1], false, true, void 0, void 0, this.N), super.set(a2, o2);
      }
    }
    da(t2) {
      return rt(Array.from(super.entries(), t2));
    }
    clear() {
      ke(this), super.clear();
    }
    delete(t2) {
      return ke(this), super.delete(this.aa(t2, true, false));
    }
    entries() {
      if (this.P) {
        var t2 = super.keys();
        t2 = new ut(t2, Fe, this);
      } else t2 = super.entries();
      return t2;
    }
    values() {
      if (this.P) {
        var t2 = super.keys();
        t2 = new ut(t2, Le.prototype.get, this);
      } else t2 = super.values();
      return t2;
    }
    forEach(t2, e2) {
      this.P ? super.forEach((r2, n2, i2) => {
        t2.call(e2, i2.get(n2), n2, i2);
      }) : super.forEach(t2, e2);
    }
    set(t2, e2) {
      return ke(this), null == (t2 = this.aa(t2, true, false)) ? this : null == e2 ? (super.delete(t2), this) : super.set(t2, this.pa(e2, true, true, this.P, false, this.N));
    }
    Ka(t2) {
      var e2 = this.aa(t2[0], false, true);
      t2 = t2[1], t2 = this.P ? void 0 === t2 ? null : t2 : this.pa(t2, false, true, void 0, false, this.N), super.set(e2, t2);
    }
    has(t2) {
      return super.has(this.aa(t2, false, false));
    }
    get(t2) {
      t2 = this.aa(t2, false, false);
      var e2 = super.get(t2);
      if (void 0 !== e2) {
        var r2 = this.P;
        return r2 ? ((r2 = this.pa(e2, false, true, r2, this.Da, this.N)) !== e2 && super.set(t2, r2), r2) : e2;
      }
    }
    [Symbol.iterator]() {
      return this.entries();
    }
  };
  function xe(t2, e2, r2, n2, i2, s2) {
    return t2 = ve(t2, n2, r2, s2), i2 && (t2 = qe(t2)), t2;
  }
  function Fe(t2) {
    return [t2, this.get(t2)];
  }
  function Ie() {
    return Se ||= new Le(et([]), void 0, void 0, void 0, Ee);
  }
  function Re(t2) {
    return H ? t2[H] : void 0;
  }
  function Ce(t2, e2) {
    for (let r2 in t2) !isNaN(r2) && e2(t2, +r2, t2[r2]);
  }
  Le.prototype.toJSON = void 0;
  var Oe;
  var Pe;
  var Ne;
  var De = class {
  };
  function Me(t2, e2) {
    e2 < 100 || N(W, 1);
  }
  function $e(t2, e2, r2, n2) {
    var i2 = void 0 !== n2;
    n2 = !!n2;
    var s2, a2 = H;
    !i2 && M && a2 && (s2 = t2[a2]) && Ce(s2, Me), a2 = [];
    var o2 = t2.length;
    s2 = 4294967295;
    var h2 = false, u2 = !!(64 & e2), c2 = u2 ? 128 & e2 ? 0 : -1 : void 0;
    if (!(1 & e2)) {
      var l2 = o2 && t2[o2 - 1];
      null != l2 && "object" == typeof l2 && l2.constructor === Object ? s2 = --o2 : l2 = void 0, !u2 || 128 & e2 || i2 || (h2 = true, s2 = (Oe ?? ye)(s2 - c2, c2, t2, l2, void 0) + c2);
    }
    e2 = void 0;
    for (var d2 = 0; d2 < o2; d2++) {
      let i3 = t2[d2];
      if (null != i3 && null != (i3 = r2(i3, n2))) if (u2 && d2 >= s2) {
        let t3 = d2 - c2;
        (e2 ??= {})[t3] = i3;
      } else a2[d2] = i3;
    }
    if (l2) for (let t3 in l2) {
      if (null == (o2 = l2[t3]) || null == (o2 = r2(o2, n2))) continue;
      let i3;
      d2 = +t3, u2 && !Number.isNaN(d2) && (i3 = d2 + c2) < s2 ? a2[i3] = o2 : (e2 ??= {})[t3] = o2;
    }
    return e2 && (h2 ? a2.push(e2) : a2[s2] = e2), i2 && (r2 = H) && (t2 = Re(t2)) && t2 instanceof De && (a2[r2] = (function(t3) {
      var e3 = new De();
      return Ce(t3, (t4, r3, n3) => {
        e3[r3] = $t(n3);
      }), e3.h = t3.h, e3;
    })(t2)), a2;
  }
  function Ue(t2) {
    return t2[0] = Be(t2[0]), t2[1] = Be(t2[1]), t2;
  }
  function Be(t2) {
    switch (typeof t2) {
      case "number":
        return Number.isFinite(t2) ? t2 : "" + t2;
      case "bigint":
        return yt(t2) ? Number(t2) : "" + t2;
      case "boolean":
        return t2 ? 1 : 0;
      case "object":
        if (Array.isArray(t2)) {
          var e2 = 0 | t2[J];
          return 0 === t2.length && 1 & e2 ? void 0 : $e(t2, e2, Be);
        }
        if (st(t2)) return je(t2);
        if (t2 instanceof F) {
          if (null == (e2 = t2.h)) t2 = "";
          else if ("string" == typeof e2) t2 = e2;
          else {
            if (E) {
              for (var r2 = "", n2 = 0, i2 = e2.length - 10240; n2 < i2; ) r2 += String.fromCharCode.apply(null, e2.subarray(n2, n2 += 10240));
              r2 += String.fromCharCode.apply(null, n2 ? e2.subarray(n2) : e2), e2 = btoa(r2);
            } else {
              void 0 === r2 && (r2 = 0), _(), r2 = m[r2], n2 = Array(Math.floor(e2.length / 3)), i2 = r2[64] || "";
              let t3 = 0, u2 = 0;
              for (; t3 < e2.length - 2; t3 += 3) {
                var s2 = e2[t3], a2 = e2[t3 + 1], o2 = e2[t3 + 2], h2 = r2[s2 >> 2];
                s2 = r2[(3 & s2) << 4 | a2 >> 4], a2 = r2[(15 & a2) << 2 | o2 >> 6], o2 = r2[63 & o2], n2[u2++] = h2 + s2 + a2 + o2;
              }
              switch (h2 = 0, o2 = i2, e2.length - t3) {
                case 2:
                  o2 = r2[(15 & (h2 = e2[t3 + 1])) << 2] || i2;
                case 1:
                  e2 = e2[t3], n2[u2] = r2[e2 >> 2] + r2[(3 & e2) << 4 | h2 >> 4] + o2 + i2;
              }
              e2 = n2.join("");
            }
            t2 = t2.h = e2;
          }
          return t2;
        }
        return t2 instanceof Le ? t2 = 0 !== t2.size ? t2.da(Ue) : void 0 : void 0;
    }
    return t2;
  }
  function je(t2) {
    return $e(t2 = t2.B, 0 | t2[J], Be);
  }
  function Ge(t2, e2) {
    return He(t2, e2[0], e2[1]);
  }
  function He(t2, e2, r2, n2 = 0) {
    if (null == t2) {
      var i2 = 32;
      r2 ? (t2 = [r2], i2 |= 128) : t2 = [], e2 && (i2 = -16760833 & i2 | (1023 & e2) << 14);
    } else {
      if (!Array.isArray(t2)) throw Error("narr");
      if (i2 = 0 | t2[J], l && 1 & i2) throw Error("rfarr");
      if (2048 & i2 && !(2 & i2) && (function() {
        if (l) throw Error("carr");
        N(X, 5);
      })(), 256 & i2) throw Error("farr");
      if (64 & i2) return (i2 | n2) !== i2 && tt(t2, i2 | n2), t2;
      if (r2 && (i2 |= 128, r2 !== t2[0])) throw Error("mid");
      t: {
        i2 |= 64;
        var s2 = (r2 = t2).length;
        if (s2) {
          var a2 = s2 - 1;
          let t3 = r2[a2];
          if (null != t3 && "object" == typeof t3 && t3.constructor === Object) {
            if ((a2 -= e2 = 128 & i2 ? 0 : -1) >= 1024) throw Error("pvtlmt");
            for (var o2 in t3) (s2 = +o2) < a2 && (r2[s2 + e2] = t3[o2], delete t3[o2]);
            i2 = -16760833 & i2 | (1023 & a2) << 14;
            break t;
          }
        }
        if (e2) {
          if ((o2 = Math.max(e2, s2 - (128 & i2 ? 0 : -1))) > 1024) throw Error("spvt");
          i2 = -16760833 & i2 | (1023 & o2) << 14;
        }
      }
    }
    return tt(t2, 64 | i2 | n2), t2;
  }
  function Ve(t2, e2) {
    if ("object" != typeof t2) return t2;
    if (Array.isArray(t2)) {
      var r2 = 0 | t2[J];
      return 0 === t2.length && 1 & r2 ? void 0 : We(t2, r2, e2);
    }
    if (st(t2)) return Xe(t2);
    if (t2 instanceof Le) {
      if (2 & (e2 = t2.N)) return t2;
      if (!t2.size) return;
      if (r2 = et(t2.da()), t2.P) for (t2 = 0; t2 < r2.length; t2++) {
        let n2 = r2[t2], i2 = n2[1];
        i2 = null == i2 || "object" != typeof i2 ? void 0 : st(i2) ? Xe(i2) : Array.isArray(i2) ? We(i2, 0 | i2[J], !!(32 & e2)) : void 0, n2[1] = i2;
      }
      return r2;
    }
    return t2 instanceof F ? t2 : void 0;
  }
  function We(t2, e2, r2) {
    return 2 & e2 || (!r2 || 4096 & e2 || 16 & e2 ? t2 = Ye(t2, e2, false, r2 && !(16 & e2)) : (Q(t2, 34), 4 & e2 && Object.freeze(t2))), t2;
  }
  function Ke(t2, e2, r2) {
    return t2 = new t2.constructor(e2), r2 && (t2.j = ot), t2.o = ot, t2;
  }
  function Xe(t2) {
    var e2 = t2.B, r2 = 0 | e2[J];
    return at(t2, r2) ? t2 : tr(t2, e2, r2) ? Ke(t2, e2) : Ye(e2, r2);
  }
  function ze(t2) {
    var e2 = t2.B, r2 = 0 | e2[J];
    return tr(t2, e2, r2) ? Ke(t2, e2, true) : new t2.constructor(Ye(e2, r2, false));
  }
  function Ye(t2, e2, r2, n2) {
    return n2 ??= !!(34 & e2), t2 = $e(t2, e2, Ve, n2), n2 = 32, r2 && (n2 |= 2), tt(t2, e2 = 16769217 & e2 | n2), t2;
  }
  function qe(t2) {
    var e2 = t2.B, r2 = 0 | e2[J];
    return at(t2, r2) ? tr(t2, e2, r2) ? Ke(t2, e2, true) : new t2.constructor(Ye(e2, r2, false)) : t2;
  }
  function Je(t2) {
    if (t2.j !== ot) return false;
    var e2 = t2.B;
    return Q(e2 = Ye(e2, 0 | e2[J]), 2048), t2.B = e2, t2.j = void 0, t2.o = void 0, true;
  }
  function Ze(t2) {
    if (!Je(t2) && at(t2, 0 | t2.B[J])) throw Error();
  }
  function Qe(t2, e2) {
    void 0 === e2 && (e2 = 0 | t2[J]), 32 & e2 && !(4096 & e2) && tt(t2, 4096 | e2);
  }
  function tr(t2, e2, r2) {
    return !!(2 & r2) || !(!(32 & r2) || 4096 & r2) && (tt(e2, 2 | r2), t2.j = ot, true);
  }
  var er = _t(0);
  var rr = {};
  function nr(t2, e2, r2, n2) {
    if (null !== (e2 = ir(t2.B, e2, void 0, n2)) || r2 && t2.o !== ot) return e2;
  }
  function ir(t2, e2, r2, n2) {
    if (-1 === e2) return null;
    var i2 = e2 + (r2 ? 0 : -1), s2 = t2.length - 1;
    if (!(s2 < 1 + (r2 ? 0 : -1))) {
      if (i2 >= s2) {
        var a2 = t2[s2];
        if (null != a2 && "object" == typeof a2 && a2.constructor === Object) {
          r2 = a2[e2];
          var o2 = true;
        } else {
          if (i2 !== s2) return;
          r2 = a2;
        }
      } else r2 = t2[i2];
      if (n2 && null != r2) {
        if (null == (n2 = n2(r2))) return n2;
        if (!Object.is(n2, r2)) return o2 ? a2[e2] = n2 : t2[i2] = n2, n2;
      }
      return r2;
    }
  }
  function sr(t2, e2, r2, n2) {
    Ze(t2);
    var i2 = t2.B;
    return ar(i2, 0 | i2[J], e2, r2, n2), t2;
  }
  function ar(t2, e2, r2, n2, i2) {
    var s2 = r2 + (i2 ? 0 : -1), a2 = t2.length - 1;
    if (a2 >= 1 + (i2 ? 0 : -1) && s2 >= a2) {
      let i3 = t2[a2];
      if (null != i3 && "object" == typeof i3 && i3.constructor === Object) return i3[r2] = n2, e2;
    }
    return s2 <= a2 ? (t2[s2] = n2, e2) : (void 0 !== n2 && (r2 >= (a2 = (e2 ??= 0 | t2[J]) >> 14 & 1023 || 536870912) ? null != n2 && (t2[a2 + (i2 ? 0 : -1)] = { [r2]: n2 }) : t2[s2] = n2), e2);
  }
  function or(t2, e2) {
    return st(t2 = ir(t2.B, e2)) || Array.isArray(t2);
  }
  function hr(t2, e2, r2) {
    return or(t2, e2 = vr(t2, r2) === e2 ? e2 : -1);
  }
  function ur(t2, e2, r2, n2, i2) {
    var s2 = t2.B, a2 = 0 | s2[J];
    n2 = n2 && 4 !== n2 ? 1 !== n2 && (t2 ? at(t2, a2) : 2 & a2) ? 1 : n2 : 4, i2 = !!i2 || 3 === n2, 2 === n2 && Je(t2) && (a2 = 0 | (s2 = t2.B)[J]);
    var o2 = (t2 = lr(s2, e2)) === U ? 7 : 0 | t2[J], h2 = nt(o2, a2), u2 = !(4 & h2);
    if (u2) {
      let e3 = 0, n3 = 0;
      for (; e3 < t2.length; e3++) {
        let i3 = r2(t2[e3]);
        null != i3 && (t2[n3++] = i3);
      }
      n3 < e3 && (t2.length = n3), r2 = -513 & h2 | 4, h2 = r2 &= -1025, h2 &= -4097;
    }
    return h2 !== o2 && (tt(t2, h2), 2 & h2 && Object.freeze(t2)), cr(t2, h2, s2, a2, e2, n2, u2, i2);
  }
  function cr(t2, e2, r2, n2, i2, s2, a2, o2) {
    var h2 = e2, u2 = dr(e2);
    return u2 && 2 === s2 && (t2 = $t(t2), h2 = 0, e2 = Ir(e2, n2), n2 = ar(r2, n2, i2, t2), u2 = false), u2 || (1 === s2 || 4 === s2 && (2 & e2 || !(16 & e2) && 32 & n2) ? ((e2 |= !t2.length || a2 && !(4096 & e2) || 32 & n2 && !(4096 & e2 || 16 & e2) ? 2 : 256) !== h2 && tt(t2, e2), Object.freeze(t2)) : (o2 || (e2 |= 16), e2 !== h2 && tt(t2, e2))), 2 & e2 || !(4096 & e2 || 16 & e2) || Qe(r2, n2), t2;
  }
  function lr(t2, e2, r2) {
    return t2 = ir(t2, e2, r2), Array.isArray(t2) ? t2 : U;
  }
  function dr(t2) {
    return !!(2 & t2) && !!(4 & t2) || !!(256 & t2);
  }
  function fr(t2) {
    return ht(t2, true);
  }
  function pr(t2) {
    t2 = $t(t2);
    for (let e2 = 0; e2 < t2.length; e2++) {
      let r2 = t2[e2] = $t(t2[e2]);
      Array.isArray(r2[1]) && (r2[1] = et(r2[1]));
    }
    return rt(t2);
  }
  function mr(t2, e2, r2, n2) {
    Ze(t2), ar(t2 = t2.B, 0 | t2[J], e2, ("0" === n2 ? 0 === Number(r2) : r2 === n2) ? void 0 : r2);
  }
  function gr(t2, e2, r2) {
    if (2 & e2) throw Error();
    var n2 = dt(e2), i2 = lr(t2, r2, n2), s2 = i2 === U ? 7 : 0 | i2[J], a2 = nt(s2, e2);
    return (2 & a2 || dr(a2) || 16 & a2) && (a2 === s2 || dr(a2) || tt(i2, a2), i2 = $t(i2), s2 = 0, a2 = Ir(a2, e2), ar(t2, e2, r2, i2, n2)), (a2 &= -1549) !== s2 && tt(i2, a2), i2;
  }
  function vr(t2, e2) {
    return Er(_r(t2 = t2.B), t2, void 0, e2);
  }
  function _r(t2) {
    if (M) return t2[G] ?? (t2[G] = /* @__PURE__ */ new Map());
    if (G in t2) return t2[G];
    var e2 = /* @__PURE__ */ new Map();
    return Object.defineProperty(t2, G, { value: e2 }), e2;
  }
  function yr(t2, e2, r2, n2, i2) {
    var s2 = _r(t2), a2 = Er(s2, t2, e2, r2, i2);
    return a2 !== n2 && (a2 && (e2 = ar(t2, e2, a2, void 0, i2)), s2.set(r2, n2)), e2;
  }
  function Er(t2, e2, r2, n2, i2) {
    var s2 = t2.get(n2);
    if (null != s2) return s2;
    s2 = 0;
    for (let t3 = 0; t3 < n2.length; t3++) {
      let a2 = n2[t3];
      null != ir(e2, a2, i2) && (0 !== s2 && (r2 = ar(e2, r2, s2, void 0, i2)), s2 = a2);
    }
    return t2.set(n2, s2), s2;
  }
  function wr(t2, e2, r2) {
    var n2 = 0 | t2[J], i2 = dt(n2), s2 = ir(t2, r2, i2);
    if (st(s2)) {
      if (!at(s2)) return Je(s2), s2.B;
      var a2 = s2.B;
    } else Array.isArray(s2) && (a2 = s2, 2 & n2 && et(a2));
    if (a2) {
      let t3 = 0 | a2[J];
      2 & t3 && (a2 = Ye(a2, t3));
    }
    return (a2 = Ge(a2, e2)) !== s2 && ar(t2, n2, r2, a2, i2), a2;
  }
  function Ar(t2, e2, r2, n2, i2) {
    var s2 = false;
    if (n2 = (function(t3, e3, r3, n3) {
      return ir(t3, e3, r3, n3);
    })(t2, n2, i2, (t3) => {
      var n3 = ve(t3, r2, false, e2);
      return s2 = n3 !== t3 && null != n3, n3;
    }), null != n2) return s2 && !at(n2) && Qe(t2, e2), n2;
  }
  function br(t2, e2, r2, n2) {
    var i2 = t2.B, s2 = 0 | i2[J];
    if (null == (e2 = Ar(i2, s2, e2, r2, n2))) return e2;
    if (!at(t2, s2 = 0 | i2[J])) {
      let a2 = qe(e2);
      a2 !== e2 && (Je(t2) && (s2 = 0 | (i2 = t2.B)[J]), Qe(i2, s2 = ar(i2, s2, r2, e2 = a2, n2)));
    }
    return e2;
  }
  function Tr(t2, e2, r2, n2, i2, s2, a2, o2) {
    s2 = s2 && 4 !== s2 ? 1 !== s2 && (t2 ? at(t2, r2) : 2 & r2) ? 1 : s2 : 4, a2 = !!a2 || 3 === s2;
    var h2 = !!o2 && !(t2 ? at(t2, r2) : 2 & r2);
    (2 === s2 || h2) && t2 && Je(t2) && (r2 = 0 | (e2 = t2.B)[J]);
    var u2 = (t2 = lr(e2, i2)) === U ? 7 : 0 | t2[J], c2 = nt(u2, r2);
    if (o2 = !(4 & c2)) {
      var l2 = t2, d2 = r2;
      let e3 = !!(2 & c2);
      e3 && (d2 |= 2);
      let i3 = !e3, s3 = true, a3 = 0, o3 = 0;
      for (; a3 < l2.length; a3++) {
        let t3 = ve(l2[a3], n2, false, d2);
        if (t3 instanceof n2) {
          if (!e3) {
            let e4 = at(t3);
            i3 &&= !e4, s3 &&= e4;
          }
          l2[o3++] = t3;
        }
      }
      o3 < a3 && (l2.length = o3), c2 |= 4, c2 = s3 ? -4097 & c2 : 4096 | c2, c2 = i3 ? 8 | c2 : -9 & c2;
    }
    if (c2 !== u2 && (tt(t2, c2), 2 & c2 && Object.freeze(t2)), h2 && !(8 & c2 || !t2.length && (1 === s2 || 4 === s2 && (2 & c2 || !(16 & c2) && 32 & r2)))) {
      for (dr(c2) && (t2 = $t(t2), c2 = Ir(c2, r2), r2 = ar(e2, r2, i2, t2)), n2 = t2, h2 = c2, u2 = 0; u2 < n2.length; u2++) (l2 = n2[u2]) !== (c2 = qe(l2)) && (n2[u2] = c2);
      h2 |= 8, tt(t2, c2 = h2 = n2.length ? 4096 | h2 : -4097 & h2);
    }
    return cr(t2, c2, e2, r2, i2, s2, o2, a2);
  }
  function kr(t2, e2, r2) {
    var n2 = t2.B;
    return Tr(t2, n2, 0 | n2[J], e2, r2, void 0, false, true);
  }
  function Sr(t2) {
    return null == t2 && (t2 = void 0), t2;
  }
  function Lr(t2, e2, r2, n2, i2) {
    return sr(t2, r2, n2 = Sr(n2), i2), n2 && !at(n2) && Qe(t2.B), t2;
  }
  function xr(t2, e2, r2, n2) {
    t: {
      var i2 = n2 = Sr(n2);
      Ze(t2);
      let s2 = t2.B, a2 = 0 | s2[J];
      if (null == i2) {
        let t3 = _r(s2);
        if (Er(t3, s2, a2, r2) !== e2) break t;
        t3.set(r2, 0);
      } else a2 = yr(s2, a2, r2, e2);
      ar(s2, a2, e2, i2);
    }
    return n2 && !at(n2) && Qe(t2.B), t2;
  }
  function Fr(t2, e2, r2) {
    Ze(t2);
    var n2 = t2.B, i2 = 0 | n2[J];
    if (null == r2) ar(n2, i2, e2);
    else {
      var s2 = r2 === U ? 7 : 0 | r2[J], a2 = s2, o2 = dr(s2), h2 = o2 || Object.isFrozen(r2), u2 = true, c2 = true;
      for (let t3 = 0; t3 < r2.length; t3++) {
        var l2 = r2[t3];
        o2 || (l2 = at(l2), u2 &&= !l2, c2 &&= l2);
      }
      o2 || (s2 = u2 ? 13 : 5, s2 = c2 ? -4097 & s2 : 4096 | s2), h2 && s2 === a2 || (r2 = $t(r2), a2 = 0, s2 = Ir(s2, i2)), s2 !== a2 && tt(r2, s2), i2 = ar(n2, i2, e2, r2), 2 & s2 || !(4096 & s2 || 16 & s2) || Qe(n2, i2);
    }
    return t2;
  }
  function Ir(t2, e2) {
    return -273 & (2 & e2 ? 2 | t2 : -3 & t2);
  }
  function Rr(t2, e2, r2, n2) {
    Ze(t2);
    var i2 = t2.B;
    t2 = Tr(t2, i2, 0 | i2[J], r2, e2, 2, true), n2 = null != n2 ? n2 : new r2(), t2.push(n2), e2 = r2 = t2 === U ? 7 : 0 | t2[J], (n2 = at(n2)) ? (r2 &= -9, 1 === t2.length && (r2 &= -4097)) : r2 |= 4096, r2 !== e2 && tt(t2, r2), n2 || Qe(i2);
  }
  function Cr(t2, e2, r2) {
    return Zt(nr(t2, e2, r2));
  }
  function Or(t2, e2) {
    return nr(t2, e2, void 0, Xt) ?? 0;
  }
  function Pr(t2, e2, r2, n2) {
    return br(t2, e2, r2 = vr(t2, n2) === r2 ? r2 : -1, void 0);
  }
  function Nr(t2, e2, r2) {
    if (null != r2) {
      if ("number" != typeof r2) throw P("int32");
      if (!Ht(r2)) throw P("int32");
      r2 |= 0;
    }
    sr(t2, e2, r2);
  }
  function Dr(t2, e2, r2) {
    return sr(t2, e2, null == r2 ? r2 : (function(t3) {
      if (r3 ??= 1024, !qt(t3)) throw P("uint64");
      var e3 = typeof t3;
      switch (r3) {
        case 512:
          switch (e3) {
            case "string":
              return ce(t3);
            case "bigint":
              return String(jt(64, t3));
            default:
              return oe(t3);
          }
        case 1024:
          switch (e3) {
            case "string":
              var r3 = Vt(Number(t3));
              return Gt(r3) && r3 >= 0 ? t3 = _t(r3) : (-1 !== (r3 = t3.indexOf(".")) && (t3 = t3.substring(0, r3)), t3 = D() ? _t(jt(64, BigInt(t3))) : _t(re(t3) ? t3 : Dt(t3, Ot))), t3;
            case "bigint":
              return _t(jt(64, t3));
            default:
              return _t(t3 >= 0 && Gt(t3) ? t3 : oe(t3));
          }
        case 0:
          switch (e3) {
            case "string":
              return ce(t3);
            case "bigint":
              return _t(jt(64, t3));
            default:
              return se(t3);
          }
        default:
          return Ut(r3);
      }
    })(r2));
  }
  function Mr(t2, e2, r2) {
    sr(t2, e2, null == r2 ? r2 : Kt(r2));
  }
  function $r(t2, e2, r2) {
    mr(t2, e2, me(r2), "");
  }
  function Ur(t2, e2, r2) {
    {
      Ze(t2);
      let a2 = t2.B, o2 = 0 | a2[J];
      if (null == r2) ar(a2, o2, e2);
      else {
        var n2 = t2 = r2 === U ? 7 : 0 | r2[J], i2 = dr(t2), s2 = i2 || Object.isFrozen(r2);
        for (i2 || (t2 = 0), s2 || (r2 = $t(r2), n2 = 0, t2 = Ir(t2, o2), s2 = false), t2 |= 5, t2 |= (4 & t2 ? 512 & t2 ? 512 : 1024 & t2 ? 1024 : 0 : void 0) ?? 1024, i2 = 0; i2 < r2.length; i2++) {
          let e3 = r2[i2], a3 = pe(e3);
          Object.is(e3, a3) || (s2 && (r2 = $t(r2), n2 = 0, t2 = Ir(t2, o2), s2 = false), r2[i2] = a3);
        }
        t2 !== n2 && (s2 && (r2 = $t(r2), t2 = Ir(t2, o2)), tt(r2, t2)), ar(a2, o2, e2, r2);
      }
    }
  }
  function Br(t2, e2, r2) {
    Ze(t2), ur(t2, e2, ge, 2, true).push(pe(r2));
  }
  var jr = class {
    constructor(t2, e2, r2) {
      if (this.buffer = t2, r2 && !e2) throw Error();
      this.h = e2;
    }
  };
  function Gr(t2, e2) {
    if ("string" == typeof t2) return new jr(T(t2), e2);
    if (Array.isArray(t2)) return new jr(new Uint8Array(t2), e2);
    if (t2.constructor === Uint8Array) return new jr(t2, false);
    if (t2.constructor === ArrayBuffer) return t2 = new Uint8Array(t2), new jr(t2, false);
    if (t2.constructor === F) return e2 = L(t2) || new Uint8Array(0), new jr(e2, true, t2);
    if (t2 instanceof Uint8Array) return t2 = t2.constructor === Uint8Array ? t2 : new Uint8Array(t2.buffer, t2.byteOffset, t2.byteLength), new jr(t2, false);
    throw Error();
  }
  function Hr(t2, e2) {
    var r2 = 0, n2 = 0, i2 = 0, s2 = t2.j, a2 = t2.h;
    do {
      var o2 = s2[a2++];
      r2 |= (127 & o2) << i2, i2 += 7;
    } while (i2 < 32 && 128 & o2);
    if (i2 > 32) for (n2 |= (127 & o2) >> 4, i2 = 3; i2 < 32 && 128 & o2; i2 += 7) n2 |= (127 & (o2 = s2[a2++])) << i2;
    if (Zr(t2, a2), !(128 & o2)) return e2(r2 >>> 0, n2 >>> 0);
    throw Error();
  }
  function Vr(t2) {
    for (var e2 = 0, r2 = t2.h, n2 = r2 + 10, i2 = t2.j; r2 < n2; ) {
      let n3 = i2[r2++];
      if (e2 |= n3, !(128 & n3)) return Zr(t2, r2), !!(127 & e2);
    }
    throw Error();
  }
  function Wr(t2) {
    return Kr(t2, false);
  }
  function Kr(t2, e2) {
    var r2 = t2.j, n2 = t2.h, i2 = r2[n2++], s2 = 127 & i2;
    if (128 & i2 && (s2 |= (127 & (i2 = r2[n2++])) << 7, 128 & i2 && (s2 |= (127 & (i2 = r2[n2++])) << 14, 128 & i2 && (s2 |= (127 & (i2 = r2[n2++])) << 21, 128 & i2)))) {
      if (s2 |= (i2 = r2[n2++]) << 28, e2) {
        if (240 & i2) throw Error();
      } else if (128 & i2 && 128 & r2[n2++] && 128 & r2[n2++] && 128 & r2[n2++] && 128 & r2[n2++] && 128 & r2[n2++]) throw Error();
    }
    return Zr(t2, n2), s2;
  }
  function Xr(t2) {
    return Wr(t2) >>> 0;
  }
  function zr(t2) {
    return Hr(t2, Ct);
  }
  function Yr(t2) {
    var e2 = t2.j, r2 = t2.h, n2 = e2[r2 + 0], i2 = e2[r2 + 1], s2 = e2[r2 + 2];
    return e2 = e2[r2 + 3], Zr(t2, t2.h + 4), (n2 | i2 << 8 | s2 << 16 | e2 << 24) >>> 0;
  }
  function qr(t2) {
    var e2 = Yr(t2);
    t2 = 2 * (e2 >> 31) + 1;
    var r2 = e2 >>> 23 & 255;
    return e2 &= 8388607, 255 == r2 ? e2 ? NaN : t2 * (1 / 0) : 0 == r2 ? 1401298464324817e-60 * t2 * e2 : t2 * Math.pow(2, r2 - 150) * (e2 + 8388608);
  }
  function Jr(t2) {
    return Wr(t2);
  }
  function Zr(t2, e2) {
    if (t2.h = e2, e2 > t2.i) throw Error();
  }
  function Qr(t2, e2) {
    if (e2 < 0) throw Error();
    var r2 = t2.h;
    if ((e2 = r2 + e2) > t2.i) throw Error();
    return t2.h = e2, r2;
  }
  function tn(t2, e2) {
    if (0 == e2) return I();
    var r2 = Qr(t2, e2);
    return t2.fa && t2.v ? r2 = t2.j.subarray(r2, r2 + e2) : (t2 = t2.j, r2 = r2 === (e2 = r2 + e2) ? new Uint8Array(0) : St ? t2.slice(r2, e2) : new Uint8Array(t2.subarray(r2, e2))), 0 == r2.length ? I() : new F(r2, S);
  }
  var en = class {
    constructor(t2, e2, r2, n2) {
      this.j = null, this.v = false, this.h = this.i = this.o = 0, this.init(t2, e2, r2, n2);
    }
    init(t2, e2, r2, { fa: n2 = false, oa: i2 = false } = {}) {
      this.fa = n2, this.oa = i2, t2 && (t2 = Gr(t2, this.oa), this.j = t2.buffer, this.v = t2.h, this.o = e2 || 0, this.i = void 0 !== r2 ? this.o + r2 : this.j.length, this.h = this.o);
    }
    clear() {
      this.j = null, this.v = false, this.h = this.i = this.o = 0, this.fa = false;
    }
  };
  var rn = [];
  var nn = 0;
  function sn(t2, e2, r2, n2) {
    if (mn.length) {
      let i2 = mn.pop();
      return i2.C(n2), i2.h.init(t2, e2, r2, n2), i2;
    }
    return new pn(t2, e2, r2, n2);
  }
  function an(t2) {
    t2.h.clear(), t2.i = -1, t2.j = -1, mn.length < 100 && mn.push(t2);
  }
  function on(t2) {
    var e2 = t2.h;
    if (e2.h == e2.i) return false;
    t2.o = t2.h.h;
    var r2 = d ? Kr(t2.h, true) >>> 0 : Xr(t2.h);
    if (e2 = r2 >>> 3, !((r2 &= 7) >= 0 && r2 <= 5)) throw Error();
    if (e2 < 1) throw Error();
    return t2.i = e2, t2.j = r2, true;
  }
  function hn(t2) {
    try {
      switch (t2.j) {
        case 0:
          0 != t2.j ? hn(t2) : Vr(t2.h);
          break;
        case 1:
          var e2 = t2.h;
          Zr(e2, e2.h + 8);
          break;
        case 2:
          if (2 != t2.j) hn(t2);
          else {
            var r2 = Xr(t2.h), n2 = t2.h;
            Zr(n2, n2.h + r2);
          }
          break;
        case 5:
          var i2 = t2.h;
          Zr(i2, i2.h + 4);
          break;
        case 3:
          un();
          let s2 = t2.i;
          try {
            for (; ; ) {
              if (!on(t2)) throw Error();
              if (4 == t2.j) {
                if (t2.i != s2) throw Error();
                break;
              }
              hn(t2);
            }
          } catch (t3) {
            if (t3 instanceof RangeError) throw new SyntaxError();
            throw t3;
          } finally {
            nn > 0 && nn--;
          }
          break;
        default:
          throw Error();
      }
    } catch (t3) {
      if (t3 instanceof RangeError) throw new SyntaxError();
      throw t3;
    }
  }
  function un() {
    if (nn >= 100) throw new SyntaxError();
    nn++;
  }
  function cn(t2, e2, r2) {
    var n2 = t2.h.i, i2 = Xr(t2.h), s2 = (i2 = t2.h.h + i2) - n2;
    if (s2 <= 0 && (t2.h.i = i2, r2(e2, t2, void 0, void 0, void 0), s2 = i2 - t2.h.h), s2) throw Error();
    return t2.h.h = i2, t2.h.i = n2, e2;
  }
  function ln(t2) {
    var e2 = Xr(t2.h), r2 = Qr(t2 = t2.h, e2);
    if (t2 = t2.j, h) {
      var a2, u2 = t2;
      (a2 = s) || (a2 = s = new TextDecoder("utf-8", { fatal: true })), e2 = r2 + e2, u2 = 0 === r2 && e2 === u2.length ? u2 : u2.subarray(r2, e2);
      try {
        var c2 = a2.decode(u2);
      } catch (t3) {
        if (void 0 === o) {
          try {
            a2.decode(new Uint8Array([128]));
          } catch (t4) {
          }
          try {
            a2.decode(new Uint8Array([97])), o = true;
          } catch (t4) {
            o = false;
          }
        }
        throw !o && (s = void 0), t3;
      }
    } else {
      e2 = (c2 = r2) + e2, r2 = [];
      let s2, o2 = null;
      for (; c2 < e2; ) {
        var l2 = t2[c2++];
        l2 < 128 ? r2.push(l2) : l2 < 224 ? c2 >= e2 ? n() : (s2 = t2[c2++], l2 < 194 || 128 != (192 & s2) ? (c2--, n()) : r2.push((31 & l2) << 6 | 63 & s2)) : l2 < 240 ? c2 >= e2 - 1 ? n() : (s2 = t2[c2++], 128 != (192 & s2) || 224 === l2 && s2 < 160 || 237 === l2 && s2 >= 160 || 128 != (192 & (a2 = t2[c2++])) ? (c2--, n()) : r2.push((15 & l2) << 12 | (63 & s2) << 6 | 63 & a2)) : l2 <= 244 ? c2 >= e2 - 2 ? n() : (s2 = t2[c2++], 128 != (192 & s2) || s2 - 144 + (l2 << 28) >> 30 || 128 != (192 & (a2 = t2[c2++])) || 128 != (192 & (u2 = t2[c2++])) ? (c2--, n()) : (l2 = (7 & l2) << 18 | (63 & s2) << 12 | (63 & a2) << 6 | 63 & u2, l2 -= 65536, r2.push(55296 + (l2 >> 10 & 1023), 56320 + (1023 & l2)))) : n(), r2.length >= 8192 && (o2 = i(o2, r2), r2.length = 0);
      }
      c2 = i(o2, r2);
    }
    return c2;
  }
  function dn(t2) {
    var e2 = Xr(t2.h);
    return tn(t2.h, e2);
  }
  function fn(t2, e2, r2) {
    var n2 = Xr(t2.h);
    for (n2 = t2.h.h + n2; t2.h.h < n2; ) r2.push(e2(t2.h));
  }
  var pn = class {
    constructor(t2, e2, r2, n2) {
      if (rn.length) {
        let i2 = rn.pop();
        i2.init(t2, e2, r2, n2), t2 = i2;
      } else t2 = new en(t2, e2, r2, n2);
      this.h = t2, this.o = this.h.h, this.j = this.i = -1, this.C(n2);
    }
    C({ ua: t2 = false } = {}) {
      this.ua = t2;
    }
  };
  var mn = [];
  function gn(t2, e2) {
    return new En(t2, e2);
  }
  function vn(t2, e2) {
    return new In(t2, e2);
  }
  function _n(t2) {
    return new En(4294967295 & t2, Math.floor(t2 / 4294967296));
  }
  var yn;
  var En = class {
    constructor(t2, e2) {
      this.j = t2 >>> 0, this.h = e2 >>> 0;
    }
  };
  function wn(t2) {
    return new In(4294967295 & t2, Math.floor(t2 / 4294967296));
  }
  var An;
  var bn;
  var Tn;
  var kn;
  var Sn;
  var Ln;
  var xn;
  var Fn;
  var In = class {
    constructor(t2, e2) {
      this.j = t2 >>> 0, this.h = e2 >>> 0;
    }
  };
  function Rn(t2, e2, r2) {
    return "undefined" != typeof BigInt64Array ? (xn || (xn = new BigInt64Array(1), Fn = new Uint32Array(xn.buffer), xn[0] = BigInt(1), Ln = 1 === Fn[0]), xn[0] = t2, new e2(Fn[t2 = Ln ? 0 : 1], Fn[1 - t2])) : (Sn || (bn = BigInt(Number.MIN_SAFE_INTEGER), Tn = BigInt(Number.MAX_SAFE_INTEGER), kn = BigInt(4294967295), Sn = BigInt(32)), t2 >= bn && t2 <= Tn ? r2(Number(t2)) : (t2 = BigInt.asUintN(64, t2), new e2(Number(t2 & kn), Number(t2 >> Sn))));
  }
  function Cn(t2, e2, r2) {
    for (; r2 > 0 || e2 > 127; ) t2.h.push(127 & e2 | 128), e2 = (e2 >>> 7 | r2 << 25) >>> 0, r2 >>>= 7;
    t2.h.push(e2);
  }
  function On(t2, e2) {
    t2.h.push(e2 >>> 0 & 255), t2.h.push(e2 >>> 8 & 255), t2.h.push(e2 >>> 16 & 255), t2.h.push(e2 >>> 24 & 255);
  }
  function Pn(t2, e2) {
    for (; e2 > 127; ) t2.h.push(127 & e2 | 128), e2 >>>= 7;
    t2.h.push(e2);
  }
  function Nn(t2, e2) {
    if (e2 >= 0) Pn(t2, e2);
    else {
      for (let r2 = 0; r2 < 9; r2++) t2.h.push(127 & e2 | 128), e2 >>= 7;
      t2.h.push(1);
    }
  }
  var Dn = class {
    constructor() {
      this.h = [];
    }
    length() {
      return this.h.length;
    }
    end() {
      var t2 = this.h;
      return this.h = [], t2;
    }
  };
  function Mn(t2, e2) {
    Cn(this, t2, e2);
  }
  function $n(t2, e2) {
    var r2 = e2 >> 31;
    Cn(this, (t2 << 1 ^ r2) >>> 0, e2 = ((e2 << 1 | t2 >>> 31) ^ r2) >>> 0);
  }
  function Un(t2, e2) {
    0 !== e2.length && (t2.i.push(e2), t2.j += e2.length);
  }
  function Bn(t2, e2, r2) {
    Pn(t2.h, 8 * e2 + r2);
  }
  function jn(t2, e2) {
    return Bn(t2, e2, 2), e2 = t2.h.end(), Un(t2, e2), e2.push(t2.j), e2;
  }
  function Gn(t2, e2) {
    var r2 = e2.pop();
    for (r2 = t2.j + t2.h.length() - r2; r2 > 127; ) e2.push(127 & r2 | 128), r2 >>>= 7, t2.j++;
    e2.push(r2), t2.j++;
  }
  function Hn(t2, e2, r2) {
    if (null != r2) switch (Bn(t2, e2, 0), typeof r2) {
      case "number":
        Lt(r2, Mn, t2.h);
        break;
      case "bigint":
        e2 = Rn(r2, In, wn), Cn(t2.h, e2.j, e2.h);
        break;
      default:
        e2 = r2 ? /^-?\d+$/.test(r2) ? Dt(r2, vn) : null : An ||= new In(0, 0), Cn(t2.h, e2.j, e2.h);
    }
  }
  function Vn(t2, e2, r2) {
    Bn(t2, e2, 2), Pn(t2.h, r2.length), Un(t2, t2.h.end()), Un(t2, r2);
  }
  function Wn(t2, e2, r2, n2) {
    null != r2 && (e2 = jn(t2, e2), n2(r2, t2), Gn(t2, e2));
  }
  var Kn = class {
    constructor() {
      this.i = [], this.j = 0, this.h = new Dn();
    }
  };
  function Xn() {
    var t2 = class {
      constructor() {
        throw Error();
      }
    };
    return Object.setPrototypeOf(t2, t2.prototype), t2;
  }
  var zn = Xn();
  var Yn = Xn();
  var qn = Xn();
  var Jn = Xn();
  var Zn = Xn();
  var Qn = Xn();
  var ti = Xn();
  var ei = Xn();
  var ri = Xn();
  var ni = Xn();
  var ii = Xn();
  var si = Xn();
  function ai(t2, e2, r2) {
    var n2 = t2.B;
    H && H in n2 && (n2 = n2[H]) && delete n2[e2.h], n2 = dt(0 | t2.B[J]), e2.j ? e2.o(t2, e2.j, e2.h, r2, n2) : e2.o(t2, e2.h, r2, n2);
  }
  var oi = class {
    constructor(t2, e2) {
      this.B = He(t2, e2, void 0, 2048);
    }
    toJSON() {
      return je(this);
    }
    v() {
      var t2 = Io, e2 = this.B, r2 = t2.h, n2 = H;
      return M && n2 && null != e2[n2]?.[r2] && N(V, 3), e2 = dt(0 | this.B[J]), t2.j ? t2.i(this, t2.j, t2.h, e2) : t2.i(this, t2.h, t2.defaultValue, e2);
    }
  };
  oi.prototype[z] = it, oi.prototype.toString = function() {
    return this.B.toString();
  };
  var hi = class {
    constructor(t2, e2, r2) {
      this.h = t2, this.j = e2, t2 = zn, this.i = !!t2 && r2 === t2 || false;
    }
  };
  function ui(t2, e2) {
    return new hi(t2, e2, zn);
  }
  function ci(t2, e2, r2, n2, i2) {
    Wn(t2, r2, Ai(e2, n2), i2);
  }
  var li;
  var di;
  var fi = ui(function(t2, e2, r2, n2, i2) {
    return 2 === t2.j && (cn(t2, wr(e2, n2, r2), i2), true);
  }, ci);
  var pi = ui(function(t2, e2, r2, n2, i2) {
    return 2 === t2.j && (cn(t2, wr(e2, n2, r2), i2), true);
  }, ci);
  var mi = Symbol();
  var gi = Symbol();
  var vi = Symbol();
  var _i = Symbol();
  var yi = Symbol();
  function Ei(t2, e2, r2, n2) {
    var i2 = n2[t2];
    if (i2) return i2;
    (i2 = {}).Ca = n2, i2.ba = (function(t3) {
      switch (typeof t3) {
        case "boolean":
          return Pe ||= [0, void 0, true];
        case "number":
          return t3 > 0 ? void 0 : 0 === t3 ? Ne ||= [0, void 0] : [-t3, void 0];
        case "string":
          return [0, t3];
        case "object":
          return t3;
      }
    })(n2[0]);
    var s2 = n2[1], a2 = 1;
    s2 && s2.constructor === Object && (i2.extensions = s2, "function" == typeof (s2 = n2[++a2]) && s2.length > 0 && (i2.va = true, li ??= s2, di ??= n2[a2 + 1], s2 = n2[a2 += 2]));
    for (var o2 = {}; s2 && Array.isArray(s2) && s2.length && "number" == typeof s2[0] && s2[0] > 0; ) {
      for (var h2 = 0; h2 < s2.length; h2++) o2[s2[h2]] = s2;
      s2 = n2[++a2];
    }
    for (h2 = 1; void 0 !== s2; ) {
      let t3;
      "number" == typeof s2 && (h2 += s2, s2 = n2[++a2]);
      var u2 = void 0;
      if (s2 instanceof hi ? t3 = s2 : (t3 = fi, a2--), t3?.i) {
        s2 = n2[++a2], u2 = n2;
        var c2 = a2;
        "function" == typeof s2 && (s2 = s2(), u2[c2] = s2), u2 = s2;
      }
      for (c2 = h2 + 1, "number" == typeof (s2 = n2[++a2]) && s2 < 0 && (c2 -= s2, s2 = n2[++a2]); h2 < c2; h2++) {
        let n3 = o2[h2];
        u2 ? r2(i2, h2, t3, u2, n3) : e2(i2, h2, t3, n3);
      }
    }
    return n2[t2] = i2;
  }
  function wi(t2) {
    return Array.isArray(t2) ? t2[0] instanceof hi ? t2 : [pi, t2] : [t2, void 0];
  }
  function Ai(t2, e2) {
    return t2 instanceof oi ? t2.B : Array.isArray(t2) ? Ge(t2, e2) : void 0;
  }
  function bi(t2, e2, r2, n2) {
    var i2 = r2.h;
    t2[e2] = n2 ? (t3, e3, r3) => i2(t3, e3, r3, n2) : i2;
  }
  function Ti(t2, e2, r2, n2, i2) {
    var s2, a2, o2 = r2.h;
    t2[e2] = (t3, e3, r3) => o2(t3, e3, r3, a2 ||= Ei(gi, bi, Ti, n2).ba, s2 ||= ki(n2), i2);
  }
  function ki(t2) {
    var e2 = t2[vi];
    if (null != e2) return e2;
    var r2 = Ei(gi, bi, Ti, t2);
    return e2 = r2.va ? (t3, e3) => li(t3, e3, r2) : (t3, e3) => {
      t: {
        un();
        try {
          for (; on(e3) && 4 != e3.j; ) {
            let h3 = e3.i, u3 = r2[h3];
            if (null == u3) {
              let t4 = r2.extensions;
              if (t4) {
                let e4 = t4[h3];
                if (e4) {
                  let t5 = Li(e4);
                  null != t5 && (u3 = r2[h3] = t5);
                }
              }
            }
            if (null == u3 || !u3(e3, t3, h3)) {
              var n2 = e3;
              let r3 = n2.o;
              if (hn(n2), n2.ua) var i2 = void 0;
              else {
                let t4 = n2.h.h - r3;
                n2.h.h = r3, i2 = tn(n2.h, t4);
              }
              n2 = void 0;
              var s2 = t3, a2 = h3, o2 = i2;
              o2 && ((n2 = s2[H] ?? (s2[H] = new De()))[a2] ?? (n2[a2] = [])).push(o2);
            }
          }
          let u2 = Re(t3);
          u2 && (u2.h = r2.Ca[yi]);
          var h2 = true;
          break t;
        } catch (t4) {
          if (t4 instanceof RangeError) throw new SyntaxError();
          throw t4;
        } finally {
          nn > 0 && nn--;
        }
        h2 = void 0;
      }
      return h2;
    }, t2[vi] = e2, t2[yi] = Si.bind(t2), e2;
  }
  function Si(t2, e2, r2, n2) {
    var i2 = this[gi], s2 = this[vi], a2 = Ge(void 0, i2.ba), o2 = Re(t2);
    if (o2) {
      var h2 = false, u2 = i2.extensions;
      if (u2) {
        if (i2 = (e3, r3, i3) => {
          if (0 !== i3.length) if (u2[r3]) for (let t3 of i3) {
            e3 = sn(t3);
            try {
              h2 = true, s2(a2, e3);
            } finally {
              an(e3);
            }
          }
          else n2?.(t2, r3, i3);
        }, null == e2) Ce(o2, i2);
        else if (null != o2) {
          let t3 = o2[e2];
          t3 && i2(o2, e2, t3);
        }
        if (h2) {
          let n3 = 0 | t2[J];
          if (2 & n3 && 2048 & n3 && !r2?.Qa) throw Error();
          let i3 = dt(n3), s3 = (e3, s4) => {
            if (null != ir(t2, e3, i3)) {
              if (1 === r2?.Pa) return;
              throw Error();
            }
            null != s4 && (n3 = ar(t2, n3, e3, s4, i3)), delete o2[e3];
          };
          null == e2 ? ct(a2, 0 | a2[J], (t3, e3) => {
            s3(t3, e3);
          }) : s3(e2, ir(a2, e2, i3));
        }
      }
    }
  }
  function Li(t2) {
    var e2 = (t2 = wi(t2))[0].h;
    if (t2 = t2[1]) {
      let r2 = ki(t2), n2 = Ei(gi, bi, Ti, t2).ba;
      return (t3, i2, s2) => e2(t3, i2, s2, n2, r2);
    }
    return e2;
  }
  function xi(t2, e2, r2) {
    t2[e2] = r2.j;
  }
  function Fi(t2, e2, r2, n2) {
    var i2, s2, a2 = r2.j;
    t2[e2] = (t3, e3, r3) => a2(t3, e3, r3, s2 ||= Ei(mi, xi, Fi, n2).ba, i2 ||= Ii(n2));
  }
  function Ii(t2) {
    var e2 = t2[_i];
    if (!e2) {
      let r2 = Ei(mi, xi, Fi, t2);
      e2 = (t3, e3) => Ri(t3, e3, r2), t2[_i] = e2;
    }
    return e2;
  }
  function Ri(t2, e2, r2) {
    ct(t2, 0 | t2[J], (t3, n2) => {
      if (null != n2) {
        var i2 = (function(t4, e3) {
          var r3 = t4[e3];
          if (r3) return r3;
          if ((r3 = t4.extensions) && (r3 = r3[e3])) {
            var n3 = (r3 = wi(r3))[0].j;
            if (r3 = r3[1]) {
              let e4 = Ii(r3), i3 = Ei(mi, xi, Fi, r3).ba;
              r3 = t4.va ? di(i3, e4) : (t5, r4, s2) => n3(t5, r4, s2, i3, e4);
            } else r3 = n3;
            return t4[e3] = r3;
          }
        })(r2, t3);
        i2 ? i2(e2, n2, t3) : t3 < 500 || N(K, 3);
      }
    }), (t2 = Re(t2)) && Ce(t2, (t3, r3, n2) => {
      for (Un(e2, e2.h.end()), t3 = 0; t3 < n2.length; t3++) Un(e2, L(n2[t3]) || new Uint8Array(0));
    });
  }
  var Ci = _t(0);
  function Oi(t2, e2, r2) {
    if (Array.isArray(e2)) {
      var n2 = 0 | e2[J];
      if (4 & n2) return e2;
      for (var i2 = 0, s2 = 0; i2 < e2.length; i2++) {
        let r3 = t2(e2[i2]);
        null != r3 && (e2[s2++] = r3);
      }
      return s2 < i2 && (e2.length = s2), t2 = 1 | n2, r2 && (t2 = -1537 & t2 | 4), t2 !== n2 && tt(e2, t2), r2 && 2 & t2 && Object.freeze(e2), e2;
    }
  }
  var Pi = (t2, e2) => {
    var r2 = new Kn();
    Ri(t2.B, r2, Ei(mi, xi, Fi, e2)), Un(r2, r2.h.end()), t2 = new Uint8Array(r2.j);
    var n2 = (e2 = r2.i).length, i2 = 0;
    for (let r3 = 0; r3 < n2; r3++) {
      let n3 = e2[r3];
      t2.set(n3, i2), i2 += n3.length;
    }
    return r2.i = [t2], t2;
  };
  function Ni(t2, e2, r2) {
    return new hi(t2, e2, r2);
  }
  function Di(t2, e2, r2) {
    return new hi(t2, e2, r2);
  }
  function Mi(t2, e2, r2) {
    ar(t2, 0 | t2[J], e2, r2, dt(0 | t2[J]));
  }
  var $i = ui(function(t2, e2, r2, n2, i2) {
    if (2 !== t2.j) return false;
    if (t2 = $t(t2 = cn(t2, Ge([void 0, void 0], n2), i2)), i2 = dt(n2 = 0 | e2[J]), 2 & n2) throw Error();
    var s2 = ir(e2, r2, i2);
    if (s2 instanceof Le) 2 & s2.N ? ((s2 = s2.da()).push(t2), ar(e2, n2, r2, s2, i2)) : s2.Ka(t2);
    else if (Array.isArray(s2)) {
      var a2 = 0 | s2[J];
      8192 & a2 || tt(s2, a2 |= 8192), 2 & a2 && ar(e2, n2, r2, s2 = pr(s2), i2), s2.push(t2);
    } else ar(e2, n2, r2, rt([t2]), i2);
    return true;
  }, function(t2, e2, r2, n2, i2) {
    if (e2 instanceof Le) e2.forEach((e3, s2) => {
      Wn(t2, r2, Ge([s2, e3], n2), i2);
    });
    else if (Array.isArray(e2)) {
      for (let s2 = 0; s2 < e2.length; s2++) {
        let a2 = e2[s2];
        Array.isArray(a2) && Wn(t2, r2, Ge(a2, n2), i2);
      }
      rt(e2);
    }
  });
  function Ui(t2, e2, r2) {
    null != (e2 = Xt(e2)) && (Bn(t2, r2, 5), On(t2.h, xt(e2)));
  }
  function Bi(t2, e2, r2) {
    null != (e2 = de(e2)) && Hn(t2, r2, e2);
  }
  function ji(t2, e2, r2) {
    null != (e2 = Zt(e2)) && null != e2 && (Bn(t2, r2, 0), Nn(t2.h, e2));
  }
  function Gi(t2, e2, r2) {
    null != (e2 = null == e2 || "boolean" == typeof e2 ? e2 : "number" == typeof e2 ? !!e2 : void 0) && (Bn(t2, r2, 0), t2.h.h.push(e2 ? 1 : 0));
  }
  function Hi(t2, e2, r2) {
    null != (e2 = ge(e2)) && Vn(t2, r2, c(e2));
  }
  function Vi(t2, e2, r2, n2, i2) {
    Wn(t2, r2, Ai(e2, n2), i2);
  }
  function Wi(t2, e2, r2) {
    null != (e2 = fe(e2)) && Vn(t2, r2, Gr(e2, true).buffer);
  }
  function Ki(t2, e2, r2) {
    null != (e2 = Qt(e2)) && null != e2 && (Bn(t2, r2, 0), Pn(t2.h, e2));
  }
  function Xi(t2, e2, r2) {
    null != (e2 = Zt(e2)) && (e2 = parseInt(e2, 10), Bn(t2, r2, 0), Nn(t2.h, e2));
  }
  function zi(t2, e2, r2) {
    return (5 === t2.j || 2 === t2.j) && (e2 = gr(e2, 0 | e2[J], r2), 2 == t2.j ? fn(t2, qr, e2) : e2.push(qr(t2.h)), true);
  }
  function Yi(t2, e2, r2) {
    return 0 === t2.j && (Mi(e2, r2, zr(t2.h)), true);
  }
  function qi(t2, e2, r2) {
    return (0 === t2.j || 2 === t2.j) && (e2 = gr(e2, 0 | e2[J], r2), 2 == t2.j ? fn(t2, Wr, e2) : e2.push(Wr(t2.h)), true);
  }
  function Ji(t2, e2, r2) {
    return 2 === t2.j && (Mi(e2, r2, (t2 = dn(t2)) === I() ? void 0 : t2), true);
  }
  var Zi = Ni(function(t2, e2, r2) {
    if (1 !== t2.j) return false;
    var n2 = t2.h;
    t2 = Yr(n2);
    var i2 = Yr(n2);
    n2 = 2 * (i2 >> 31) + 1;
    var s2 = i2 >>> 20 & 2047;
    return t2 = 4294967296 * (1048575 & i2) + t2, Mi(e2, r2, 2047 == s2 ? t2 ? NaN : n2 * (1 / 0) : 0 == s2 ? 5e-324 * n2 * t2 : n2 * Math.pow(2, s2 - 1075) * (t2 + 4503599627370496)), true;
  }, function(t2, e2, r2) {
    null != (e2 = Xt(e2)) && (Bn(t2, r2, 1), t2 = t2.h, (r2 = kt ||= new DataView(new ArrayBuffer(8))).setFloat64(0, +e2, true), e2 = r2.getUint32(0, true), r2 = r2.getUint32(4, true), On(t2, e2), On(t2, r2));
  }, ni);
  var Qi = Ni(function(t2, e2, r2) {
    return 5 === t2.j && (Mi(e2, r2, qr(t2.h)), true);
  }, Ui, ri);
  var ts = Di(zi, function(t2, e2, r2) {
    if (null != (e2 = Oi(Xt, e2, true))) for (let a2 = 0; a2 < e2.length; a2++) {
      var n2 = t2, i2 = r2, s2 = e2[a2];
      null != s2 && (Bn(n2, i2, 5), On(n2.h, xt(s2)));
    }
  }, ri);
  var es = Di(zi, function(t2, e2, r2) {
    if (null != (e2 = Oi(Xt, e2, true)) && e2.length) for (Bn(t2, r2, 2), Pn(t2.h, 4 * e2.length), r2 = 0; r2 < e2.length; r2++) On(t2.h, xt(e2[r2]));
  }, ri);
  var rs = Ni(function(t2, e2, r2) {
    return 5 === t2.j && (Mi(e2, r2, 0 === (t2 = qr(t2.h)) ? void 0 : t2), true);
  }, Ui, ri);
  var ns = Ni(function(t2, e2, r2) {
    return Yi(t2, e2, r2);
  }, Bi, Qn);
  var is = Ni(function(t2, e2, r2) {
    return Yi(t2, e2, r2);
  }, Bi, Qn);
  var ss = Di(function(t2, e2, r2) {
    return 0 !== t2.j && 2 !== t2.j ? t2 = false : (e2 = gr(e2, 0 | e2[J], r2), 2 == t2.j ? fn(t2, zr, e2) : e2.push(zr(t2.h)), t2 = true), t2;
  }, function(t2, e2, r2) {
    if (null != (e2 = Oi(de, e2, false))) for (let n2 = 0; n2 < e2.length; n2++) Hn(t2, r2, e2[n2]);
  }, Qn);
  var as = Ni(function(t2, e2, r2) {
    return 0 !== t2.j ? e2 = false : (Mi(e2, r2, (t2 = zr(t2.h)) === Ci ? void 0 : t2), e2 = true), e2;
  }, Bi, Qn);
  var os = Ni(function(t2, e2, r2) {
    return 0 !== t2.j ? t2 = false : (Mi(e2, r2, Hr(t2.h, It)), t2 = true), t2;
  }, function(t2, e2, r2) {
    if (e2 = (function(t3) {
      if (null == t3) return t3;
      var e3 = typeof t3;
      if ("bigint" === e3) return _t(jt(64, t3));
      if (qt(t3)) {
        if ("string" === e3) return ce(t3);
        if ("number" === e3) return se(t3);
      }
    })(e2), null != e2 && null != e2) switch (Bn(t2, r2, 0), typeof e2) {
      case "number":
        Lt(e2, Mn, t2.h);
        break;
      case "bigint":
        r2 = Rn(e2, En, _n), Cn(t2.h, r2.j, r2.h);
        break;
      default:
        r2 = e2 ? /^\d+$/.test(e2) ? Dt(e2, gn) : null : yn ||= new En(0, 0), Cn(t2.h, r2.j, r2.h);
    }
  }, ti);
  var hs = Ni(function(t2, e2, r2) {
    return 0 === t2.j && (Mi(e2, r2, Wr(t2.h)), true);
  }, ji, Jn);
  var us = Di(qi, function(t2, e2, r2) {
    if (null != (e2 = Oi(Zt, e2, true))) for (let a2 = 0; a2 < e2.length; a2++) {
      var n2 = t2, i2 = r2, s2 = e2[a2];
      null != s2 && (Bn(n2, i2, 0), Nn(n2.h, s2));
    }
  }, Jn);
  var cs = Di(qi, function(t2, e2, r2) {
    if (null != (e2 = Oi(Zt, e2, true)) && e2.length) {
      r2 = jn(t2, r2);
      for (let r3 = 0; r3 < e2.length; r3++) Nn(t2.h, e2[r3]);
      Gn(t2, r2);
    }
  }, Jn);
  var ls = Ni(function(t2, e2, r2) {
    return 0 === t2.j && (Mi(e2, r2, 0 === (t2 = Wr(t2.h)) ? void 0 : t2), true);
  }, ji, Jn);
  var ds = Ni(function(t2, e2, r2) {
    return 0 === t2.j && (Mi(e2, r2, Vr(t2.h)), true);
  }, Gi, Yn);
  var fs = Ni(function(t2, e2, r2) {
    return 0 === t2.j && (Mi(e2, r2, false === (t2 = Vr(t2.h)) ? void 0 : t2), true);
  }, Gi, Yn);
  var ps = Di(function(t2, e2, r2) {
    return 2 === t2.j && (t2 = ln(t2), gr(e2, 0 | e2[J], r2).push(t2), true);
  }, function(t2, e2, r2) {
    if (null != (e2 = Oi(ge, e2, true))) for (let a2 = 0; a2 < e2.length; a2++) {
      var n2 = t2, i2 = r2, s2 = e2[a2];
      null != s2 && Vn(n2, i2, c(s2));
    }
  }, qn);
  var ms = Ni(function(t2, e2, r2) {
    return 2 === t2.j && (Mi(e2, r2, "" === (t2 = ln(t2)) ? void 0 : t2), true);
  }, Hi, qn);
  var gs = Ni(function(t2, e2, r2) {
    return 2 === t2.j && (Mi(e2, r2, ln(t2)), true);
  }, Hi, qn);
  var vs = (function(t2, e2, r2 = zn) {
    return new hi(t2, e2, r2);
  })(function(t2, e2, r2, n2, i2) {
    return 2 === t2.j && (n2 = Ge(void 0, n2), gr(e2, 0 | e2[J], r2).push(n2), cn(t2, n2, i2), true);
  }, function(t2, e2, r2, n2, i2) {
    if (Array.isArray(e2)) {
      for (let s2 = 0; s2 < e2.length; s2++) Vi(t2, e2[s2], r2, n2, i2);
      1 & (t2 = 0 | e2[J]) || tt(e2, 1 | t2);
    }
  });
  var _s = ui(function(t2, e2, r2, n2, i2, s2) {
    if (2 !== t2.j) return false;
    var a2 = 0 | e2[J];
    return yr(e2, a2, s2, r2, dt(a2)), cn(t2, e2 = wr(e2, n2, r2), i2), true;
  }, Vi);
  var ys = Ni(function(t2, e2, r2) {
    return 2 === t2.j && (Mi(e2, r2, dn(t2)), true);
  }, Wi, ii);
  var Es = Di(function(t2, e2, r2) {
    return 2 === t2.j && (t2 = dn(t2), gr(e2, 0 | e2[J], r2).push(t2), true);
  }, function(t2, e2, r2) {
    if (null != (e2 = Oi(fe, e2, false))) for (let a2 = 0; a2 < e2.length; a2++) {
      var n2 = t2, i2 = r2, s2 = e2[a2];
      null != s2 && Vn(n2, i2, Gr(s2, true).buffer);
    }
  }, ii);
  var ws = Ni(function(t2, e2, r2) {
    return 0 === t2.j && (Mi(e2, r2, Xr(t2.h)), true);
  }, Ki, Zn);
  var As = Di(function(t2, e2, r2) {
    return (0 === t2.j || 2 === t2.j) && (e2 = gr(e2, 0 | e2[J], r2), 2 == t2.j ? fn(t2, Xr, e2) : e2.push(Xr(t2.h)), true);
  }, function(t2, e2, r2) {
    if (null != (e2 = Oi(Qt, e2, true))) for (let a2 = 0; a2 < e2.length; a2++) {
      var n2 = t2, i2 = r2, s2 = e2[a2];
      null != s2 && (Bn(n2, i2, 0), Pn(n2.h, s2));
    }
  }, Zn);
  var bs = Ni(function(t2, e2, r2) {
    return 0 === t2.j && (Mi(e2, r2, 0 === (t2 = Xr(t2.h)) ? void 0 : t2), true);
  }, Ki, Zn);
  var Ts = Ni(function(t2, e2, r2) {
    return 0 === t2.j && (Mi(e2, r2, Wr(t2.h)), true);
  }, Xi, si);
  var ks = Ni(function(t2, e2, r2) {
    return 0 === t2.j && (Mi(e2, r2, 0 === (t2 = Wr(t2.h)) ? void 0 : t2), true);
  }, Xi, si);
  var Ss = Ni(function(t2, e2, r2) {
    return 0 !== t2.j ? t2 = false : (Mi(e2, r2, (function(t3) {
      return Hr(t3, (t4, e3) => {
        var r3 = -(1 & t4);
        return Ct(t4 = (t4 >>> 1 | e3 << 31) ^ r3, e3 >>> 1 ^ r3);
      });
    })(t2.h)), t2 = true), t2;
  }, function(t2, e2, r2) {
    if (null != (e2 = de(e2)) && null != e2) switch (Bn(t2, r2, 0), typeof e2) {
      case "number":
        var n2 = e2;
        r2 = n2 < 0, n2 = ((n2 = 2 * Math.abs(n2)) - (e2 = n2 >>> 0)) / 4294967296 >>> 0, r2 && (0 == e2 ? 0 == n2 ? n2 = e2 = 4294967295 : (n2--, e2 = 4294967295) : e2--), Cn(t2.h, e2, n2);
        break;
      case "bigint":
        r2 = e2 << BigInt(1) ^ e2 >> BigInt(63), Cn(t2.h, Number(BigInt.asUintN(32, r2)), Number(BigInt.asUintN(32, r2 >> BigInt(32))));
        break;
      default:
        Dt(e2, $n, t2.h);
    }
  }, ei);
  var Ls = class {
    constructor(t2, e2) {
      this.h = t2, this.j = e2, this.i = br, this.o = Lr, this.defaultValue = void 0;
    }
    register() {
      p(this);
    }
  };
  function xs(t2, e2) {
    return new Ls(t2, e2);
  }
  function Fs(t2, e2) {
    return (r2, n2) => {
      t: {
        let s2 = { oa: true };
        n2 && Object.assign(s2, n2), r2 = sn(r2, void 0, void 0, s2);
        try {
          let n3 = new t2(), s3 = n3.B;
          ki(e2)(s3, r2);
          var i2 = n3;
          break t;
        } catch (t3) {
          if (t3 instanceof RangeError) throw new SyntaxError();
          throw t3;
        } finally {
          an(r2);
        }
        i2 = void 0;
      }
      return i2;
    };
  }
  function Is(t2) {
    return (e2) => Pi(e2, t2);
  }
  function Rs(t2) {
    return function() {
      return Pi(this, t2);
    };
  }
  var Cs = [0, ys, Es, ds, gs];
  var Os = [0, ms, [0, ks, [0, as, ls], ks, -1, [0, Ts], ks, -1], Ni(Ji, Wi, ii)];
  var Ps;
  var Ns = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Ds = [0, ms, Ni(Ji, function(t2, e2, r2) {
    if (null != e2) {
      if (e2 instanceof oi) {
        let n2 = e2.Ra;
        return void (n2 ? (e2 = n2(e2), null != e2 && Vn(t2, r2, Gr(e2, true).buffer)) : N(K, 3));
      }
      if (Array.isArray(e2)) return void N(K, 3);
    }
    Wi(t2, e2, r2);
  }, ii)];
  var Ms = [0, 1, [0, 12, hs, 10, ds], [0, 7, [0, hs, -1]]];
  var $s = globalThis.trustedTypes;
  var Us = class {
    constructor(t2) {
      this.h = t2;
    }
    toString() {
      return this.h + "";
    }
  };
  function Bs(t2) {
    var e2;
    return void 0 === Ps && (Ps = (function() {
      var t3 = null;
      if (!$s) return t3;
      try {
        let e3 = (t4) => t4;
        t3 = $s.createPolicy("goog#html", { createHTML: e3, createScript: e3, createScriptURL: e3 });
      } catch (t4) {
      }
      return t3;
    })()), t2 = (e2 = Ps) ? e2.createScriptURL(t2) : t2, new Us(t2);
  }
  function js(t2, ...e2) {
    if (0 === e2.length) return Bs(t2[0]);
    var r2 = t2[0];
    for (let n2 = 0; n2 < e2.length; n2++) r2 += encodeURIComponent(e2[n2]) + t2[n2 + 1];
    return Bs(r2);
  }
  var Gs = [0, hs, Ts, ds, -1, cs, Ts, -1, ds, -1];
  var Hs = [0, Ts, -1, ds];
  var Vs = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Ws = [0, ds, gs, ds, Ts, -1, Di(function(t2, e2, r2) {
    return (0 === t2.j || 2 === t2.j) && (e2 = gr(e2, 0 | e2[J], r2), 2 == t2.j ? fn(t2, Jr, e2) : e2.push(Wr(t2.h)), true);
  }, function(t2, e2, r2) {
    if (null != (e2 = Oi(Zt, e2, true)) && e2.length) {
      r2 = jn(t2, r2);
      for (let r3 = 0; r3 < e2.length; r3++) Nn(t2.h, e2[r3]);
      Gn(t2, r2);
    }
  }, si), gs, -1, [0, ds, -1], Ts, ds, -1, Hs];
  var Ks = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Xs = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var zs = class extends oi {
    constructor(t2) {
      super(t2);
    }
    h() {
      return or(this, 9);
    }
  };
  var Ys = [0, 3, ds, -1, 2, [0, [2], hs, _s, [0, ws]], [0, Ts, ds, Ts, ds, Ts, 4, [0, ds, gs, -1, ds, hs, -1, ds], Ts, ds, -4, Ts, ps, ds, ps, ds, -1, hs, ds, -3, [0, ds, hs], [0, gs, hs, -1], [0, ds], [0, ds, -1], [0, ds, hs, -1]], [0, [3, 4], gs, -1, _s, [0, hs, Ts], _s, [0, Ts, -2]], [0], gs, ds];
  var qs = [0, gs, -2];
  var Js = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Zs = [0];
  var Qs = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var ta = [0, hs, ds, 1, ds, -4];
  var ea = class extends oi {
    constructor(t2) {
      super(t2, 2);
    }
  };
  var ra = {};
  ra[336783863] = [0, gs, ds, -1, hs, [0, [1, 2, 3, 4, 5, 6, 7, 8, 9], _s, Zs, _s, Ws, _s, qs, _s, ta, _s, Gs, _s, [0, gs, -2], _s, [0, gs, Ts], _s, Ys, _s, Hs], [0, gs], ds, [0, [1, 3], [2, 4], _s, [0, cs], -1, _s, [0, ps], -1, vs, [0, gs, -1]], gs];
  var na = [0, as, -1, fs, -3, as, cs, ms, ls, as, -1, fs, ls, fs, -2, ms];
  function ia(t2, e2) {
    Br(t2, 3, e2);
  }
  function sa(t2, e2) {
    Br(t2, 4, e2);
  }
  var aa = class extends oi {
    constructor(t2) {
      super(t2, 500);
    }
    C(t2) {
      return Lr(this, 0, 7, t2);
    }
  };
  var oa = [-1, {}];
  var ha = [0, gs, 1, oa];
  var ua = [0, gs, ps, oa];
  function ca(t2, e2) {
    Rr(t2, 1, aa, e2);
  }
  function la(t2, e2) {
    Br(t2, 10, e2);
  }
  function da(t2, e2) {
    Br(t2, 15, e2);
  }
  var fa = class extends oi {
    constructor(t2) {
      super(t2, 500);
    }
    C(t2) {
      return Lr(this, 0, 1001, t2);
    }
  };
  var pa = [-500, vs, [-500, ms, -1, ps, -3, [-2, ra, ds], vs, Ds, ls, -1, ha, ua, vs, [0, ms, fs], ms, na, ls, ps, 987, ps], 4, vs, [-500, gs, -1, [-1, {}], 998, gs], vs, [-500, gs, ps, -1, [-2, {}, ds], 997, ps, -1], ls, vs, [-500, gs, ps, oa, 998, ps], ps, ls, ha, ua, vs, [0, ms, -1, oa], ps, -2, na, ms, -1, fs, [0, fs, bs], 978, oa, vs, Ds];
  fa.prototype.h = Rs(pa);
  var ma = Fs(fa, pa);
  var ga = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var va = class extends oi {
    constructor(t2) {
      super(t2);
    }
    h() {
      return kr(this, ga, 1);
    }
  };
  var _a = [0, vs, [0, hs, Qi, gs, -1]];
  var ya = Fs(va, _a);
  var Ea = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var wa = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Aa = class extends oi {
    constructor(t2) {
      super(t2);
    }
    i() {
      return br(this, Ea, 2);
    }
    h() {
      return kr(this, wa, 5);
    }
  };
  var ba = Fs(class extends oi {
    constructor(t2) {
      super(t2);
    }
  }, [0, ps, cs, es, [0, Ts, [0, hs, -3], [0, Qi, -3], [0, hs, -1, [0, vs, [0, hs, -2]]], vs, [0, Qi, -1, gs, Qi]], gs, -1, is, vs, [0, hs, Qi], ps, is]);
  var Ta = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var ka = Fs(class extends oi {
    constructor(t2) {
      super(t2);
    }
  }, [0, vs, [0, Qi, -4]]);
  var Sa = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var La = Fs(class extends oi {
    constructor(t2) {
      super(t2);
    }
  }, [0, vs, [0, Qi, -4]]);
  var xa = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Fa = [0, hs, -1, es, Ts];
  var Ia = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  Ia.prototype.h = Rs([0, Qi, -4, is]);
  var Ra = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Ca = Fs(class extends oi {
    constructor(t2) {
      super(t2);
    }
  }, [0, vs, [0, 1, hs, gs, _a], is]);
  var Oa = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Pa = class extends oi {
    constructor(t2) {
      super(t2);
    }
    h() {
      var t2 = nr(this, 1, void 0, fr);
      return null == t2 ? I() : t2;
    }
  };
  var Na = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Da = [1, 2];
  var Ma = Fs(class extends oi {
    constructor(t2) {
      super(t2);
    }
  }, [0, vs, [0, Da, _s, [0, es], _s, [0, ys], hs, gs], is]);
  var $a = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Ua = [0, gs, hs, Qi, ps, -1];
  var Ba = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var ja = [0, ds, -1];
  var Ga = class extends oi {
    constructor(t2) {
      super(t2);
    }
    h() {
      return hr(this, 2, Ha);
    }
    i() {
      return Pr(this, zs, 6, Ha);
    }
  };
  var Ha = [1, 2, 3, 4, 5, 6];
  var Va = class extends oi {
    constructor(t2) {
      super(t2);
    }
    h() {
      return null != nr(this, 1, void 0, fr);
    }
    i() {
      return null != ge(nr(this, 2));
    }
  };
  var Wa = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Ka = [0, ys, gs, [0, hs, is, -1], [0, os, is]];
  var Xa = [0, Ka, ds, [0, Ha, _s, ta, _s, Ws, _s, Gs, _s, Zs, _s, qs, _s, Ys], Ts];
  var za = Is(Xa);
  var Ya = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var qa = [0, Xa, Qi, -1, hs];
  var Ja = xs(502141897, Ya);
  ra[502141897] = qa;
  var Za = Fs(class extends oi {
    constructor(t2) {
      super(t2);
    }
  }, [0, [0, Ts, -1, ts, As], Fa]);
  var Qa = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var to = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var eo = [0, Xa, Qi, [0, Xa], ds];
  var ro = xs(508968150, to);
  ra[508968150] = [0, Xa, qa, eo, Qi, [0, [0, Ka]]], ra[508968149] = eo;
  var no = class extends oi {
    constructor(t2) {
      super(t2);
    }
    i() {
      return br(this, $a, 2);
    }
    h() {
      sr(this, 2);
    }
  };
  var io = [0, Xa, Ua];
  ra[478825465] = io;
  var so = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var ao = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var oo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var ho = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var uo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var co = [0, Xa, [0, Xa], io, -1];
  var lo = [0, Xa, Qi, hs];
  var fo = [0, Xa, Qi];
  var po = [0, Xa, lo, fo, Qi];
  var mo = xs(479097054, uo);
  ra[479097054] = [0, Xa, po, co], ra[463370452] = co, ra[464864288] = lo;
  var go = xs(462713202, ho);
  ra[462713202] = po, ra[474472470] = fo;
  var vo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var _o = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var yo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Eo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var wo = [0, Xa, Qi, -1, hs];
  var Ao = [0, Xa, Qi, ds];
  Eo.prototype.h = Rs([0, Xa, fo, [0, Xa], qa, eo, wo, Ao]);
  var bo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var To = xs(456383383, bo);
  ra[456383383] = [0, Xa, Ua];
  var ko = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var So = xs(476348187, ko);
  ra[476348187] = [0, Xa, ja];
  var Lo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var xo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Fo = [0, Ts, -1];
  var Io = xs(458105876, class extends oi {
    constructor(t2) {
      super(t2);
    }
    h() {
      var t2 = this.B, e2 = 0 | t2[J], r2 = at(this, e2);
      return t2 = (function(t3, e3, r3, n2) {
        var i2 = xo;
        !n2 && Je(t3) && (r3 = 0 | (e3 = t3.B)[J]);
        var s2 = ir(e3, 2);
        if (t3 = false, null == s2) {
          if (n2) return Ie();
          s2 = [];
        } else if (s2.constructor === Le) {
          if (!(2 & s2.N) || n2) return s2;
          s2 = s2.da();
        } else Array.isArray(s2) ? t3 = !!(2 & s2[J]) : s2 = [];
        if (n2) {
          if (!s2.length) return Ie();
          t3 || (t3 = true, et(s2));
        } else t3 && (t3 = false, rt(s2), s2 = pr(s2));
        return !t3 && 32 & r3 && Q(s2, 32), r3 = ar(e3, r3, 2, n2 = new Le(s2, i2, _e, void 0)), t3 || Qe(e3, r3), n2;
      })(this, t2, e2, r2), !r2 && xo && (t2.Da = true), t2;
    }
  });
  ra[458105876] = [0, Fo, $i, [true, is, [0, gs, -1, ps]], [0, cs, ds, Ts], ds];
  var Ro = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Co = xs(458105758, Ro);
  ra[458105758] = [0, Xa, gs, Fo];
  var Oo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Po = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var No = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Do = Is([0, vs, [0, ks, vs, [0, rs, -1], fs]]);
  var Mo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var $o = xs(443442058, Mo);
  ra[443442058] = [0, Xa, gs, hs, Qi, ps, -1, ds, Qi], ra[514774813] = wo;
  var Uo = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var Bo = xs(516587230, Uo);
  function jo(t2, e2) {
    return e2 = e2 ? ze(e2) : new $a(), void 0 !== t2.displayNamesLocale ? sr(e2, 1, me(t2.displayNamesLocale)) : void 0 === t2.displayNamesLocale && sr(e2, 1), void 0 !== t2.maxResults ? Nr(e2, 2, t2.maxResults) : "maxResults" in t2 && sr(e2, 2), void 0 !== t2.scoreThreshold ? Mr(e2, 3, t2.scoreThreshold) : "scoreThreshold" in t2 && sr(e2, 3), void 0 !== t2.categoryAllowlist ? Ur(e2, 4, t2.categoryAllowlist) : "categoryAllowlist" in t2 && sr(e2, 4), void 0 !== t2.categoryDenylist ? Ur(e2, 5, t2.categoryDenylist) : "categoryDenylist" in t2 && sr(e2, 5), e2;
  }
  function Go(t2) {
    var e2 = Number(t2);
    return Number.isSafeInteger(e2) ? e2 : String(t2);
  }
  function Ho(t2, e2 = -1, r2 = "") {
    return { categories: t2.map((t3) => ({ index: Cr(t3, 1) ?? 0 ?? -1, score: Or(t3, 2) ?? 0, categoryName: ge(nr(t3, 3)) ?? "" ?? "", displayName: ge(nr(t3, 4)) ?? "" ?? "" })), headIndex: e2, headName: r2 };
  }
  function Vo(t2) {
    var e2 = { classifications: kr(t2, Ra, 1).map((t3) => Ho(br(t3, va, 4)?.h() ?? [], Cr(t3, 2) ?? 0, ge(nr(t3, 3)) ?? "")) };
    return null != (function(t3) {
      return null == t3 ? t3 : "bigint" == typeof t3 ? (yt(t3) ? t3 = Number(t3) : (t3 = Bt(64, t3), t3 = yt(t3) ? Number(t3) : String(t3)), t3) : qt(t3) ? "number" == typeof t3 ? ie(t3) : he(t3) : void 0;
    })(nr(t2, 2, void 0, le)) && (e2.timestampMs = Go(nr(t2, 2, void 0, le) ?? er)), e2;
  }
  function Wo(t2) {
    var e2 = ur(t2, 3, Xt), r2 = ur(t2, 2, Zt), n2 = ur(t2, 1, ge), i2 = ur(t2, 9, ge), s2 = { categories: [], keypoints: [] };
    for (let t3 = 0; t3 < e2.length; t3++) s2.categories.push({ score: e2[t3], index: r2[t3] ?? -1, categoryName: n2[t3] ?? "", displayName: i2[t3] ?? "" });
    if ((e2 = br(t2, Aa, 4)?.i()) && (s2.boundingBox = { originX: Cr(e2, 1, rr) ?? 0, originY: Cr(e2, 2, rr) ?? 0, width: Cr(e2, 3, rr) ?? 0, height: Cr(e2, 4, rr) ?? 0, angle: 0 }), br(t2, Aa, 4)?.h().length) for (let e3 of br(t2, Aa, 4).h()) s2.keypoints.push({ x: nr(e3, 1, rr, Xt) ?? 0, y: nr(e3, 2, rr, Xt) ?? 0, score: nr(e3, 4, rr, Xt) ?? 0, label: ge(nr(e3, 3, rr)) ?? "" });
    return s2;
  }
  function Ko(t2) {
    var e2 = [];
    for (let r2 of kr(t2, Sa, 1)) t2 = { x: Or(r2, 1) ?? 0, y: Or(r2, 2) ?? 0, z: Or(r2, 3) ?? 0, visibility: Or(r2, 4) ?? 0 }, null != nr(r2, 5, void 0, Xt) && (t2.presence = Or(r2, 5) ?? 0), e2.push(t2);
    return e2;
  }
  function Xo(t2) {
    var e2 = [];
    for (let r2 of kr(t2, Ta, 1)) t2 = { x: Or(r2, 1) ?? 0, y: Or(r2, 2) ?? 0, z: Or(r2, 3) ?? 0, visibility: Or(r2, 4) ?? 0 }, null != nr(r2, 5, void 0, Xt) && (t2.presence = Or(r2, 5) ?? 0), e2.push(t2);
    return e2;
  }
  function zo(t2) {
    return Array.from(t2, (t3) => t3 > 127 ? t3 - 256 : t3);
  }
  function Yo(t2, e2) {
    if (t2.length !== e2.length) throw Error(`Cannot compute cosine similarity between embeddings of different sizes (${t2.length} vs. ${e2.length}).`);
    var r2 = 0, n2 = 0, i2 = 0;
    for (let s2 = 0; s2 < t2.length; s2++) r2 += t2[s2] * e2[s2], n2 += t2[s2] * t2[s2], i2 += e2[s2] * e2[s2];
    if (n2 <= 0 || i2 <= 0) throw Error("Cannot compute cosine similarity on embedding with 0 norm.");
    return r2 / Math.sqrt(n2 * i2);
  }
  function qo(t2) {
    !t2.h && t2.j.length > 0 && (t2.h = true, t2.j.shift()());
  }
  ra[516587230] = [0, Xa, wo, Ao, Qi], ra[518928384] = Ao;
  var Jo = class {
    constructor() {
      this.h = false, this.j = [];
    }
  };
  function Zo(t2, e2, r2) {
    r2 = `wasm${r2 ? "_module" : ""}_internal`;
    var n2 = "https://www.gstatic.com/mediapipe/tasks-{task}/1.5.0".replace("{task}", t2), i2 = null == e2;
    return e2 = i2 ? n2 : e2, Promise.resolve({ wasmLoaderPath: `${e2}/${t2}_${r2}.js`, wasmBinaryPath: `${e2}/${t2}_${r2}.wasm`, ...i2 ? { crossOriginStorage: "*" } : {} });
  }
  function Qo(t2, e2 = false) {
    return Zo("vision", t2, e2);
  }
  var th = class {
  };
  async function eh(t2, e2, r2) {
    if (void 0 !== e2) t2 = { O: t2, value: e2 };
    else {
      if ("object" == typeof t2 && null !== t2 && "wasmLoaderPath" in t2 && "wasmBinaryPath" in t2) throw Error("Missing required argument after WasmFileset.");
      t2 = { value: t2 };
    }
    var { O: n2, value: i2 } = t2;
    return { O: n2 ?? await r2(), value: i2 };
  }
  function rh(t2) {
    return sr(new nh(), 1, Jt(t2));
  }
  th.forMaskTracker = function(t2, e2 = false) {
    return Zo("mask_tracker", t2 ?? js``, e2);
  }, th.forVisionTasks = Qo, th.forTextTasks = function(t2, e2 = false) {
    return Zo("text", t2, e2);
  }, th.forRetrievalTasks = function(t2, e2 = false) {
    return Zo("retrieval", t2, e2);
  }, th.forDecisionTasks = function(t2, e2 = false) {
    return Zo("decision", t2, e2);
  }, th.forAudioTasks = function(t2, e2 = false) {
    return Zo("audio", t2, e2);
  };
  var nh = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var ih = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var sh = [0, Ts, 2, os, -2, is, vs, [0, Ts, is]];
  var ah = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var oh = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  function hh(t2, e2) {
    return sr(t2, 1, Jt(e2));
  }
  function uh(t2, e2) {
    return sr(t2, 2, Jt(e2));
  }
  var ch = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var lh = [3, 4, 5, 6, 7];
  var dh = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  var fh = class extends oi {
    constructor(t2) {
      super(t2);
    }
  };
  fh.prototype.h = Rs([0, [0, Ts, gs, -3, Ts], [0, lh, Ts, -1, _s, [0, Ts, gs, os], _s, sh, _s, [0, 1, sh], _s, [0, Ts], _s, [0, Ts, gs, os]]]);
  var ph = class {
    constructor() {
      this.h = "undefined" != typeof AbortController;
    }
    async send(t2, e2, r2) {
      var n2 = !!t2.keepalive && (function(t3) {
        return t3 ? "string" == typeof t3 ? new TextEncoder().encode(t3).length : t3.byteLength : 0;
      })(t2.body) <= 61440, i2 = this.h && !n2 ? new AbortController() : void 0, s2 = i2 && t2.na > 0 ? setTimeout(() => {
        i2.abort();
      }, t2.na) : void 0;
      try {
        let s3 = await fetch(t2.url, { method: t2.Ja, headers: { ...t2.Ia }, ...t2.body && { body: t2.body }, ...t2.withCredentials && { credentials: "include" }, ...n2 && { keepalive: true }, signal: t2.na && i2 ? i2.signal : null });
        s3.ok ? e2?.(await s3.text()) : r2?.(s3.status);
      } catch (t3) {
        if ("AbortError" === t3?.name) r2?.(408);
        else r2?.(0);
      } finally {
        clearTimeout(s2);
      }
    }
  };
  var mh = class extends oi {
    constructor(t2) {
      super(t2, 38);
    }
  };
  var gh = [-4, {}, Ms, Ts, Os];
  var vh = [0, gs, Ts, 1, gs, -1, Ts, 1, Ts, 1, is];
  var _h = [0, Ts, gs, -2];
  var yh = [0, gs, Ts];
  var Eh = [0, gs, Ts];
  var wh = [0, ds, -3];
  var Ah = [0, Ts, gs, -1, is, hs, -1, gs, -5, vs, [0, gs, -4], -1, ds, [0, ds, -3], Ts];
  var bh = class extends oi {
    constructor(t2) {
      super(t2, 19);
    }
  };
  var Th = Is([-19, {}, [0, Ts, 1, [0, gs, -6, is, hs, gs, -1, is], 1, [0, gs, 1, gs, -5], gs, -1, [0, Ts, gs, -8], [0, gs, -3], [0, gs, Ts, gs, -2], [0, gs, -1, Ts, gs, -1, Ts, gs, -1, [0, vs, [0, gs, -1], ds, gs, -5], [0, Ts, ds, hs, -2]], is, [0, gs, -3, is, hs, gs, -1], [0, Ts, gs, -1], [0, gs, -9], [0, gs, -6, Ts, gs, 1, gs, ds, Ts, -1, ds, gs, -2, Ts, gs, Ts, gs, hs, -1], 1, [0, Ts], 1, [0, gs, -4], 1, vh, [0, [1, 2, 3, 4, 5, 6], _s, vh, _s, yh, _s, Eh, _s, [0, Ts], _s, Ah, _s, _h], yh, Eh, Ah, [0, [0, Ts, gs, -1, is, hs, -1, gs, -4, vs, [0, gs, -4], -1, 1, wh], [0, Ts, gs, -1, is, hs, -1, gs, -4, wh]], _h, [0, gs, [0, hs, -3, Ts], Ts, -2, [0, hs, -1], ds], 4, [0, gs, Ts, gs, -1, is, Ts, gs, -1, Ts, hs, -1]], Ts, vs, [-38, {}, ns, gs, vs, [0, gs, -1], ys, 1, ys, [0, ps, -1, us, ss, -1], gs, [0, hs, gs, -1], ds, hs, is, gs, -1, Ss, Cs, ns, ys, Ts, us, is, -1, [0, Ts, -1], gs, ds, gs, cs, gs, -1, Zi, 1, Zi, gh, ds, [0, Ts, [0, Qi, hs, -2], [0, Qi]], [0, Ts, is], gs], ns, Es, gs, -1, ns, Ts, -1, [0, ds, -1, Ts, ds], [0, is, -1, gs], [0, ns, ds, is], is, 1, ws, 1, gh]);
  var kh = class {
    constructor(t2) {
      this.j = [], this.o = new ph(), this.i = t2 ?? "", this.h = setInterval(() => {
        this.flush();
      }, 6e4);
    }
    close() {
      void 0 !== this.h && (clearInterval(this.h), this.h = void 0), this.flush();
    }
    flush(t2, e2) {
      if (this.error) e2?.("net-send-failed");
      else if (0 === this.j.length) t2?.();
      else {
        var r2 = this.j;
        this.j = [], r2 = (function(t3) {
          var e3 = new bh();
          return Fr(e3 = sr(e3, 2, Jt(1786)), 3, t3);
        })(r2), r2 = Th(r2), this.o.send({ url: "https://odml.pa.googleapis.com/v1/log", Ja: "POST", na: 1e4, body: r2, Ma: 2, Ia: { "Content-Type": "application/x-protobuf", "x-goog-api-key": this.i }, withCredentials: false }, () => {
          t2?.();
        }, (t3) => {
          this.error = Error(`Logging failed with HTTP error: ${t3}`), this.j = [], void 0 !== this.h && (clearInterval(this.h), this.h = void 0), e2?.("net-send-failed", t3);
        });
      }
    }
  };
  var Sh = class {
    constructor() {
      this.Z = this.T = this.Y = this.S = this.W = this.X = this.V = 0;
    }
  };
  function Lh(t2, e2) {
    var r2 = new fh();
    r2 = Lr(r2, 0, 1, t2.A), r2 = Lr(r2, 0, 2, e2), e2 = sr(e2 = new mh(), 6, ht(r2 = r2.h(), false)), (t2 = t2.m).error || t2.j.push(e2);
  }
  function xh(t2, e2) {
    var r2 = { V: e2.V - t2.i.V, X: e2.X - t2.i.X, W: e2.W - t2.i.W, S: e2.S - t2.i.S, Y: e2.Y - t2.i.Y, T: e2.T, Z: e2.Z }, n2 = uh(hh(new ch(), t2.D), 1);
    r2 = Fh(t2, r2), Lh(t2, n2 = xr(n2, 4, lh, r2)), t2.i = e2;
  }
  function Fh(t2, e2) {
    var r2 = new ih();
    return t2 = sr(r2, 1, Jt(t2.F)), t2 = Dr(t2 = sr(t2, 7, ee(e2.S)), 5, e2.T), t2 = Dr(t2, 6, e2.Z), e2.W > 0 && Dr(t2, 4, e2.Y / e2.W), 0 !== e2.V && (r2 = sr(r2 = rh(3), 2, ee(e2.V)), Rr(t2, 8, nh, r2)), 0 !== e2.X && (e2 = sr(r2 = rh(4), 2, ee(e2.X)), Rr(t2, 8, nh, e2)), t2;
  }
  var Ih = class {
    constructor(t2, e2, r2) {
      this.u = performance.now(), this.o = performance.now(), this.j = /* @__PURE__ */ new Map(), this.v = 0, this.h = new Sh(), this.i = new Sh(), this.m = new kh(r2), this.D = (function(t3) {
        switch (t3) {
          case "AudioClassifier":
            return 4;
          case "AudioEmbedder":
            return 5;
          case "TextClassifier":
            return 6;
          case "TextEmbedder":
            return 7;
          case "GestureRecognizer":
            return 8;
          case "HandDetector":
            return 9;
          case "HandLandmarker":
            return 10;
          case "ImageClassifier":
            return 11;
          case "ImageEmbedder":
            return 12;
          case "ImageSegmenter":
            return 13;
          case "ObjectDetector":
            return 14;
          case "FaceDetector":
            return 15;
          case "FaceLandmarker":
            return 16;
          case "InteractiveSegmenter":
            return 18;
          case "HolisticLandmarker":
            return 20;
          case "LlmInference":
            return 21;
          case "LanguageDetector":
            return 22;
          case "PoseLandmarker":
            return 23;
          case "UniversalEmbedder":
            return 28;
          case "SemanticRetriever":
            return 29;
          case "DecisionMaker":
            return 30;
          case "TextSummarizer":
            return 26;
          case "TextProofreader":
            return 27;
          case "AudioTranscriber":
            return 31;
          case "TextToSpeech":
            return 32;
          case "AudioDictation":
            return 33;
          case "MaskTracker":
            return 35;
          default:
            return 0;
        }
      })(t2), this.F = (function(t3) {
        switch (t3) {
          case "IMAGE":
            return 11;
          case "VIDEO":
            return 12;
          case "LIVE_STREAM":
            return 13;
          case "AUDIO_CLIPS":
            return 14;
          case "AUDIO_STREAM":
            return 15;
          default:
            return 10;
        }
      })(e2), t2 = new dh(), "undefined" == typeof navigator ? e2 = 0 : (e2 = navigator.userAgent, e2 = /Android/i.test(e2) ? 1 : /iPhone|iPad|iPod/i.test(e2) ? 2 : /Windows/i.test(e2) ? 5 : /Macintosh/i.test(e2) ? 4 : /Linux/i.test(e2) ? 3 : 0), t2 = sr(t2, 1, Jt(e2)), t2 = sr(t2, 2, me("")), t2 = sr(t2, 3, me("")), t2 = sr(t2, 4, me("1.5.0")), t2 = sr(t2, 5, me("")), this.A = sr(t2, 6, Jt((function() {
        var t3 = globalThis.__HOST_ENVIRONMENT__;
        if ("string" == typeof t3) switch (t3) {
          case "ANDROID":
            return 1;
          case "IOS":
            return 2;
          case "PYTHON":
            return 3;
          case "WEB":
            break;
          case "FLUTTER":
            return 5;
          case "FLUTTER_WEB":
            return 6;
          default:
            return 0;
        }
        return 4;
      })()));
    }
    ja() {
      var t2 = new oh();
      t2 = Dr(t2 = sr(t2, 1, Jt(this.F)), 3, performance.now() - this.u), Lh(this, t2 = xr(uh(hh(new ch(), this.D), 0), 3, lh, t2)), this.o = performance.now();
    }
    ka(t2) {
      ++this.h.V, this.j.set(t2, performance.now());
    }
    la(t2) {
      ++this.h.X, this.j.set(t2, performance.now());
    }
    ma(t2) {
      var e2 = this.j.get(t2);
      if (void 0 !== e2 && (this.j.delete(t2), t2 = performance.now() - e2, ++this.h.W, this.h.Y += t2, this.h.T = Math.max(this.h.T, t2), this.v = Math.max(this.v, t2), performance.now() > this.o + 3e4)) {
        for (let [r2, n2] of this.j.entries()) t2 = r2, n2 < e2 && (this.h.S++, this.j.delete(t2));
        e2 = { ...this.h, Z: performance.now() - this.o }, this.h.T = 0, this.o = performance.now(), xh(this, e2);
      }
    }
    ia() {
      var t2 = { ...this.h, S: this.h.S + this.j.size, T: this.v, Z: performance.now() - this.u };
      xh(this, t2);
      var e2 = new ah();
      e2 = Lr(e2, 0, 2, t2 = Fh(this, t2)), Lh(this, e2 = xr(t2 = uh(hh(new ch(), this.D), 2), 5, lh, e2));
    }
    close() {
      var t2 = this.m;
      "function" == typeof t2.close ? t2.close() : t2.flush();
    }
  };
  function Rh(t2, e2, r2) {
    return new Ih(t2, e2, r2);
  }
  function Ch() {
    try {
      let t2 = globalThis.navigator?.crossOriginStorage;
      if (t2 && "function" == typeof t2.getFileHandle) return t2;
    } catch {
    }
  }
  function Oh(t2) {
    if ("object" == typeof t2 && null !== t2 && "name" in t2 && "string" == typeof (t2 = t2.name)) return t2;
  }
  function Ph(t2) {
    if (t2.buffer instanceof ArrayBuffer && 0 === t2.byteOffset && t2.byteLength === t2.buffer.byteLength) return t2.buffer;
    var e2 = new Uint8Array(t2.byteLength);
    return e2.set(t2), e2.buffer;
  }
  async function Nh(t2, e2) {
    var r2 = await fetch(t2);
    if (!r2.ok) throw Error(`${e2} ${t2} (${r2.status})`);
    return new Uint8Array(await r2.arrayBuffer());
  }
  async function Dh(t2, e2, r2, n2, i2) {
    if (t2 = await (async function(t3, e3, r3, n3) {
      try {
        var i3 = await t3.getFileHandle({ algorithm: "SHA-256", value: r3 }, "same-site" === n3 ? { create: true } : Array.isArray(n3) ? { create: true, origins: [...n3] } : { create: true, origins: n3 });
      } catch (n4) {
        if ("TypeError" === (t3 = Oh(n4)) || "SyntaxError" === t3) throw n4;
        return void ("QuotaExceededError" !== t3 && console.warn(`Cross-Origin Storage write could not start for ${e3} (sha256: ${r3}); continuing without verification:`, n4));
      }
      if (i3 && "function" == typeof i3.createWritable) try {
        return await i3.createWritable();
      } catch (t4) {
        "QuotaExceededError" !== Oh(t4) && console.warn(`Cross-Origin Storage write could not start for ${e3} (sha256: ${r3}); continuing without verification:`, t4);
      }
    })(t2, e2, r2, n2)) {
      n2 = false;
      try {
        await t2.write(Ph(i2)), n2 = true, await t2.close();
      } catch (s2) {
        if (n2 || "function" != typeof t2.abort || await t2.abort(s2).catch(() => {
        }), "DataError" === (i2 = Oh(s2))) throw Error(`SHA-256 mismatch for ${e2}: downloaded bytes did not match expected hash ${r2}.`);
        "QuotaExceededError" !== i2 && console.warn(`Cross-Origin Storage write failed for ${e2} (sha256: ${r2}); continuing without verification:`, s2);
      }
    }
  }
  async function Mh(t2, e2, r2, n2 = "Failed to fetch:") {
    e2 = e2.toLowerCase();
    var i2 = Ch();
    if (!i2) return Nh(t2, n2);
    var s2 = await (async function(t3, e3) {
      try {
        var r3 = await t3.getFileHandle({ algorithm: "SHA-256", value: e3 });
      } catch (r4) {
        if ("NotFoundError" === (t3 = Oh(r4))) return { status: "miss" };
        if ("TypeError" === t3 || "SyntaxError" === t3) throw r4;
        return "SecurityError" === t3 || "NotAllowedError" === t3 || console.warn(`Cross-Origin Storage lookup failed for sha256 ${e3}; falling back to network:`, r4), { status: "unavailable" };
      }
      if (!r3 || "function" != typeof r3.getFile) return { status: "unavailable" };
      try {
        return { status: "hit", file: await r3.getFile() };
      } catch (r4) {
        return "NotFoundError" === (t3 = Oh(r4)) ? { status: "miss" } : ("SecurityError" === t3 || "NotAllowedError" === t3 || console.warn(`Cross-Origin Storage lookup failed for sha256 ${e3}; falling back to network:`, r4), { status: "unavailable" });
      }
    })(i2, e2);
    return "unavailable" === s2.status ? Nh(t2, n2) : "hit" === s2.status ? new Uint8Array(await s2.file.arrayBuffer()) : (n2 = await Nh(t2, n2), await Dh(i2, t2, e2, r2, n2), n2);
  }
  function $h() {
    var t2 = navigator;
    return "undefined" != typeof OffscreenCanvas && (!(function(t3 = navigator) {
      return (t3 = t3.userAgent).includes("Safari") && !t3.includes("Chrome");
    })(t2) || !!((t2 = t2.userAgent.match(/Version\/([\d]+).*Safari/)) && t2.length >= 1 && Number(t2[1]) >= 17));
  }
  async function Uh(t2) {
    if ("function" != typeof importScripts) {
      let e2 = document.createElement("script");
      return e2.src = t2.toString(), e2.crossOrigin = "anonymous", new Promise((t3, r2) => {
        e2.addEventListener("load", () => {
          t3();
        }, false), e2.addEventListener("error", (t4) => {
          r2(t4);
        }, false), document.body.appendChild(e2);
      });
    }
    try {
      importScripts(t2.toString());
    } catch (e2) {
      if (!(e2 instanceof TypeError)) throw e2;
      {
        let e3 = self.import;
        e3 ? await e3(t2.toString()) : await import(t2.toString());
      }
    }
  }
  function Bh(t2) {
    return void 0 !== t2.videoWidth ? [t2.videoWidth, t2.videoHeight] : void 0 !== t2.naturalWidth ? [t2.naturalWidth, t2.naturalHeight] : void 0 !== t2.displayWidth ? [t2.displayWidth, t2.displayHeight] : [t2.width, t2.height];
  }
  function jh(t2, e2, r2) {
    t2.o || console.error("No wasm multistream support detected: ensure dependency inclusion of :gl_graph_runner_internal_multi_input target"), r2(e2 = t2.l.stringToNewUTF8(e2)), t2.l._free(e2);
  }
  function Gh(t2, e2, r2) {
    if (!t2.l.canvas) throw Error("No OpenGL canvas configured.");
    if (r2 ? t2.l._bindTextureToStream(r2) : t2.l._bindTextureToCanvas(), !(r2 = t2.l.canvas.getContext("webgl2") || t2.l.canvas.getContext("webgl"))) throw Error("Failed to obtain WebGL context from the provided canvas. `getContext()` should only be invoked with `webgl` or `webgl2`.");
    t2.l.gpuOriginForWebTexturesIsBottomLeft && r2.pixelStorei(r2.UNPACK_FLIP_Y_WEBGL, true), r2.texImage2D(r2.TEXTURE_2D, 0, r2.RGBA, r2.RGBA, r2.UNSIGNED_BYTE, e2), t2.l.gpuOriginForWebTexturesIsBottomLeft && r2.pixelStorei(r2.UNPACK_FLIP_Y_WEBGL, false);
    var [n2, i2] = Bh(e2);
    return !t2.i || n2 === t2.l.canvas.width && i2 === t2.l.canvas.height || (t2.l.canvas.width = n2, t2.l.canvas.height = i2), [n2, i2];
  }
  function Hh(t2, e2, r2) {
    t2.o || console.error("No wasm multistream support detected: ensure dependency inclusion of :gl_graph_runner_internal_multi_input target");
    var n2 = new Uint32Array(e2.length);
    for (let r3 = 0; r3 < e2.length; r3++) n2[r3] = t2.l.stringToNewUTF8(e2[r3]);
    e2 = t2.l._malloc(4 * n2.length), t2.l.HEAPU32.set(n2, e2 >> 2), r2(e2);
    for (let e3 of n2) t2.l._free(e3);
    t2.l._free(e2);
  }
  function Vh(t2, e2, r2) {
    t2.l.simpleListeners = t2.l.simpleListeners || {}, t2.l.simpleListeners[e2] = r2;
  }
  function Wh(t2, e2, r2) {
    var n2 = [];
    t2.l.simpleListeners = t2.l.simpleListeners || {}, t2.l.simpleListeners[e2] = (t3, e3, i2) => {
      e3 ? (r2(n2, i2), n2 = []) : n2.push(t3);
    };
  }
  var Kh = class {
    constructor(t2, e2) {
      this.i = true, this.l = t2, this.h = null, this.j = 0, this.o = "function" == typeof this.l._addIntToInputStream, void 0 !== e2 ? this.l.canvas = e2 : $h() ? this.l.canvas = new OffscreenCanvas(1, 1) : (console.warn("OffscreenCanvas not supported and GraphRunner constructor glCanvas parameter is undefined. Creating backup canvas."), this.l.canvas = document.createElement("canvas"));
    }
    async initializeGraph(t2) {
      var e2 = await (await fetch(t2)).arrayBuffer();
      t2 = !(t2.endsWith(".pbtxt") || t2.endsWith(".textproto")), this.setGraph(new Uint8Array(e2), t2);
    }
    setGraphFromString(t2) {
      this.setGraph(new TextEncoder().encode(t2), false);
    }
    setGraph(t2, e2) {
      var r2 = t2.length, n2 = this.l._malloc(r2);
      this.l.HEAPU8.set(t2, n2), e2 ? this.l._changeBinaryGraph(r2, n2) : this.l._changeTextGraph(r2, n2), this.l._free(n2);
    }
    configureAudio(t2, e2, r2, n2, i2) {
      this.l._configureAudio || console.warn('Attempting to use configureAudio without support for input audio. Is build dep ":gl_graph_runner_audio" missing?'), jh(this, n2 || "input_audio", (n3) => {
        jh(this, i2 = i2 || "audio_header", (i3) => {
          this.l._configureAudio(n3, i3, t2, e2 ?? 0, r2);
        });
      });
    }
    setAutoResizeCanvas(t2) {
      this.i = t2;
    }
    setAutoRenderToScreen(t2) {
      this.l._setAutoRenderToScreen(t2);
    }
    setGpuBufferVerticalFlip(t2) {
      this.l.gpuOriginForWebTexturesIsBottomLeft = t2;
    }
    ga(t2) {
      Vh(this, "__graph_config__", (e2) => {
        t2(e2);
      }), jh(this, "__graph_config__", (t3) => {
        this.l._getGraphConfig(t3, void 0);
      }), delete this.l.simpleListeners.__graph_config__;
    }
    attachErrorListener(t2) {
      this.l.errorListener = t2;
    }
    attachEmptyPacketListener(t2, e2) {
      this.l.emptyPacketListeners = this.l.emptyPacketListeners || {}, this.l.emptyPacketListeners[t2] = e2;
    }
    addAudioToStream(t2, e2, r2) {
      this.addAudioToStreamWithShape(t2, 0, 0, e2, r2);
    }
    addAudioToStreamWithShape(t2, e2, r2, n2, i2) {
      var s2 = 4 * t2.length;
      this.j !== s2 && (this.h && this.l._free(this.h), this.h = this.l._malloc(s2), this.j = s2), this.l.HEAPF32.set(t2, this.h / 4), jh(this, n2, (t3) => {
        this.l._addAudioToInputStream(this.h, e2, r2, t3, i2);
      });
    }
    addGpuBufferToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        var [n2, i2] = Gh(this, t2, e3);
        this.l._addBoundTextureToStream(e3, n2, i2, r2);
      });
    }
    addBoolToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        this.l._addBoolToInputStream(t2, e3, r2);
      });
    }
    addDoubleToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        this.l._addDoubleToInputStream(t2, e3, r2);
      });
    }
    addFloatToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        this.l._addFloatToInputStream(t2, e3, r2);
      });
    }
    addIntToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        this.l._addIntToInputStream(t2, e3, r2);
      });
    }
    addUintToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        this.l._addUintToInputStream(t2, e3, r2);
      });
    }
    addStringToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        jh(this, t2, (t3) => {
          this.l._addStringToInputStream(t3, e3, r2);
        });
      });
    }
    addStringRecordToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        Hh(this, Object.keys(t2), (n2) => {
          Hh(this, Object.values(t2), (i2) => {
            this.l._addFlatHashMapToInputStream(n2, i2, Object.keys(t2).length, e3, r2);
          });
        });
      });
    }
    addProtoToStream(t2, e2, r2, n2) {
      jh(this, r2, (r3) => {
        jh(this, e2, (e3) => {
          var i2 = this.l._malloc(t2.length);
          this.l.HEAPU8.set(t2, i2), this.l._addProtoToInputStream(i2, t2.length, e3, r3, n2), this.l._free(i2);
        });
      });
    }
    addEmptyPacketToStream(t2, e2) {
      jh(this, t2, (t3) => {
        this.l._addEmptyPacketToInputStream(t3, e2);
      });
    }
    addBoolVectorToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        var n2 = this.l._allocateBoolVector(t2.length);
        if (!n2) throw Error("Unable to allocate new bool vector on heap.");
        for (let e4 of t2) this.l._addBoolVectorEntry(n2, e4);
        this.l._addBoolVectorToInputStream(n2, e3, r2);
      });
    }
    addDoubleVectorToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        var n2 = this.l._allocateDoubleVector(t2.length);
        if (!n2) throw Error("Unable to allocate new double vector on heap.");
        for (let e4 of t2) this.l._addDoubleVectorEntry(n2, e4);
        this.l._addDoubleVectorToInputStream(n2, e3, r2);
      });
    }
    addFloatVectorToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        var n2 = this.l._allocateFloatVector(t2.length);
        if (!n2) throw Error("Unable to allocate new float vector on heap.");
        for (let e4 of t2) this.l._addFloatVectorEntry(n2, e4);
        this.l._addFloatVectorToInputStream(n2, e3, r2);
      });
    }
    addIntVectorToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        var n2 = this.l._allocateIntVector(t2.length);
        if (!n2) throw Error("Unable to allocate new int vector on heap.");
        for (let e4 of t2) this.l._addIntVectorEntry(n2, e4);
        this.l._addIntVectorToInputStream(n2, e3, r2);
      });
    }
    addUintVectorToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        var n2 = this.l._allocateUintVector(t2.length);
        if (!n2) throw Error("Unable to allocate new unsigned int vector on heap.");
        for (let e4 of t2) this.l._addUintVectorEntry(n2, e4);
        this.l._addUintVectorToInputStream(n2, e3, r2);
      });
    }
    addStringVectorToStream(t2, e2, r2) {
      jh(this, e2, (e3) => {
        var n2 = this.l._allocateStringVector(t2.length);
        if (!n2) throw Error("Unable to allocate new string vector on heap.");
        for (let e4 of t2) jh(this, e4, (t3) => {
          this.l._addStringVectorEntry(n2, t3);
        });
        this.l._addStringVectorToInputStream(n2, e3, r2);
      });
    }
    addBoolToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        this.l._addBoolToInputSidePacket(t2, e3);
      });
    }
    addDoubleToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        this.l._addDoubleToInputSidePacket(t2, e3);
      });
    }
    addFloatToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        this.l._addFloatToInputSidePacket(t2, e3);
      });
    }
    addIntToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        this.l._addIntToInputSidePacket(t2, e3);
      });
    }
    addUintToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        this.l._addUintToInputSidePacket(t2, e3);
      });
    }
    addStringToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        jh(this, t2, (t3) => {
          this.l._addStringToInputSidePacket(t3, e3);
        });
      });
    }
    addProtoToInputSidePacket(t2, e2, r2) {
      jh(this, r2, (r3) => {
        jh(this, e2, (e3) => {
          var n2 = this.l._malloc(t2.length);
          this.l.HEAPU8.set(t2, n2), this.l._addProtoToInputSidePacket(n2, t2.length, e3, r3), this.l._free(n2);
        });
      });
    }
    addBoolVectorToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        var r2 = this.l._allocateBoolVector(t2.length);
        if (!r2) throw Error("Unable to allocate new bool vector on heap.");
        for (let e4 of t2) this.l._addBoolVectorEntry(r2, e4);
        this.l._addBoolVectorToInputSidePacket(r2, e3);
      });
    }
    addDoubleVectorToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        var r2 = this.l._allocateDoubleVector(t2.length);
        if (!r2) throw Error("Unable to allocate new double vector on heap.");
        for (let e4 of t2) this.l._addDoubleVectorEntry(r2, e4);
        this.l._addDoubleVectorToInputSidePacket(r2, e3);
      });
    }
    addFloatVectorToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        var r2 = this.l._allocateFloatVector(t2.length);
        if (!r2) throw Error("Unable to allocate new float vector on heap.");
        for (let e4 of t2) this.l._addFloatVectorEntry(r2, e4);
        this.l._addFloatVectorToInputSidePacket(r2, e3);
      });
    }
    addIntVectorToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        var r2 = this.l._allocateIntVector(t2.length);
        if (!r2) throw Error("Unable to allocate new int vector on heap.");
        for (let e4 of t2) this.l._addIntVectorEntry(r2, e4);
        this.l._addIntVectorToInputSidePacket(r2, e3);
      });
    }
    addUintVectorToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        var r2 = this.l._allocateUintVector(t2.length);
        if (!r2) throw Error("Unable to allocate new unsigned int vector on heap.");
        for (let e4 of t2) this.l._addUintVectorEntry(r2, e4);
        this.l._addUintVectorToInputSidePacket(r2, e3);
      });
    }
    addStringVectorToInputSidePacket(t2, e2) {
      jh(this, e2, (e3) => {
        var r2 = this.l._allocateStringVector(t2.length);
        if (!r2) throw Error("Unable to allocate new string vector on heap.");
        for (let e4 of t2) jh(this, e4, (t3) => {
          this.l._addStringVectorEntry(r2, t3);
        });
        this.l._addStringVectorToInputSidePacket(r2, e3);
      });
    }
    attachBoolListener(t2, e2) {
      Vh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachBoolListener(t3);
      });
    }
    attachBoolVectorListener(t2, e2) {
      Wh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachBoolVectorListener(t3);
      });
    }
    attachIntListener(t2, e2) {
      Vh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachIntListener(t3);
      });
    }
    attachIntVectorListener(t2, e2) {
      Wh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachIntVectorListener(t3);
      });
    }
    attachUintListener(t2, e2) {
      Vh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachUintListener(t3);
      });
    }
    attachUintVectorListener(t2, e2) {
      Wh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachUintVectorListener(t3);
      });
    }
    attachDoubleListener(t2, e2) {
      Vh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachDoubleListener(t3);
      });
    }
    attachDoubleVectorListener(t2, e2) {
      Wh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachDoubleVectorListener(t3);
      });
    }
    attachFloatListener(t2, e2) {
      Vh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachFloatListener(t3);
      });
    }
    attachFloatVectorListener(t2, e2) {
      Wh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachFloatVectorListener(t3);
      });
    }
    attachStringListener(t2, e2) {
      Vh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachStringListener(t3);
      });
    }
    attachStringVectorListener(t2, e2) {
      Wh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachStringVectorListener(t3);
      });
    }
    attachProtoListener(t2, e2, r2) {
      Vh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachProtoListener(t3, r2 || false);
      });
    }
    attachProtoVectorListener(t2, e2, r2) {
      Wh(this, t2, e2), jh(this, t2, (t3) => {
        this.l._attachProtoVectorListener(t3, r2 || false);
      });
    }
    attachAudioListener(t2, e2, r2) {
      this.l._attachAudioListener || console.warn('Attempting to use attachAudioListener without support for output audio. Is build dep ":gl_graph_runner_audio_out" missing?'), Vh(this, t2, (t3, r3) => {
        t3 = new Float32Array(t3.buffer, t3.byteOffset, t3.length / 4), e2(t3, r3);
      }), jh(this, t2, (t3) => {
        this.l._attachAudioListener(t3, r2 || false);
      });
    }
    finishProcessing() {
      this.l._waitUntilIdle();
    }
    closeGraph() {
      this.l._closeGraph(), this.l.simpleListeners = void 0, this.l.emptyPacketListeners = void 0;
    }
  };
  var Xh = async (t2, e2, r2, n2, i2) => {
    if (e2 && await Uh(e2), !self.ModuleFactory) throw Error("ModuleFactory not set.");
    var s2, a2 = false, o2 = false;
    try {
      let t3 = self.ModuleFactory.wasmHash;
      if (r2 && (await Uh(r2), !self.ModuleFactory)) throw Error("ModuleFactory not set.");
      let n3 = self.ModuleFactory;
      var h2 = self.Module;
      if (o2 = true, self.ModuleFactory = void 0, a2 = true, i2 && void 0 !== i2.crossOriginStorage && false !== i2.crossOriginStorage && !i2.instantiateWasm && !h2?.instantiateWasm) {
        let r3 = i2, n4 = "function" == typeof r3.locateFile ? (t4) => r3.locateFile(t4) : void 0;
        (s2 = await (async function(t4) {
          var e3 = false === t4.scope ? void 0 : t4.scope;
          if (void 0 !== e3 && Ch()) {
            if (t4.wasmHash) {
              var r4 = (function(t5, e4) {
                var r5 = t5?.split(/[?#]/)[0], n6 = r5?.slice(r5.lastIndexOf("/") + 1), i4 = n6 && /\.m?js$/.test(n6) ? n6.replace(/\.m?js$/, ".wasm") : "module.wasm";
                return e4 ? e4(i4) : t5 && void 0 !== r5 ? (t5 = t5.slice(r5.length), n6 && /\.m?js$/.test(n6) ? `${r5.replace(/\.m?js$/, ".wasm")}${t5}` : `${r5.slice(0, r5.lastIndexOf("/") + 1)}${i4}${t5}`) : i4;
              })(t4.La, t4.locateFile);
              t4 = await Mh(r4, t4.wasmHash, e3, "Failed to fetch Wasm binary:");
              var n5, i3 = await WebAssembly.compile(Ph(t4)), s3 = false;
              return (t4 = new Promise((t5, e4) => {
                n5 = e4;
              })).catch(() => {
              }), { instantiateWasm: (t5, e4) => {
                var r5 = i3;
                return s3 || !r5 || (async () => {
                  try {
                    let n6 = await WebAssembly.instantiate(r5, t5);
                    s3 || e4(n6, r5);
                  } catch (t6) {
                    s3 || n5?.(t6);
                  } finally {
                    i3 = n5 = void 0;
                  }
                })(), {};
              }, Ea: t4, cancel() {
                s3 = true, i3 = n5 = void 0;
              } };
            }
            console.warn("crossOriginStorage is enabled for Wasm fileset, but the Wasm loader script does not carry an embedded wasmHash. Loading Wasm without Cross-Origin Storage.");
          }
        })({ scope: i2.crossOriginStorage, wasmHash: t3, La: e2?.toString(), locateFile: n4 })) && (i2 = { ...r3, ...n4 ? { locateFile: n4 } : {}, instantiateWasm: s2.instantiateWasm });
      }
      h2 && i2 && (h2.locateFile = i2.locateFile, i2.mainScriptUrlOrBlob && (h2.mainScriptUrlOrBlob = i2.mainScriptUrlOrBlob), i2.instantiateWasm && (h2.instantiateWasm = i2.instantiateWasm));
      let c2 = n3(h2 ?? i2);
      var u2 = s2 ? await Promise.race([c2, s2.Ea]) : await c2;
    } finally {
      s2?.cancel(), a2 || (self.ModuleFactory = void 0), (!o2 || void 0 !== h2 && self.Module === h2) && (self.Module = void 0);
    }
    return new t2(u2, n2);
  };
  function zh(t2) {
    return class extends t2 {
      get ra() {
        return this.l;
      }
      ha() {
        if ("function" == typeof this.ra._mediapipeLoggerGetEncodedApiKey) {
          let t3 = this.ra._mediapipeLoggerGetEncodedApiKey();
          return this.ra._decodeBase64(t3);
        }
      }
    };
  }
  function Yh(t2) {
    return class extends t2 {
      Ha() {
        this.l._registerModelResourcesGraphService();
      }
    };
  }
  var qh = zh(Yh(Kh));
  var Jh = class extends qh {
  };
  async function Zh(t2, e2, r2, n2) {
    return (function(t3, e3) {
      e3 = e3.runningMode ?? "";
      var r3 = t3.h.ha();
      t3.j = Rh(t3.D(), e3, r3);
    })(t2 = await Xh(t2, r2.wasmLoaderPath, r2.assetLoaderPath, e2, { locateFile: (t3) => t3.endsWith(".wasm") ? r2.wasmBinaryPath.toString() : r2.assetBinaryPath && t3.endsWith(".data") ? r2.assetBinaryPath.toString() : t3, ...void 0 !== r2.crossOriginStorage ? { crossOriginStorage: r2.crossOriginStorage } : {} }), n2), await t2.C(n2), t2;
  }
  async function Qh(t2, e2, r2, n2) {
    return Zh(t2, e2, r2, n2);
  }
  function tu(t2, e2, r2) {
    try {
      t2.h.l.FS_unlink(`/${r2}`);
    } catch {
    }
    t2.h.l.FS_createDataFile("/", r2, e2, true, false, true), eu(t2, `/${r2}`);
  }
  function eu(t2, e2) {
    var r2 = br(t2.baseOptions, Va, 1) || new Va();
    "string" == typeof e2 ? (sr(r2, 2, me(e2)), sr(r2, 1)) : e2 instanceof Uint8Array && (sr(r2, 1, ht(e2, false)), sr(r2, 2)), Lr(t2.baseOptions, 0, 1, r2);
  }
  function ru(t2) {
    try {
      let e2 = t2.K.length;
      if (1 === e2) throw Error(t2.K[0].message);
      if (e2 > 1) throw Error("Encountered multiple errors: " + t2.K.map((t3) => t3.message).join(", "));
    } finally {
      t2.K = [];
    }
  }
  function nu(t2, e2) {
    t2.H = Math.max(t2.H, e2);
  }
  function iu(t2, e2) {
    t2.F = new aa(), $r(t2.F, 2, "PassThroughCalculator"), ia(t2.F, "free_memory"), sa(t2.F, "free_memory_unused_out"), la(e2, "free_memory"), ca(e2, t2.F);
  }
  function su(t2, e2) {
    ia(t2.F, e2), sa(t2.F, e2 + "_unused_out");
  }
  function au(t2) {
    t2.h.addBoolToStream(true, "free_memory", t2.H);
  }
  var ou = class {
    constructor(t2) {
      this.h = t2, this.K = [], this.H = 0, this.h.setAutoRenderToScreen(false);
    }
    v(t2, e2 = true, r2 = false, n2 = false) {
      if (t2.baseOptions?.modelAssetBuffer && t2.baseOptions?.modelAssetPath) throw Error("Cannot set both baseOptions.modelAssetPath and baseOptions.modelAssetBuffer");
      var i2 = t2.baseOptions ? (function(t3) {
        var e3 = false === t3.crossOriginStorage ? void 0 : t3.crossOriginStorage;
        if (void 0 !== t3.modelAssetSha256) {
          if ("string" != typeof t3.modelAssetSha256 || 0 === t3.modelAssetSha256.length) throw Error("baseOptions.modelAssetSha256 must be a non-empty string.");
          var r3 = t3.modelAssetSha256.toLowerCase();
        }
        var n3 = !!t3.modelAssetPath;
        if (t3 = !!t3.modelAssetBuffer, void 0 !== r3 && !n3) throw Error("baseOptions.modelAssetSha256 can only be set together with baseOptions.modelAssetPath.");
        if (void 0 !== e3) {
          if (t3) throw Error("baseOptions.crossOriginStorage cannot be used with baseOptions.modelAssetBuffer.");
          if (!n3) throw Error("baseOptions.crossOriginStorage requires baseOptions.modelAssetPath and baseOptions.modelAssetSha256.");
          if (void 0 === r3) throw Error("baseOptions.crossOriginStorage with baseOptions.modelAssetPath requires baseOptions.modelAssetSha256.");
        }
        return { wa: r3, scope: e3 };
      })(t2.baseOptions) : {};
      if (e2) {
        let e3 = t2.baseOptions || {};
        if (!(br(this.baseOptions, Va, 1)?.h() || br(this.baseOptions, Va, 1)?.i() || t2.baseOptions?.modelAssetBuffer || t2.baseOptions?.modelAssetPath)) throw Error("Either baseOptions.modelAssetPath or baseOptions.modelAssetBuffer must be set");
        !(function(t3, e4, r3 = false) {
          var n3 = br(t3.baseOptions, Ga, 3);
          if (!n3) {
            var i3 = n3 = new Ga(), s3 = new Js();
            xr(i3, 4, Ha, s3);
          }
          "delegate" in e4 && ("GPU" === e4.delegate ? (e4 = n3, i3 = new Vs(), xr(e4, 2, Ha, i3)) : (e4 = n3, i3 = new Js(), xr(e4, 4, Ha, i3))), r3 && (r3 = n3.i(), e4 = n3.h() || true === r3?.h(), r3 = new zs(), e4 ? Lr(r3, 0, 9, e4 = new Xs()) : Lr(r3, 0, 8, e4 = new Ks()), xr(n3, 6, Ha, r3)), Lr(t3.baseOptions, 0, 3, n3);
        })(this, e3, n2);
        let s2 = r2 ? "model.litertlm" : "model.dat";
        if (e3.modelAssetPath) return void 0 !== i2.scope && void 0 !== i2.wa ? Mh(e3.modelAssetPath.toString(), i2.wa, i2.scope).then((t3) => {
          tu(this, t3, s2), this.o(), this.J();
        }) : fetch(e3.modelAssetPath.toString()).then((t3) => {
          if (t3.ok) return t3.arrayBuffer();
          throw Error(`Failed to fetch model: ${e3.modelAssetPath} (${t3.status})`);
        }).then((t3) => {
          tu(this, new Uint8Array(t3), s2), this.o(), this.J();
        });
        if (e3.modelAssetBuffer instanceof Uint8Array) r2 ? tu(this, e3.modelAssetBuffer, s2) : eu(this, e3.modelAssetBuffer);
        else if (e3.modelAssetBuffer) return (async function(t3) {
          for (var e4 = [], r3 = 0; ; ) {
            let { done: n3, value: i3 } = await t3.read();
            if (n3) break;
            e4.push(i3), r3 += i3.length;
          }
          if (0 === e4.length) return new Uint8Array(0);
          if (1 === e4.length) return e4[0];
          t3 = new Uint8Array(r3), r3 = 0;
          for (let n3 of e4) t3.set(n3, r3), r3 += n3.length;
          return t3;
        })(e3.modelAssetBuffer).then((t3) => {
          r2 ? tu(this, t3, s2) : eu(this, t3), this.o(), this.J();
        });
      }
      return this.o(), this.J(), Promise.resolve();
    }
    J() {
    }
    ga() {
      var t2;
      if (this.h.ga((e2) => {
        t2 = ma(e2);
      }), !t2) throw Error("Failed to retrieve CalculatorGraphConfig");
      return t2;
    }
    setGraph(t2, e2) {
      this.h.attachErrorListener((t3, e3) => {
        this.K.push(Error(e3));
      }), this.h.Ha(), this.h.setGraph(t2, e2), this.j?.ja(), this.F = void 0, this.H = 0, ru(this);
    }
    finishProcessing(t2) {
      this.h.finishProcessing(), ru(this), this.j && void 0 !== t2 && this.j.ma(t2);
    }
    close() {
      this.F = void 0, this.j?.ia(), this.j?.close(), this.h.closeGraph();
    }
  };
  ou.prototype.close = ou.prototype.close;
  var hu = ["shader-f16", "subgroups"];
  var uu = ["maxBufferSize", "maxStorageBufferBindingSize", "maxStorageBuffersPerShaderStage", "maxComputeWorkgroupStorageSize", "maxTextureDimension2D"];
  async function cu(t2) {
    var e2 = "undefined" != typeof navigator ? navigator.gpu : void 0;
    t2 = (function(t3) {
      t3 = [t3];
      var e3 = globalThis.Module;
      return "object" == typeof e3 && null != e3 && t3.push(e3), t3;
    })(t2);
    var r2 = t2[0].preinitializedWebGPUDevice;
    if (!r2) {
      if (!e2) return false;
      try {
        let t3 = await e2.requestAdapter({ powerPreference: "high-performance" });
        if (!t3 || (function(t4) {
          return !!t4.isFallbackAdapter || (t4 = t4.info, /swiftshader|llvmpipe|software|lavapipe/i.test(`${t4?.vendor ?? ""} ${t4?.architecture ?? ""} ${t4?.description ?? ""}`));
        })(t3)) return false;
        e2 = {};
        let n2 = t3.limits;
        for (let t4 of uu) {
          let r3 = n2[t4];
          "number" == typeof r3 && (e2[t4] = r3);
        }
        if (!(r2 = await t3.requestDevice({ requiredFeatures: hu.filter((e3) => t3.features.has(e3)), requiredLimits: e2 })).adapterInfo && t3.info) try {
          Object.defineProperty(r2, "adapterInfo", { value: t3.info, writable: true, configurable: true });
        } catch {
        }
      } catch (t3) {
        return console.warn("WebGPU device initialization failed:", t3), false;
      }
    }
    for (let e3 of t2) e3.preinitializedWebGPUDevice = r2;
    return true;
  }
  function lu(t2, e2) {
    if (!t2) throw Error(`Unable to obtain required WebGL resource: ${e2}`);
    return t2;
  }
  var du = class {
    constructor(t2, e2, r2, n2) {
      this.h = t2, this.j = e2, this.o = r2, this.i = n2;
    }
    bind() {
      this.h.bindVertexArray(this.j);
    }
    close() {
      this.h.deleteVertexArray(this.j), this.h.deleteBuffer(this.o), this.h.deleteBuffer(this.i);
    }
  };
  function fu(t2, e2, r2) {
    var n2 = t2.h;
    if (r2 = lu(n2.createShader(r2), "Failed to create WebGL shader"), n2.shaderSource(r2, e2), n2.compileShader(r2), !n2.getShaderParameter(r2, n2.COMPILE_STATUS)) throw Error(`Could not compile WebGL shader: ${n2.getShaderInfoLog(r2)}`);
    return n2.attachShader(t2.j, r2), r2;
  }
  function pu(t2, e2) {
    var r2 = t2.h, n2 = lu(r2.createVertexArray(), "Failed to create vertex array");
    r2.bindVertexArray(n2);
    var i2 = lu(r2.createBuffer(), "Failed to create buffer");
    r2.bindBuffer(r2.ARRAY_BUFFER, i2), r2.enableVertexAttribArray(t2.K), r2.vertexAttribPointer(t2.K, 2, r2.FLOAT, false, 0, 0), r2.bufferData(r2.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), r2.STATIC_DRAW);
    var s2 = lu(r2.createBuffer(), "Failed to create buffer");
    return r2.bindBuffer(r2.ARRAY_BUFFER, s2), r2.enableVertexAttribArray(t2.J), r2.vertexAttribPointer(t2.J, 2, r2.FLOAT, false, 0, 0), r2.bufferData(r2.ARRAY_BUFFER, new Float32Array(e2 ? [0, 1, 0, 0, 1, 0, 1, 1] : [0, 0, 0, 1, 1, 1, 1, 0]), r2.STATIC_DRAW), r2.bindBuffer(r2.ARRAY_BUFFER, null), r2.bindVertexArray(null), new du(r2, n2, i2, s2);
  }
  function mu(t2, e2) {
    if (t2.h) {
      if (e2 !== t2.h) throw Error("Cannot change GL context once initialized");
    } else t2.h = e2;
  }
  function gu(t2, e2, r2, n2) {
    return mu(t2, e2), t2.j || (t2.o(), t2.H()), r2 ? (t2.m || (t2.m = pu(t2, true)), r2 = t2.m) : (t2.F || (t2.F = pu(t2, false)), r2 = t2.F), e2.useProgram(t2.j), r2.bind(), t2.i(), t2 = n2(), r2.h.bindVertexArray(null), t2;
  }
  function vu(t2, e2, r2) {
    return mu(t2, e2), t2 = lu(e2.createTexture(), "Failed to create texture"), e2.bindTexture(e2.TEXTURE_2D, t2), e2.texParameteri(e2.TEXTURE_2D, e2.TEXTURE_WRAP_S, e2.CLAMP_TO_EDGE), e2.texParameteri(e2.TEXTURE_2D, e2.TEXTURE_WRAP_T, e2.CLAMP_TO_EDGE), e2.texParameteri(e2.TEXTURE_2D, e2.TEXTURE_MIN_FILTER, r2 ?? e2.LINEAR), e2.texParameteri(e2.TEXTURE_2D, e2.TEXTURE_MAG_FILTER, r2 ?? e2.LINEAR), e2.bindTexture(e2.TEXTURE_2D, null), t2;
  }
  function _u(t2, e2, r2) {
    mu(t2, e2), t2.D || (t2.D = lu(e2.createFramebuffer(), "Failed to create framebuffe.")), e2.bindFramebuffer(e2.FRAMEBUFFER, t2.D), e2.framebufferTexture2D(e2.FRAMEBUFFER, e2.COLOR_ATTACHMENT0, e2.TEXTURE_2D, r2, 0);
  }
  function yu(t2) {
    t2.h?.bindFramebuffer(t2.h.FRAMEBUFFER, null);
  }
  var Eu = class {
    A() {
      return "\n  precision mediump float;\n  varying vec2 vTex;\n  uniform sampler2D inputTexture;\n  void main() {\n    gl_FragColor = texture2D(inputTexture, vTex);\n  }\n ";
    }
    o() {
      var t2 = this.h;
      if (this.j = lu(t2.createProgram(), "Failed to create WebGL program"), this.U = fu(this, "\n  attribute vec2 aVertex;\n  attribute vec2 aTex;\n  varying vec2 vTex;\n  void main(void) {\n    gl_Position = vec4(aVertex, 0.0, 1.0);\n    vTex = aTex;\n  }", t2.VERTEX_SHADER), this.R = fu(this, this.A(), t2.FRAGMENT_SHADER), t2.linkProgram(this.j), !t2.getProgramParameter(this.j, t2.LINK_STATUS)) throw Error(`Error during program linking: ${t2.getProgramInfoLog(this.j)}`);
      this.K = t2.getAttribLocation(this.j, "aVertex"), this.J = t2.getAttribLocation(this.j, "aTex");
    }
    H() {
    }
    i() {
    }
    close() {
      if (this.j) {
        let t2 = this.h;
        t2.deleteProgram(this.j), t2.deleteShader(this.U), t2.deleteShader(this.R);
      }
      this.D && this.h.deleteFramebuffer(this.D), this.F && this.F.close(), this.m && this.m.close();
    }
  };
  var wu = class extends Eu {
    A() {
      return "\n  precision mediump float;\n  uniform sampler2D backgroundTexture;\n  uniform sampler2D maskTexture;\n  uniform sampler2D colorMappingTexture;\n  varying vec2 vTex;\n  void main() {\n    vec4 backgroundColor = texture2D(backgroundTexture, vTex);\n    float category = texture2D(maskTexture, vTex).r;\n    vec4 categoryColor = texture2D(colorMappingTexture, vec2(category, 0.0));\n    gl_FragColor = mix(backgroundColor, categoryColor, categoryColor.a);\n  }\n ";
    }
    H() {
      var t2 = this.h;
      t2.activeTexture(t2.TEXTURE1), this.u = vu(this, t2, t2.LINEAR), t2.activeTexture(t2.TEXTURE2), this.v = vu(this, t2, t2.NEAREST);
    }
    o() {
      super.o();
      var t2 = this.h;
      this.I = lu(t2.getUniformLocation(this.j, "backgroundTexture"), "Uniform location"), this.M = lu(t2.getUniformLocation(this.j, "colorMappingTexture"), "Uniform location"), this.L = lu(t2.getUniformLocation(this.j, "maskTexture"), "Uniform location");
    }
    i() {
      super.i();
      var t2 = this.h;
      t2.uniform1i(this.L, 0), t2.uniform1i(this.I, 1), t2.uniform1i(this.M, 2);
    }
    close() {
      this.u && this.h.deleteTexture(this.u), this.v && this.h.deleteTexture(this.v), super.close();
    }
  };
  var Au = class extends Eu {
    A() {
      return "\n  precision mediump float;\n  uniform sampler2D maskTexture;\n  uniform sampler2D defaultTexture;\n  uniform sampler2D overlayTexture;\n  varying vec2 vTex;\n  void main() {\n    float confidence = texture2D(maskTexture, vTex).r;\n    vec4 defaultColor = texture2D(defaultTexture, vTex);\n    vec4 overlayColor = texture2D(overlayTexture, vTex);\n    // Apply the alpha from the overlay and merge in the default color\n    overlayColor = mix(defaultColor, overlayColor, overlayColor.a);\n    gl_FragColor = mix(defaultColor, overlayColor, confidence);\n  }\n ";
    }
    H() {
      var t2 = this.h;
      t2.activeTexture(t2.TEXTURE1), this.v = vu(this, t2), t2.activeTexture(t2.TEXTURE2), this.u = vu(this, t2);
    }
    o() {
      super.o();
      var t2 = this.h;
      this.L = lu(t2.getUniformLocation(this.j, "defaultTexture"), "Uniform location"), this.I = lu(t2.getUniformLocation(this.j, "overlayTexture"), "Uniform location"), this.G = lu(t2.getUniformLocation(this.j, "maskTexture"), "Uniform location");
    }
    i() {
      super.i();
      var t2 = this.h;
      t2.uniform1i(this.G, 0), t2.uniform1i(this.L, 1), t2.uniform1i(this.I, 2);
    }
    close() {
      this.v && this.h.deleteTexture(this.v), this.u && this.h.deleteTexture(this.u), super.close();
    }
  };
  function bu(t2, e2) {
    switch (e2) {
      case 0:
        return t2.h.find((t3) => t3 instanceof Uint8Array);
      case 1:
        return t2.h.find((t3) => t3 instanceof Float32Array);
      case 2:
        return t2.h.find((t3) => "undefined" != typeof WebGLTexture && t3 instanceof WebGLTexture);
      default:
        throw Error(`Type is not supported: ${e2}`);
    }
  }
  function Tu(t2) {
    var e2 = bu(t2, 1);
    if (!e2) {
      if (e2 = bu(t2, 0)) e2 = new Float32Array(e2).map((t3) => t3 / 255);
      else {
        e2 = new Float32Array(t2.width * t2.height);
        let n2 = Su(t2);
        var r2 = xu(t2);
        if (_u(r2, n2, ku(t2)), "iPad Simulator;iPhone Simulator;iPod Simulator;iPad;iPhone;iPod".split(";").includes(navigator.platform) || navigator.userAgent.includes("Mac") && "document" in self && "ontouchend" in self.document) {
          r2 = new Float32Array(t2.width * t2.height * 4), n2.readPixels(0, 0, t2.width, t2.height, n2.RGBA, n2.FLOAT, r2);
          for (let t3 = 0, n3 = 0; t3 < e2.length; ++t3, n3 += 4) e2[t3] = r2[n3];
        } else n2.readPixels(0, 0, t2.width, t2.height, n2.RED, n2.FLOAT, e2);
      }
      t2.h.push(e2);
    }
    return e2;
  }
  function ku(t2) {
    var e2 = bu(t2, 2);
    if (!e2) {
      let r2 = Su(t2);
      e2 = Fu(t2);
      let n2 = Tu(t2), i2 = Lu(t2);
      r2.texImage2D(r2.TEXTURE_2D, 0, i2, t2.width, t2.height, 0, r2.RED, r2.FLOAT, n2), Iu(t2);
    }
    return e2;
  }
  function Su(t2) {
    if (!t2.canvas) throw Error("Conversion to different image formats require that a canvas is passed when initializing the image.");
    return t2.i || (t2.i = lu(t2.canvas.getContext("webgl2"), "You cannot use a canvas that is already bound to a different type of rendering context.")), t2.i;
  }
  function Lu(t2) {
    if (t2 = Su(t2), !Ru) if (t2.getExtension("EXT_color_buffer_float") && t2.getExtension("OES_texture_float_linear") && t2.getExtension("EXT_float_blend")) Ru = t2.R32F;
    else {
      if (!t2.getExtension("EXT_color_buffer_half_float")) throw Error("GPU does not fully support 4-channel float32 or float16 formats");
      Ru = t2.R16F;
    }
    return Ru;
  }
  function xu(t2) {
    return t2.o || (t2.o = new Eu()), t2.o;
  }
  function Fu(t2) {
    var e2 = Su(t2);
    e2.viewport(0, 0, t2.width, t2.height), e2.activeTexture(e2.TEXTURE0);
    var r2 = bu(t2, 2);
    return r2 || (r2 = vu(xu(t2), e2, t2.v ? e2.LINEAR : e2.NEAREST), t2.h.push(r2), t2.m = true), e2.bindTexture(e2.TEXTURE_2D, r2), r2;
  }
  function Iu(t2) {
    t2.i.bindTexture(t2.i.TEXTURE_2D, null);
  }
  var Ru;
  var Cu = class {
    constructor(t2, e2, r2, n2, i2, s2, a2) {
      this.h = t2, this.v = e2, this.m = r2, this.canvas = n2, this.o = i2, this.width = s2, this.height = a2, this.m && (0 === --Ou && console.error("You seem to be creating MPMask instances without invoking .close(). This leaks resources."));
    }
    J() {
      return !!bu(this, 0);
    }
    H() {
      return !!bu(this, 1);
    }
    D() {
      return !!bu(this, 2);
    }
    A() {
      return (e2 = bu(t2 = this, 0)) || (e2 = Tu(t2), e2 = new Uint8Array(e2.map((t3) => Math.round(255 * t3))), t2.h.push(e2)), e2;
      var t2, e2;
    }
    u() {
      return Tu(this);
    }
    j() {
      return ku(this);
    }
    F() {
      var t2 = [];
      for (let e2 of this.h) {
        let r2;
        if (e2 instanceof Uint8Array) r2 = new Uint8Array(e2);
        else if (e2 instanceof Float32Array) r2 = new Float32Array(e2);
        else {
          if (!(e2 instanceof WebGLTexture)) throw Error(`Type is not supported: ${e2}`);
          {
            let t3 = Su(this), e3 = xu(this);
            t3.activeTexture(t3.TEXTURE1), r2 = vu(e3, t3, this.v ? t3.LINEAR : t3.NEAREST), t3.bindTexture(t3.TEXTURE_2D, r2);
            let n2 = Lu(this);
            t3.texImage2D(t3.TEXTURE_2D, 0, n2, this.width, this.height, 0, t3.RED, t3.FLOAT, null), t3.bindTexture(t3.TEXTURE_2D, null), _u(e3, t3, r2), gu(e3, t3, false, () => {
              Fu(this), t3.clearColor(0, 0, 0, 0), t3.clear(t3.COLOR_BUFFER_BIT), t3.drawArrays(t3.TRIANGLE_FAN, 0, 4), Iu(this);
            }), yu(e3), Iu(this);
          }
        }
        t2.push(r2);
      }
      return new Cu(t2, this.v, this.D(), this.canvas, this.o, this.width, this.height);
    }
    close() {
      this.m && Su(this).deleteTexture(bu(this, 2)), Ou = -1;
    }
  };
  Cu.prototype.close = Cu.prototype.close, Cu.prototype.clone = Cu.prototype.F, Cu.prototype.getAsWebGLTexture = Cu.prototype.j, Cu.prototype.getAsFloat32Array = Cu.prototype.u, Cu.prototype.getAsUint8Array = Cu.prototype.A, Cu.prototype.hasWebGLTexture = Cu.prototype.D, Cu.prototype.hasFloat32Array = Cu.prototype.H, Cu.prototype.hasUint8Array = Cu.prototype.J;
  var Ou = 250;
  var Pu = { color: "white", lineWidth: 4, radius: 6 };
  function Nu(t2) {
    return { ...Pu, fillColor: (t2 = t2 || {}).color, ...t2 };
  }
  function Du(t2, e2) {
    return t2 instanceof Function ? t2(e2) : t2;
  }
  function Mu(t2, e2, r2) {
    return Math.max(Math.min(e2, r2), Math.min(Math.max(e2, r2), t2));
  }
  function $u(t2) {
    if (!t2.i) throw Error("CPU rendering requested but CanvasRenderingContext2D not provided.");
    return t2.i;
  }
  function Uu(t2) {
    if (!t2.v) throw Error("GPU rendering requested but WebGL2RenderingContext not provided.");
    return t2.v;
  }
  function Bu(t2, e2, r2) {
    if (e2.D()) r2(e2.j());
    else {
      let n2 = e2.H() ? e2.u() : e2.A();
      t2.o = t2.o ?? new Eu();
      let i2 = Uu(t2);
      r2((t2 = new Cu([n2], e2.v, false, i2.canvas, t2.o, e2.width, e2.height)).j()), t2.close();
    }
  }
  function ju(t2, e2, r2, n2) {
    var i2 = (function(t3) {
      return t3.h || (t3.h = new wu()), t3.h;
    })(t2), s2 = Uu(t2), a2 = Array.isArray(r2) ? new ImageData(new Uint8ClampedArray(r2), 1, 1) : r2;
    gu(i2, s2, true, () => {
      !(function(t4, e3, r3, n3) {
        var i3 = t4.h;
        if (i3.activeTexture(i3.TEXTURE0), i3.bindTexture(i3.TEXTURE_2D, e3), i3.activeTexture(i3.TEXTURE1), i3.bindTexture(i3.TEXTURE_2D, t4.u), i3.texImage2D(i3.TEXTURE_2D, 0, i3.RGBA, i3.RGBA, i3.UNSIGNED_BYTE, r3), t4.G && (function(t5, e4) {
          if (t5 !== e4) return false;
          t5 = t5.entries(), e4 = e4.entries();
          for (let [r4, n4] of t5) {
            t5 = r4;
            let i4 = n4, s3 = e4.next();
            if (s3.done) return false;
            let [a3, o2] = s3.value;
            if (t5 !== a3 || i4[0] !== o2[0] || i4[1] !== o2[1] || i4[2] !== o2[2] || i4[3] !== o2[3]) return false;
          }
          return !!e4.next().done;
        })(t4.G, n3)) i3.activeTexture(i3.TEXTURE2), i3.bindTexture(i3.TEXTURE_2D, t4.v);
        else {
          t4.G = n3;
          let e4 = Array(1024).fill(0);
          n3.forEach((t5, r4) => {
            if (4 !== t5.length) throw Error(`Color at index ${r4} is not a four-channel value.`);
            e4[4 * r4] = t5[0], e4[4 * r4 + 1] = t5[1], e4[4 * r4 + 2] = t5[2], e4[4 * r4 + 3] = t5[3];
          }), i3.activeTexture(i3.TEXTURE2), i3.bindTexture(i3.TEXTURE_2D, t4.v), i3.texImage2D(i3.TEXTURE_2D, 0, i3.RGBA, 256, 1, 0, i3.RGBA, i3.UNSIGNED_BYTE, new Uint8Array(e4));
        }
      })(i2, e2, a2, n2), s2.clearColor(0, 0, 0, 0), s2.clear(s2.COLOR_BUFFER_BIT), s2.drawArrays(s2.TRIANGLE_FAN, 0, 4);
      var t3 = i2.h;
      t3.activeTexture(t3.TEXTURE0), t3.bindTexture(t3.TEXTURE_2D, null), t3.activeTexture(t3.TEXTURE1), t3.bindTexture(t3.TEXTURE_2D, null), t3.activeTexture(t3.TEXTURE2), t3.bindTexture(t3.TEXTURE_2D, null);
    });
  }
  function Gu(t2, e2, r2, n2) {
    var i2 = Uu(t2), s2 = (function(t3) {
      return t3.j || (t3.j = new Au()), t3.j;
    })(t2), a2 = Array.isArray(r2) ? new ImageData(new Uint8ClampedArray(r2), 1, 1) : r2, o2 = Array.isArray(n2) ? new ImageData(new Uint8ClampedArray(n2), 1, 1) : n2;
    gu(s2, i2, true, () => {
      var t3 = s2.h;
      t3.activeTexture(t3.TEXTURE0), t3.bindTexture(t3.TEXTURE_2D, e2), t3.activeTexture(t3.TEXTURE1), t3.bindTexture(t3.TEXTURE_2D, s2.v), t3.texImage2D(t3.TEXTURE_2D, 0, t3.RGBA, t3.RGBA, t3.UNSIGNED_BYTE, a2), t3.activeTexture(t3.TEXTURE2), t3.bindTexture(t3.TEXTURE_2D, s2.u), t3.texImage2D(t3.TEXTURE_2D, 0, t3.RGBA, t3.RGBA, t3.UNSIGNED_BYTE, o2), i2.clearColor(0, 0, 0, 0), i2.clear(i2.COLOR_BUFFER_BIT), i2.drawArrays(i2.TRIANGLE_FAN, 0, 4), i2.bindTexture(i2.TEXTURE_2D, null), (t3 = s2.h).activeTexture(t3.TEXTURE0), t3.bindTexture(t3.TEXTURE_2D, null), t3.activeTexture(t3.TEXTURE1), t3.bindTexture(t3.TEXTURE_2D, null), t3.activeTexture(t3.TEXTURE2), t3.bindTexture(t3.TEXTURE_2D, null);
    });
  }
  var Hu = class {
    constructor(t2, e2) {
      "undefined" != typeof CanvasRenderingContext2D && t2 instanceof CanvasRenderingContext2D || t2 instanceof OffscreenCanvasRenderingContext2D ? (this.i = t2, this.v = e2) : this.v = t2;
    }
    A(t2, e2) {
      if (t2) {
        var r2 = $u(this);
        e2 = Nu(e2), r2.save();
        var n2 = r2.canvas, i2 = 0;
        for (let s2 of t2) r2.fillStyle = Du(e2.fillColor, { index: i2, from: s2 }), r2.strokeStyle = Du(e2.color, { index: i2, from: s2 }), r2.lineWidth = Du(e2.lineWidth, { index: i2, from: s2 }), (t2 = new Path2D()).arc(s2.x * n2.width, s2.y * n2.height, Du(e2.radius, { index: i2, from: s2 }), 0, 2 * Math.PI), r2.fill(t2), r2.stroke(t2), ++i2;
        r2.restore();
      }
    }
    u(t2, e2, r2) {
      if (t2 && e2) {
        var n2 = $u(this);
        r2 = Nu(r2), n2.save();
        var i2 = n2.canvas, s2 = 0;
        for (let a2 of e2) {
          n2.beginPath(), e2 = t2[a2.start];
          let o2 = t2[a2.end];
          e2 && o2 && (n2.strokeStyle = Du(r2.color, { index: s2, from: e2, to: o2 }), n2.lineWidth = Du(r2.lineWidth, { index: s2, from: e2, to: o2 }), n2.moveTo(e2.x * i2.width, e2.y * i2.height), n2.lineTo(o2.x * i2.width, o2.y * i2.height)), ++s2, n2.stroke();
        }
        n2.restore();
      }
    }
    D(t2, e2) {
      var r2 = $u(this);
      e2 = Nu(e2), r2.save(), r2.beginPath(), r2.lineWidth = Du(e2.lineWidth, {}), r2.strokeStyle = Du(e2.color, {}), r2.fillStyle = Du(e2.fillColor, {}), r2.moveTo(t2.originX, t2.originY), r2.lineTo(t2.originX + t2.width, t2.originY), r2.lineTo(t2.originX + t2.width, t2.originY + t2.height), r2.lineTo(t2.originX, t2.originY + t2.height), r2.lineTo(t2.originX, t2.originY), r2.stroke(), r2.fill(), r2.restore();
    }
    m(t2, e2, r2 = [0, 0, 0, 255]) {
      this.i ? (function(t3, e3, r3, n2) {
        var i2 = Uu(t3);
        Bu(t3, e3, (e4) => {
          ju(t3, e4, r3, n2), (e4 = $u(t3)).drawImage(i2.canvas, 0, 0, e4.canvas.width, e4.canvas.height);
        });
      })(this, t2, r2, e2) : ju(this, t2.j(), r2, e2);
    }
    F(t2, e2, r2) {
      this.i ? (function(t3, e3, r3, n2) {
        var i2 = Uu(t3);
        Bu(t3, e3, (e4) => {
          Gu(t3, e4, r3, n2), (e4 = $u(t3)).drawImage(i2.canvas, 0, 0, e4.canvas.width, e4.canvas.height);
        });
      })(this, t2, e2, r2) : Gu(this, t2.j(), e2, r2);
    }
    close() {
      this.h?.close(), this.h = void 0, this.j?.close(), this.j = void 0, this.o?.close(), this.o = void 0;
    }
  };
  function Vu(t2, e2) {
    switch (e2) {
      case 0:
        return t2.h.find((t3) => t3 instanceof ImageData);
      case 1:
        return t2.h.find((t3) => "undefined" != typeof ImageBitmap && t3 instanceof ImageBitmap);
      case 2:
        return t2.h.find((t3) => "undefined" != typeof WebGLTexture && t3 instanceof WebGLTexture);
      default:
        throw Error(`Type is not supported: ${e2}`);
    }
  }
  function Wu(t2) {
    var e2 = Vu(t2, 0);
    if (!e2) {
      e2 = Xu(t2);
      let r2 = zu(t2), n2 = new Uint8Array(t2.width * t2.height * 4);
      _u(r2, e2, Ku(t2)), e2.readPixels(0, 0, t2.width, t2.height, e2.RGBA, e2.UNSIGNED_BYTE, n2), yu(r2), e2 = new ImageData(new Uint8ClampedArray(n2.buffer), t2.width, t2.height), t2.h.push(e2);
    }
    return e2;
  }
  function Ku(t2) {
    var e2 = Vu(t2, 2);
    if (!e2) {
      let r2 = Xu(t2);
      e2 = Yu(t2);
      let n2 = Vu(t2, 1) || Wu(t2);
      r2.texImage2D(r2.TEXTURE_2D, 0, r2.RGBA, r2.RGBA, r2.UNSIGNED_BYTE, n2), qu(t2);
    }
    return e2;
  }
  function Xu(t2) {
    if (!t2.canvas) throw Error("Conversion to different image formats require that a canvas is passed when initializing the image.");
    return t2.j || (t2.j = lu(t2.canvas.getContext("webgl2"), "You cannot use a canvas that is already bound to a different type of rendering context.")), t2.j;
  }
  function zu(t2) {
    return t2.i || (t2.i = new Eu()), t2.i;
  }
  function Yu(t2) {
    var e2 = Xu(t2);
    e2.viewport(0, 0, t2.width, t2.height), e2.activeTexture(e2.TEXTURE0);
    var r2 = Vu(t2, 2);
    return r2 || (r2 = vu(zu(t2), e2), t2.h.push(r2), t2.o = true), e2.bindTexture(e2.TEXTURE_2D, r2), r2;
  }
  function qu(t2) {
    t2.j.bindTexture(t2.j.TEXTURE_2D, null);
  }
  function Ju(t2) {
    var e2 = Xu(t2);
    return gu(zu(t2), e2, true, () => (function(t3, e3) {
      var r2 = t3.canvas;
      if (r2.width === t3.width && r2.height === t3.height) return e3();
      var n2 = r2.width, i2 = r2.height;
      return r2.width = t3.width, r2.height = t3.height, t3 = e3(), r2.width = n2, r2.height = i2, t3;
    })(t2, () => {
      if (e2.bindFramebuffer(e2.FRAMEBUFFER, null), e2.clearColor(0, 0, 0, 0), e2.clear(e2.COLOR_BUFFER_BIT), e2.drawArrays(e2.TRIANGLE_FAN, 0, 4), !(t2.canvas instanceof OffscreenCanvas)) throw Error("Conversion to ImageBitmap requires that the MediaPipe Tasks is initialized with an OffscreenCanvas");
      return t2.canvas.transferToImageBitmap();
    }));
  }
  Hu.prototype.close = Hu.prototype.close, Hu.prototype.drawConfidenceMask = Hu.prototype.F, Hu.prototype.drawCategoryMask = Hu.prototype.m, Hu.prototype.drawBoundingBox = Hu.prototype.D, Hu.prototype.drawConnectors = Hu.prototype.u, Hu.prototype.drawLandmarks = Hu.prototype.A, Hu.lerp = function(t2, e2, r2, n2, i2) {
    return Mu(n2 * (1 - (t2 - e2) / (r2 - e2)) + i2 * (1 - (r2 - t2) / (r2 - e2)), n2, i2);
  }, Hu.clamp = Mu;
  var Zu = class {
    constructor(t2, e2, r2, n2, i2, s2, a2) {
      this.h = t2, this.v = e2, this.o = r2, this.canvas = n2, this.i = i2, this.width = s2, this.height = a2, (this.v || this.o) && (0 === --Qu && console.error("You seem to be creating MPImage instances without invoking .close(). This leaks resources."));
    }
    J() {
      return !!Vu(this, 0);
    }
    m() {
      return !!Vu(this, 1);
    }
    D() {
      return !!Vu(this, 2);
    }
    H() {
      return Wu(this);
    }
    A() {
      var t2 = Vu(this, 1);
      return t2 || (Ku(this), Yu(this), t2 = Ju(this), qu(this), this.h.push(t2), this.v = true), t2;
    }
    u() {
      return Ku(this);
    }
    F() {
      var t2 = [];
      for (let e2 of this.h) {
        let r2;
        if (e2 instanceof ImageData) r2 = new ImageData(e2.data, this.width, this.height);
        else if (e2 instanceof WebGLTexture) {
          let t3 = Xu(this), e3 = zu(this);
          t3.activeTexture(t3.TEXTURE1), r2 = vu(e3, t3), t3.bindTexture(t3.TEXTURE_2D, r2), t3.texImage2D(t3.TEXTURE_2D, 0, t3.RGBA, this.width, this.height, 0, t3.RGBA, t3.UNSIGNED_BYTE, null), t3.bindTexture(t3.TEXTURE_2D, null), _u(e3, t3, r2), gu(e3, t3, false, () => {
            Yu(this), t3.clearColor(0, 0, 0, 0), t3.clear(t3.COLOR_BUFFER_BIT), t3.drawArrays(t3.TRIANGLE_FAN, 0, 4), qu(this);
          }), yu(e3), qu(this);
        } else {
          if (!(e2 instanceof ImageBitmap)) throw Error(`Type is not supported: ${e2}`);
          Ku(this), Yu(this), r2 = Ju(this), qu(this);
        }
        t2.push(r2);
      }
      return new Zu(t2, this.m(), this.D(), this.canvas, this.i, this.width, this.height);
    }
    close() {
      this.v && Vu(this, 1).close(), this.o && Xu(this).deleteTexture(Vu(this, 2)), Qu = -1;
    }
  };
  Zu.prototype.close = Zu.prototype.close, Zu.prototype.clone = Zu.prototype.F, Zu.prototype.getAsWebGLTexture = Zu.prototype.u, Zu.prototype.getAsImageBitmap = Zu.prototype.A, Zu.prototype.getAsImageData = Zu.prototype.H, Zu.prototype.hasWebGLTexture = Zu.prototype.D, Zu.prototype.hasImageBitmap = Zu.prototype.m, Zu.prototype.hasImageData = Zu.prototype.J;
  var Qu = 250;
  function tc(...t2) {
    return t2.map(([t3, e2]) => ({ start: t3, end: e2 }));
  }
  var ec;
  var rc = Yh((ec = zh(Kh), class extends ec {
    get qa() {
      return this.l;
    }
    Ba(t2, e2, r2) {
      jh(this, e2, (e3) => {
        var [n2, i2] = Gh(this, t2, e3);
        this.qa._addBoundTextureAsImageToStream(e3, n2, i2, r2);
      });
    }
    sa(t2, e2) {
      Vh(this, t2, e2), jh(this, t2, (t3) => {
        this.qa._attachImageListener(t3);
      });
    }
    ta(t2, e2) {
      Wh(this, t2, e2), jh(this, t2, (t3) => {
        this.qa._attachImageVectorListener(t3);
      });
    }
  }));
  var nc = class extends rc {
  };
  async function ic(t2, e2, r2) {
    return Qh(t2, r2.canvas ?? ($h() ? void 0 : document.createElement("canvas")), e2, r2);
  }
  async function sc(t2, e2, r2) {
    var { O: n2, value: i2 } = await eh(e2, r2, () => Qo());
    return ic(t2, n2, i2);
  }
  async function ac(t2, e2, r2) {
    var { O: n2, value: i2 } = await eh(e2, r2, () => Qo());
    return ic(t2, n2, { baseOptions: { modelAssetBuffer: i2 } });
  }
  async function oc(t2, e2, r2) {
    var { O: n2, value: i2 } = await eh(e2, r2, () => Qo());
    return ic(t2, n2, { baseOptions: { modelAssetPath: i2 } });
  }
  function hc(t2, e2, r2, n2) {
    if (t2.j && void 0 !== n2) {
      var i2 = br(t2.baseOptions, Ga, 3);
      i2?.h() || i2?.i()?.h() ? t2.j.la(n2) : t2.j.ka(n2);
    }
    if (t2.ca) {
      if (i2 = new Ia(), r2?.regionOfInterest) {
        if (!t2.Aa) throw Error("This task doesn't support region-of-interest.");
        let e3 = r2.regionOfInterest;
        if (e3.left >= e3.right || e3.top >= e3.bottom) throw Error("Expected RectF with left < right and top < bottom.");
        if (e3.left < 0 || e3.top < 0 || e3.right > 1 || e3.bottom > 1) throw Error("Expected RectF values to be in [0,1].");
        Mr(i2, 1, (e3.left + e3.right) / 2), Mr(i2, 2, (e3.top + e3.bottom) / 2), Mr(i2, 4, e3.right - e3.left), Mr(i2, 3, e3.bottom - e3.top);
      } else Mr(i2, 1, 0.5), Mr(i2, 2, 0.5), Mr(i2, 4, 1), Mr(i2, 3, 1);
      if (r2?.rotationDegrees) {
        if (r2?.rotationDegrees % 90 != 0) throw Error("Expected rotation to be a multiple of 90\xB0.");
        if (Mr(i2, 5, -Math.PI * r2.rotationDegrees / 180), r2?.rotationDegrees % 180 != 0) {
          let [t3, n3] = Bh(e2);
          r2 = Or(i2, 4) * t3 / n3, Mr(i2, 4, Or(i2, 3) * n3 / t3), Mr(i2, 3, r2);
        }
      }
      t2.h.addProtoToStream(i2.h(), "mediapipe.NormalizedRect", t2.ca, n2);
    }
    t2.h.Ba(e2, t2.za, n2 ?? performance.now()), t2.finishProcessing(n2);
  }
  function uc(t2, e2, r2) {
    if (t2.L) throw Error("Task is not initialized with image mode. 'runningMode' must be set to 'IMAGE'.");
    hc(t2, e2, r2, t2.H + 1);
  }
  function cc(t2, e2, r2, n2) {
    if (!t2.L) throw Error("Task is not initialized with video mode. 'runningMode' must be set to 'VIDEO'.");
    hc(t2, e2, r2, n2);
  }
  function lc(t2, e2, r2, n2) {
    var i2 = e2.data, s2 = e2.width, a2 = s2 * (e2 = e2.height);
    if ((i2 instanceof Uint8Array || i2 instanceof Float32Array) && i2.length !== a2) throw Error("Unsupported channel count: " + i2.length / a2);
    return t2 = new Cu([i2], r2, false, t2.h.l.canvas, t2.U, s2, e2), n2 ? t2.F() : t2;
  }
  var dc = class extends ou {
    constructor(t2, e2, r2, n2) {
      super(t2), this.h = t2, this.za = e2, this.ca = r2, this.Aa = n2, this.U = new Eu(), this.L = false;
    }
    v(t2, e2 = true, r2 = false, n2 = false) {
      if ("runningMode" in t2 && (this.L = !!t2.runningMode && "IMAGE" !== t2.runningMode, sr(this.baseOptions, 2, zt(this.L))), void 0 !== t2.canvas && this.h.l.canvas !== t2.canvas) throw Error("You must create a new task to reset the canvas.");
      return super.v(t2, e2, r2, n2);
    }
    close() {
      this.U.close(), super.close();
    }
  };
  dc.prototype.close = dc.prototype.close;
  var fc = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "image_in", "norm_rect_in", false), this.m = { detections: [] }, Lr(t2 = this.i = new Ya(), 0, 1, e2 = new Wa()), Mr(this.i, 2, 0.5), Mr(this.i, 3, 0.3);
    }
    D() {
      return "FaceDetector";
    }
    get baseOptions() {
      return br(this.i, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.i, 0, 1, t2);
    }
    C(t2) {
      return "minDetectionConfidence" in t2 && Mr(this.i, 2, t2.minDetectionConfidence ?? 0.5), "minSuppressionThreshold" in t2 && Mr(this.i, 3, t2.minSuppressionThreshold ?? 0.3), this.v(t2);
    }
    u(t2, e2) {
      return this.m = { detections: [] }, uc(this, t2, e2), this.m;
    }
    A(t2, e2, r2) {
      return this.m = { detections: [] }, cc(this, t2, r2, e2), this.m;
    }
    o() {
      var t2 = new fa();
      la(t2, "image_in"), la(t2, "norm_rect_in"), da(t2, "detections");
      var e2 = new ea();
      ai(e2, Ja, this.i);
      var r2 = new aa();
      $r(r2, 2, "mediapipe.tasks.vision.face_detector.FaceDetectorGraph"), ia(r2, "IMAGE:image_in"), ia(r2, "NORM_RECT:norm_rect_in"), sa(r2, "DETECTIONS:detections"), r2.C(e2), ca(t2, r2), this.h.attachProtoVectorListener("detections", (t3, e3) => {
        for (let e4 of t3) t3 = ba(e4), this.m.detections.push(Wo(t3));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("detections", (t3) => {
        nu(this, t3);
      }), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  fc.prototype.detectForVideo = fc.prototype.A, fc.prototype.detect = fc.prototype.u, fc.prototype.setOptions = fc.prototype.C, fc.createFromModelPath = function(t2, e2) {
    return oc(fc, t2, e2);
  }, fc.createFromModelBuffer = function(t2, e2) {
    return ac(fc, t2, e2);
  }, fc.createFromOptions = function(t2, e2) {
    return sc(fc, t2, e2);
  };
  var pc = tc([61, 146], [146, 91], [91, 181], [181, 84], [84, 17], [17, 314], [314, 405], [405, 321], [321, 375], [375, 291], [61, 185], [185, 40], [40, 39], [39, 37], [37, 0], [0, 267], [267, 269], [269, 270], [270, 409], [409, 291], [78, 95], [95, 88], [88, 178], [178, 87], [87, 14], [14, 317], [317, 402], [402, 318], [318, 324], [324, 308], [78, 191], [191, 80], [80, 81], [81, 82], [82, 13], [13, 312], [312, 311], [311, 310], [310, 415], [415, 308]);
  var mc = tc([263, 249], [249, 390], [390, 373], [373, 374], [374, 380], [380, 381], [381, 382], [382, 362], [263, 466], [466, 388], [388, 387], [387, 386], [386, 385], [385, 384], [384, 398], [398, 362]);
  var gc = tc([276, 283], [283, 282], [282, 295], [295, 285], [300, 293], [293, 334], [334, 296], [296, 336]);
  var vc = tc([474, 475], [475, 476], [476, 477], [477, 474]);
  var _c = tc([33, 7], [7, 163], [163, 144], [144, 145], [145, 153], [153, 154], [154, 155], [155, 133], [33, 246], [246, 161], [161, 160], [160, 159], [159, 158], [158, 157], [157, 173], [173, 133]);
  var yc = tc([46, 53], [53, 52], [52, 65], [65, 55], [70, 63], [63, 105], [105, 66], [66, 107]);
  var Ec = tc([469, 470], [470, 471], [471, 472], [472, 469]);
  var wc = tc([10, 338], [338, 297], [297, 332], [332, 284], [284, 251], [251, 389], [389, 356], [356, 454], [454, 323], [323, 361], [361, 288], [288, 397], [397, 365], [365, 379], [379, 378], [378, 400], [400, 377], [377, 152], [152, 148], [148, 176], [176, 149], [149, 150], [150, 136], [136, 172], [172, 58], [58, 132], [132, 93], [93, 234], [234, 127], [127, 162], [162, 21], [21, 54], [54, 103], [103, 67], [67, 109], [109, 10]);
  var Ac = [...pc, ...mc, ...gc, ..._c, ...yc, ...wc];
  var bc = tc([127, 34], [34, 139], [139, 127], [11, 0], [0, 37], [37, 11], [232, 231], [231, 120], [120, 232], [72, 37], [37, 39], [39, 72], [128, 121], [121, 47], [47, 128], [232, 121], [121, 128], [128, 232], [104, 69], [69, 67], [67, 104], [175, 171], [171, 148], [148, 175], [118, 50], [50, 101], [101, 118], [73, 39], [39, 40], [40, 73], [9, 151], [151, 108], [108, 9], [48, 115], [115, 131], [131, 48], [194, 204], [204, 211], [211, 194], [74, 40], [40, 185], [185, 74], [80, 42], [42, 183], [183, 80], [40, 92], [92, 186], [186, 40], [230, 229], [229, 118], [118, 230], [202, 212], [212, 214], [214, 202], [83, 18], [18, 17], [17, 83], [76, 61], [61, 146], [146, 76], [160, 29], [29, 30], [30, 160], [56, 157], [157, 173], [173, 56], [106, 204], [204, 194], [194, 106], [135, 214], [214, 192], [192, 135], [203, 165], [165, 98], [98, 203], [21, 71], [71, 68], [68, 21], [51, 45], [45, 4], [4, 51], [144, 24], [24, 23], [23, 144], [77, 146], [146, 91], [91, 77], [205, 50], [50, 187], [187, 205], [201, 200], [200, 18], [18, 201], [91, 106], [106, 182], [182, 91], [90, 91], [91, 181], [181, 90], [85, 84], [84, 17], [17, 85], [206, 203], [203, 36], [36, 206], [148, 171], [171, 140], [140, 148], [92, 40], [40, 39], [39, 92], [193, 189], [189, 244], [244, 193], [159, 158], [158, 28], [28, 159], [247, 246], [246, 161], [161, 247], [236, 3], [3, 196], [196, 236], [54, 68], [68, 104], [104, 54], [193, 168], [168, 8], [8, 193], [117, 228], [228, 31], [31, 117], [189, 193], [193, 55], [55, 189], [98, 97], [97, 99], [99, 98], [126, 47], [47, 100], [100, 126], [166, 79], [79, 218], [218, 166], [155, 154], [154, 26], [26, 155], [209, 49], [49, 131], [131, 209], [135, 136], [136, 150], [150, 135], [47, 126], [126, 217], [217, 47], [223, 52], [52, 53], [53, 223], [45, 51], [51, 134], [134, 45], [211, 170], [170, 140], [140, 211], [67, 69], [69, 108], [108, 67], [43, 106], [106, 91], [91, 43], [230, 119], [119, 120], [120, 230], [226, 130], [130, 247], [247, 226], [63, 53], [53, 52], [52, 63], [238, 20], [20, 242], [242, 238], [46, 70], [70, 156], [156, 46], [78, 62], [62, 96], [96, 78], [46, 53], [53, 63], [63, 46], [143, 34], [34, 227], [227, 143], [123, 117], [117, 111], [111, 123], [44, 125], [125, 19], [19, 44], [236, 134], [134, 51], [51, 236], [216, 206], [206, 205], [205, 216], [154, 153], [153, 22], [22, 154], [39, 37], [37, 167], [167, 39], [200, 201], [201, 208], [208, 200], [36, 142], [142, 100], [100, 36], [57, 212], [212, 202], [202, 57], [20, 60], [60, 99], [99, 20], [28, 158], [158, 157], [157, 28], [35, 226], [226, 113], [113, 35], [160, 159], [159, 27], [27, 160], [204, 202], [202, 210], [210, 204], [113, 225], [225, 46], [46, 113], [43, 202], [202, 204], [204, 43], [62, 76], [76, 77], [77, 62], [137, 123], [123, 116], [116, 137], [41, 38], [38, 72], [72, 41], [203, 129], [129, 142], [142, 203], [64, 98], [98, 240], [240, 64], [49, 102], [102, 64], [64, 49], [41, 73], [73, 74], [74, 41], [212, 216], [216, 207], [207, 212], [42, 74], [74, 184], [184, 42], [169, 170], [170, 211], [211, 169], [170, 149], [149, 176], [176, 170], [105, 66], [66, 69], [69, 105], [122, 6], [6, 168], [168, 122], [123, 147], [147, 187], [187, 123], [96, 77], [77, 90], [90, 96], [65, 55], [55, 107], [107, 65], [89, 90], [90, 180], [180, 89], [101, 100], [100, 120], [120, 101], [63, 105], [105, 104], [104, 63], [93, 137], [137, 227], [227, 93], [15, 86], [86, 85], [85, 15], [129, 102], [102, 49], [49, 129], [14, 87], [87, 86], [86, 14], [55, 8], [8, 9], [9, 55], [100, 47], [47, 121], [121, 100], [145, 23], [23, 22], [22, 145], [88, 89], [89, 179], [179, 88], [6, 122], [122, 196], [196, 6], [88, 95], [95, 96], [96, 88], [138, 172], [172, 136], [136, 138], [215, 58], [58, 172], [172, 215], [115, 48], [48, 219], [219, 115], [42, 80], [80, 81], [81, 42], [195, 3], [3, 51], [51, 195], [43, 146], [146, 61], [61, 43], [171, 175], [175, 199], [199, 171], [81, 82], [82, 38], [38, 81], [53, 46], [46, 225], [225, 53], [144, 163], [163, 110], [110, 144], [52, 65], [65, 66], [66, 52], [229, 228], [228, 117], [117, 229], [34, 127], [127, 234], [234, 34], [107, 108], [108, 69], [69, 107], [109, 108], [108, 151], [151, 109], [48, 64], [64, 235], [235, 48], [62, 78], [78, 191], [191, 62], [129, 209], [209, 126], [126, 129], [111, 35], [35, 143], [143, 111], [117, 123], [123, 50], [50, 117], [222, 65], [65, 52], [52, 222], [19, 125], [125, 141], [141, 19], [221, 55], [55, 65], [65, 221], [3, 195], [195, 197], [197, 3], [25, 7], [7, 33], [33, 25], [220, 237], [237, 44], [44, 220], [70, 71], [71, 139], [139, 70], [122, 193], [193, 245], [245, 122], [247, 130], [130, 33], [33, 247], [71, 21], [21, 162], [162, 71], [170, 169], [169, 150], [150, 170], [188, 174], [174, 196], [196, 188], [216, 186], [186, 92], [92, 216], [2, 97], [97, 167], [167, 2], [141, 125], [125, 241], [241, 141], [164, 167], [167, 37], [37, 164], [72, 38], [38, 12], [12, 72], [38, 82], [82, 13], [13, 38], [63, 68], [68, 71], [71, 63], [226, 35], [35, 111], [111, 226], [101, 50], [50, 205], [205, 101], [206, 92], [92, 165], [165, 206], [209, 198], [198, 217], [217, 209], [165, 167], [167, 97], [97, 165], [220, 115], [115, 218], [218, 220], [133, 112], [112, 243], [243, 133], [239, 238], [238, 241], [241, 239], [214, 135], [135, 169], [169, 214], [190, 173], [173, 133], [133, 190], [171, 208], [208, 32], [32, 171], [125, 44], [44, 237], [237, 125], [86, 87], [87, 178], [178, 86], [85, 86], [86, 179], [179, 85], [84, 85], [85, 180], [180, 84], [83, 84], [84, 181], [181, 83], [201, 83], [83, 182], [182, 201], [137, 93], [93, 132], [132, 137], [76, 62], [62, 183], [183, 76], [61, 76], [76, 184], [184, 61], [57, 61], [61, 185], [185, 57], [212, 57], [57, 186], [186, 212], [214, 207], [207, 187], [187, 214], [34, 143], [143, 156], [156, 34], [79, 239], [239, 237], [237, 79], [123, 137], [137, 177], [177, 123], [44, 1], [1, 4], [4, 44], [201, 194], [194, 32], [32, 201], [64, 102], [102, 129], [129, 64], [213, 215], [215, 138], [138, 213], [59, 166], [166, 219], [219, 59], [242, 99], [99, 97], [97, 242], [2, 94], [94, 141], [141, 2], [75, 59], [59, 235], [235, 75], [24, 110], [110, 228], [228, 24], [25, 130], [130, 226], [226, 25], [23, 24], [24, 229], [229, 23], [22, 23], [23, 230], [230, 22], [26, 22], [22, 231], [231, 26], [112, 26], [26, 232], [232, 112], [189, 190], [190, 243], [243, 189], [221, 56], [56, 190], [190, 221], [28, 56], [56, 221], [221, 28], [27, 28], [28, 222], [222, 27], [29, 27], [27, 223], [223, 29], [30, 29], [29, 224], [224, 30], [247, 30], [30, 225], [225, 247], [238, 79], [79, 20], [20, 238], [166, 59], [59, 75], [75, 166], [60, 75], [75, 240], [240, 60], [147, 177], [177, 215], [215, 147], [20, 79], [79, 166], [166, 20], [187, 147], [147, 213], [213, 187], [112, 233], [233, 244], [244, 112], [233, 128], [128, 245], [245, 233], [128, 114], [114, 188], [188, 128], [114, 217], [217, 174], [174, 114], [131, 115], [115, 220], [220, 131], [217, 198], [198, 236], [236, 217], [198, 131], [131, 134], [134, 198], [177, 132], [132, 58], [58, 177], [143, 35], [35, 124], [124, 143], [110, 163], [163, 7], [7, 110], [228, 110], [110, 25], [25, 228], [356, 389], [389, 368], [368, 356], [11, 302], [302, 267], [267, 11], [452, 350], [350, 349], [349, 452], [302, 303], [303, 269], [269, 302], [357, 343], [343, 277], [277, 357], [452, 453], [453, 357], [357, 452], [333, 332], [332, 297], [297, 333], [175, 152], [152, 377], [377, 175], [347, 348], [348, 330], [330, 347], [303, 304], [304, 270], [270, 303], [9, 336], [336, 337], [337, 9], [278, 279], [279, 360], [360, 278], [418, 262], [262, 431], [431, 418], [304, 408], [408, 409], [409, 304], [310, 415], [415, 407], [407, 310], [270, 409], [409, 410], [410, 270], [450, 348], [348, 347], [347, 450], [422, 430], [430, 434], [434, 422], [313, 314], [314, 17], [17, 313], [306, 307], [307, 375], [375, 306], [387, 388], [388, 260], [260, 387], [286, 414], [414, 398], [398, 286], [335, 406], [406, 418], [418, 335], [364, 367], [367, 416], [416, 364], [423, 358], [358, 327], [327, 423], [251, 284], [284, 298], [298, 251], [281, 5], [5, 4], [4, 281], [373, 374], [374, 253], [253, 373], [307, 320], [320, 321], [321, 307], [425, 427], [427, 411], [411, 425], [421, 313], [313, 18], [18, 421], [321, 405], [405, 406], [406, 321], [320, 404], [404, 405], [405, 320], [315, 16], [16, 17], [17, 315], [426, 425], [425, 266], [266, 426], [377, 400], [400, 369], [369, 377], [322, 391], [391, 269], [269, 322], [417, 465], [465, 464], [464, 417], [386, 257], [257, 258], [258, 386], [466, 260], [260, 388], [388, 466], [456, 399], [399, 419], [419, 456], [284, 332], [332, 333], [333, 284], [417, 285], [285, 8], [8, 417], [346, 340], [340, 261], [261, 346], [413, 441], [441, 285], [285, 413], [327, 460], [460, 328], [328, 327], [355, 371], [371, 329], [329, 355], [392, 439], [439, 438], [438, 392], [382, 341], [341, 256], [256, 382], [429, 420], [420, 360], [360, 429], [364, 394], [394, 379], [379, 364], [277, 343], [343, 437], [437, 277], [443, 444], [444, 283], [283, 443], [275, 440], [440, 363], [363, 275], [431, 262], [262, 369], [369, 431], [297, 338], [338, 337], [337, 297], [273, 375], [375, 321], [321, 273], [450, 451], [451, 349], [349, 450], [446, 342], [342, 467], [467, 446], [293, 334], [334, 282], [282, 293], [458, 461], [461, 462], [462, 458], [276, 353], [353, 383], [383, 276], [308, 324], [324, 325], [325, 308], [276, 300], [300, 293], [293, 276], [372, 345], [345, 447], [447, 372], [352, 345], [345, 340], [340, 352], [274, 1], [1, 19], [19, 274], [456, 248], [248, 281], [281, 456], [436, 427], [427, 425], [425, 436], [381, 256], [256, 252], [252, 381], [269, 391], [391, 393], [393, 269], [200, 199], [199, 428], [428, 200], [266, 330], [330, 329], [329, 266], [287, 273], [273, 422], [422, 287], [250, 462], [462, 328], [328, 250], [258, 286], [286, 384], [384, 258], [265, 353], [353, 342], [342, 265], [387, 259], [259, 257], [257, 387], [424, 431], [431, 430], [430, 424], [342, 353], [353, 276], [276, 342], [273, 335], [335, 424], [424, 273], [292, 325], [325, 307], [307, 292], [366, 447], [447, 345], [345, 366], [271, 303], [303, 302], [302, 271], [423, 266], [266, 371], [371, 423], [294, 455], [455, 460], [460, 294], [279, 278], [278, 294], [294, 279], [271, 272], [272, 304], [304, 271], [432, 434], [434, 427], [427, 432], [272, 407], [407, 408], [408, 272], [394, 430], [430, 431], [431, 394], [395, 369], [369, 400], [400, 395], [334, 333], [333, 299], [299, 334], [351, 417], [417, 168], [168, 351], [352, 280], [280, 411], [411, 352], [325, 319], [319, 320], [320, 325], [295, 296], [296, 336], [336, 295], [319, 403], [403, 404], [404, 319], [330, 348], [348, 349], [349, 330], [293, 298], [298, 333], [333, 293], [323, 454], [454, 447], [447, 323], [15, 16], [16, 315], [315, 15], [358, 429], [429, 279], [279, 358], [14, 15], [15, 316], [316, 14], [285, 336], [336, 9], [9, 285], [329, 349], [349, 350], [350, 329], [374, 380], [380, 252], [252, 374], [318, 402], [402, 403], [403, 318], [6, 197], [197, 419], [419, 6], [318, 319], [319, 325], [325, 318], [367, 364], [364, 365], [365, 367], [435, 367], [367, 397], [397, 435], [344, 438], [438, 439], [439, 344], [272, 271], [271, 311], [311, 272], [195, 5], [5, 281], [281, 195], [273, 287], [287, 291], [291, 273], [396, 428], [428, 199], [199, 396], [311, 271], [271, 268], [268, 311], [283, 444], [444, 445], [445, 283], [373, 254], [254, 339], [339, 373], [282, 334], [334, 296], [296, 282], [449, 347], [347, 346], [346, 449], [264, 447], [447, 454], [454, 264], [336, 296], [296, 299], [299, 336], [338, 10], [10, 151], [151, 338], [278, 439], [439, 455], [455, 278], [292, 407], [407, 415], [415, 292], [358, 371], [371, 355], [355, 358], [340, 345], [345, 372], [372, 340], [346, 347], [347, 280], [280, 346], [442, 443], [443, 282], [282, 442], [19, 94], [94, 370], [370, 19], [441, 442], [442, 295], [295, 441], [248, 419], [419, 197], [197, 248], [263, 255], [255, 359], [359, 263], [440, 275], [275, 274], [274, 440], [300, 383], [383, 368], [368, 300], [351, 412], [412, 465], [465, 351], [263, 467], [467, 466], [466, 263], [301, 368], [368, 389], [389, 301], [395, 378], [378, 379], [379, 395], [412, 351], [351, 419], [419, 412], [436, 426], [426, 322], [322, 436], [2, 164], [164, 393], [393, 2], [370, 462], [462, 461], [461, 370], [164, 0], [0, 267], [267, 164], [302, 11], [11, 12], [12, 302], [268, 12], [12, 13], [13, 268], [293, 300], [300, 301], [301, 293], [446, 261], [261, 340], [340, 446], [330, 266], [266, 425], [425, 330], [426, 423], [423, 391], [391, 426], [429, 355], [355, 437], [437, 429], [391, 327], [327, 326], [326, 391], [440, 457], [457, 438], [438, 440], [341, 382], [382, 362], [362, 341], [459, 457], [457, 461], [461, 459], [434, 430], [430, 394], [394, 434], [414, 463], [463, 362], [362, 414], [396, 369], [369, 262], [262, 396], [354, 461], [461, 457], [457, 354], [316, 403], [403, 402], [402, 316], [315, 404], [404, 403], [403, 315], [314, 405], [405, 404], [404, 314], [313, 406], [406, 405], [405, 313], [421, 418], [418, 406], [406, 421], [366, 401], [401, 361], [361, 366], [306, 408], [408, 407], [407, 306], [291, 409], [409, 408], [408, 291], [287, 410], [410, 409], [409, 287], [432, 436], [436, 410], [410, 432], [434, 416], [416, 411], [411, 434], [264, 368], [368, 383], [383, 264], [309, 438], [438, 457], [457, 309], [352, 376], [376, 401], [401, 352], [274, 275], [275, 4], [4, 274], [421, 428], [428, 262], [262, 421], [294, 327], [327, 358], [358, 294], [433, 416], [416, 367], [367, 433], [289, 455], [455, 439], [439, 289], [462, 370], [370, 326], [326, 462], [2, 326], [326, 370], [370, 2], [305, 460], [460, 455], [455, 305], [254, 449], [449, 448], [448, 254], [255, 261], [261, 446], [446, 255], [253, 450], [450, 449], [449, 253], [252, 451], [451, 450], [450, 252], [256, 452], [452, 451], [451, 256], [341, 453], [453, 452], [452, 341], [413, 464], [464, 463], [463, 413], [441, 413], [413, 414], [414, 441], [258, 442], [442, 441], [441, 258], [257, 443], [443, 442], [442, 257], [259, 444], [444, 443], [443, 259], [260, 445], [445, 444], [444, 260], [467, 342], [342, 445], [445, 467], [459, 458], [458, 250], [250, 459], [289, 392], [392, 290], [290, 289], [290, 328], [328, 460], [460, 290], [376, 433], [433, 435], [435, 376], [250, 290], [290, 392], [392, 250], [411, 416], [416, 433], [433, 411], [341, 463], [463, 464], [464, 341], [453, 464], [464, 465], [465, 453], [357, 465], [465, 412], [412, 357], [343, 412], [412, 399], [399, 343], [360, 363], [363, 440], [440, 360], [437, 399], [399, 456], [456, 437], [420, 456], [456, 363], [363, 420], [401, 435], [435, 288], [288, 401], [372, 383], [383, 353], [353, 372], [339, 255], [255, 249], [249, 339], [448, 261], [261, 255], [255, 448], [133, 243], [243, 190], [190, 133], [133, 155], [155, 112], [112, 133], [33, 246], [246, 247], [247, 33], [33, 130], [130, 25], [25, 33], [398, 384], [384, 286], [286, 398], [362, 398], [398, 414], [414, 362], [362, 463], [463, 341], [341, 362], [263, 359], [359, 467], [467, 263], [263, 249], [249, 255], [255, 263], [466, 467], [467, 260], [260, 466], [75, 60], [60, 166], [166, 75], [238, 239], [239, 79], [79, 238], [162, 127], [127, 139], [139, 162], [72, 11], [11, 37], [37, 72], [121, 232], [232, 120], [120, 121], [73, 72], [72, 39], [39, 73], [114, 128], [128, 47], [47, 114], [233, 232], [232, 128], [128, 233], [103, 104], [104, 67], [67, 103], [152, 175], [175, 148], [148, 152], [119, 118], [118, 101], [101, 119], [74, 73], [73, 40], [40, 74], [107, 9], [9, 108], [108, 107], [49, 48], [48, 131], [131, 49], [32, 194], [194, 211], [211, 32], [184, 74], [74, 185], [185, 184], [191, 80], [80, 183], [183, 191], [185, 40], [40, 186], [186, 185], [119, 230], [230, 118], [118, 119], [210, 202], [202, 214], [214, 210], [84, 83], [83, 17], [17, 84], [77, 76], [76, 146], [146, 77], [161, 160], [160, 30], [30, 161], [190, 56], [56, 173], [173, 190], [182, 106], [106, 194], [194, 182], [138, 135], [135, 192], [192, 138], [129, 203], [203, 98], [98, 129], [54, 21], [21, 68], [68, 54], [5, 51], [51, 4], [4, 5], [145, 144], [144, 23], [23, 145], [90, 77], [77, 91], [91, 90], [207, 205], [205, 187], [187, 207], [83, 201], [201, 18], [18, 83], [181, 91], [91, 182], [182, 181], [180, 90], [90, 181], [181, 180], [16, 85], [85, 17], [17, 16], [205, 206], [206, 36], [36, 205], [176, 148], [148, 140], [140, 176], [165, 92], [92, 39], [39, 165], [245, 193], [193, 244], [244, 245], [27, 159], [159, 28], [28, 27], [30, 247], [247, 161], [161, 30], [174, 236], [236, 196], [196, 174], [103, 54], [54, 104], [104, 103], [55, 193], [193, 8], [8, 55], [111, 117], [117, 31], [31, 111], [221, 189], [189, 55], [55, 221], [240, 98], [98, 99], [99, 240], [142, 126], [126, 100], [100, 142], [219, 166], [166, 218], [218, 219], [112, 155], [155, 26], [26, 112], [198, 209], [209, 131], [131, 198], [169, 135], [135, 150], [150, 169], [114, 47], [47, 217], [217, 114], [224, 223], [223, 53], [53, 224], [220, 45], [45, 134], [134, 220], [32, 211], [211, 140], [140, 32], [109, 67], [67, 108], [108, 109], [146, 43], [43, 91], [91, 146], [231, 230], [230, 120], [120, 231], [113, 226], [226, 247], [247, 113], [105, 63], [63, 52], [52, 105], [241, 238], [238, 242], [242, 241], [124, 46], [46, 156], [156, 124], [95, 78], [78, 96], [96, 95], [70, 46], [46, 63], [63, 70], [116, 143], [143, 227], [227, 116], [116, 123], [123, 111], [111, 116], [1, 44], [44, 19], [19, 1], [3, 236], [236, 51], [51, 3], [207, 216], [216, 205], [205, 207], [26, 154], [154, 22], [22, 26], [165, 39], [39, 167], [167, 165], [199, 200], [200, 208], [208, 199], [101, 36], [36, 100], [100, 101], [43, 57], [57, 202], [202, 43], [242, 20], [20, 99], [99, 242], [56, 28], [28, 157], [157, 56], [124, 35], [35, 113], [113, 124], [29, 160], [160, 27], [27, 29], [211, 204], [204, 210], [210, 211], [124, 113], [113, 46], [46, 124], [106, 43], [43, 204], [204, 106], [96, 62], [62, 77], [77, 96], [227, 137], [137, 116], [116, 227], [73, 41], [41, 72], [72, 73], [36, 203], [203, 142], [142, 36], [235, 64], [64, 240], [240, 235], [48, 49], [49, 64], [64, 48], [42, 41], [41, 74], [74, 42], [214, 212], [212, 207], [207, 214], [183, 42], [42, 184], [184, 183], [210, 169], [169, 211], [211, 210], [140, 170], [170, 176], [176, 140], [104, 105], [105, 69], [69, 104], [193, 122], [122, 168], [168, 193], [50, 123], [123, 187], [187, 50], [89, 96], [96, 90], [90, 89], [66, 65], [65, 107], [107, 66], [179, 89], [89, 180], [180, 179], [119, 101], [101, 120], [120, 119], [68, 63], [63, 104], [104, 68], [234, 93], [93, 227], [227, 234], [16, 15], [15, 85], [85, 16], [209, 129], [129, 49], [49, 209], [15, 14], [14, 86], [86, 15], [107, 55], [55, 9], [9, 107], [120, 100], [100, 121], [121, 120], [153, 145], [145, 22], [22, 153], [178, 88], [88, 179], [179, 178], [197, 6], [6, 196], [196, 197], [89, 88], [88, 96], [96, 89], [135, 138], [138, 136], [136, 135], [138, 215], [215, 172], [172, 138], [218, 115], [115, 219], [219, 218], [41, 42], [42, 81], [81, 41], [5, 195], [195, 51], [51, 5], [57, 43], [43, 61], [61, 57], [208, 171], [171, 199], [199, 208], [41, 81], [81, 38], [38, 41], [224, 53], [53, 225], [225, 224], [24, 144], [144, 110], [110, 24], [105, 52], [52, 66], [66, 105], [118, 229], [229, 117], [117, 118], [227, 34], [34, 234], [234, 227], [66, 107], [107, 69], [69, 66], [10, 109], [109, 151], [151, 10], [219, 48], [48, 235], [235, 219], [183, 62], [62, 191], [191, 183], [142, 129], [129, 126], [126, 142], [116, 111], [111, 143], [143, 116], [118, 117], [117, 50], [50, 118], [223, 222], [222, 52], [52, 223], [94, 19], [19, 141], [141, 94], [222, 221], [221, 65], [65, 222], [196, 3], [3, 197], [197, 196], [45, 220], [220, 44], [44, 45], [156, 70], [70, 139], [139, 156], [188, 122], [122, 245], [245, 188], [139, 71], [71, 162], [162, 139], [149, 170], [170, 150], [150, 149], [122, 188], [188, 196], [196, 122], [206, 216], [216, 92], [92, 206], [164, 2], [2, 167], [167, 164], [242, 141], [141, 241], [241, 242], [0, 164], [164, 37], [37, 0], [11, 72], [72, 12], [12, 11], [12, 38], [38, 13], [13, 12], [70, 63], [63, 71], [71, 70], [31, 226], [226, 111], [111, 31], [36, 101], [101, 205], [205, 36], [203, 206], [206, 165], [165, 203], [126, 209], [209, 217], [217, 126], [98, 165], [165, 97], [97, 98], [237, 220], [220, 218], [218, 237], [237, 239], [239, 241], [241, 237], [210, 214], [214, 169], [169, 210], [140, 171], [171, 32], [32, 140], [241, 125], [125, 237], [237, 241], [179, 86], [86, 178], [178, 179], [180, 85], [85, 179], [179, 180], [181, 84], [84, 180], [180, 181], [182, 83], [83, 181], [181, 182], [194, 201], [201, 182], [182, 194], [177, 137], [137, 132], [132, 177], [184, 76], [76, 183], [183, 184], [185, 61], [61, 184], [184, 185], [186, 57], [57, 185], [185, 186], [216, 212], [212, 186], [186, 216], [192, 214], [214, 187], [187, 192], [139, 34], [34, 156], [156, 139], [218, 79], [79, 237], [237, 218], [147, 123], [123, 177], [177, 147], [45, 44], [44, 4], [4, 45], [208, 201], [201, 32], [32, 208], [98, 64], [64, 129], [129, 98], [192, 213], [213, 138], [138, 192], [235, 59], [59, 219], [219, 235], [141, 242], [242, 97], [97, 141], [97, 2], [2, 141], [141, 97], [240, 75], [75, 235], [235, 240], [229, 24], [24, 228], [228, 229], [31, 25], [25, 226], [226, 31], [230, 23], [23, 229], [229, 230], [231, 22], [22, 230], [230, 231], [232, 26], [26, 231], [231, 232], [233, 112], [112, 232], [232, 233], [244, 189], [189, 243], [243, 244], [189, 221], [221, 190], [190, 189], [222, 28], [28, 221], [221, 222], [223, 27], [27, 222], [222, 223], [224, 29], [29, 223], [223, 224], [225, 30], [30, 224], [224, 225], [113, 247], [247, 225], [225, 113], [99, 60], [60, 240], [240, 99], [213, 147], [147, 215], [215, 213], [60, 20], [20, 166], [166, 60], [192, 187], [187, 213], [213, 192], [243, 112], [112, 244], [244, 243], [244, 233], [233, 245], [245, 244], [245, 128], [128, 188], [188, 245], [188, 114], [114, 174], [174, 188], [134, 131], [131, 220], [220, 134], [174, 217], [217, 236], [236, 174], [236, 198], [198, 134], [134, 236], [215, 177], [177, 58], [58, 215], [156, 143], [143, 124], [124, 156], [25, 110], [110, 7], [7, 25], [31, 228], [228, 25], [25, 31], [264, 356], [356, 368], [368, 264], [0, 11], [11, 267], [267, 0], [451, 452], [452, 349], [349, 451], [267, 302], [302, 269], [269, 267], [350, 357], [357, 277], [277, 350], [350, 452], [452, 357], [357, 350], [299, 333], [333, 297], [297, 299], [396, 175], [175, 377], [377, 396], [280, 347], [347, 330], [330, 280], [269, 303], [303, 270], [270, 269], [151, 9], [9, 337], [337, 151], [344, 278], [278, 360], [360, 344], [424, 418], [418, 431], [431, 424], [270, 304], [304, 409], [409, 270], [272, 310], [310, 407], [407, 272], [322, 270], [270, 410], [410, 322], [449, 450], [450, 347], [347, 449], [432, 422], [422, 434], [434, 432], [18, 313], [313, 17], [17, 18], [291, 306], [306, 375], [375, 291], [259, 387], [387, 260], [260, 259], [424, 335], [335, 418], [418, 424], [434, 364], [364, 416], [416, 434], [391, 423], [423, 327], [327, 391], [301, 251], [251, 298], [298, 301], [275, 281], [281, 4], [4, 275], [254, 373], [373, 253], [253, 254], [375, 307], [307, 321], [321, 375], [280, 425], [425, 411], [411, 280], [200, 421], [421, 18], [18, 200], [335, 321], [321, 406], [406, 335], [321, 320], [320, 405], [405, 321], [314, 315], [315, 17], [17, 314], [423, 426], [426, 266], [266, 423], [396, 377], [377, 369], [369, 396], [270, 322], [322, 269], [269, 270], [413, 417], [417, 464], [464, 413], [385, 386], [386, 258], [258, 385], [248, 456], [456, 419], [419, 248], [298, 284], [284, 333], [333, 298], [168, 417], [417, 8], [8, 168], [448, 346], [346, 261], [261, 448], [417, 413], [413, 285], [285, 417], [326, 327], [327, 328], [328, 326], [277, 355], [355, 329], [329, 277], [309, 392], [392, 438], [438, 309], [381, 382], [382, 256], [256, 381], [279, 429], [429, 360], [360, 279], [365, 364], [364, 379], [379, 365], [355, 277], [277, 437], [437, 355], [282, 443], [443, 283], [283, 282], [281, 275], [275, 363], [363, 281], [395, 431], [431, 369], [369, 395], [299, 297], [297, 337], [337, 299], [335, 273], [273, 321], [321, 335], [348, 450], [450, 349], [349, 348], [359, 446], [446, 467], [467, 359], [283, 293], [293, 282], [282, 283], [250, 458], [458, 462], [462, 250], [300, 276], [276, 383], [383, 300], [292, 308], [308, 325], [325, 292], [283, 276], [276, 293], [293, 283], [264, 372], [372, 447], [447, 264], [346, 352], [352, 340], [340, 346], [354, 274], [274, 19], [19, 354], [363, 456], [456, 281], [281, 363], [426, 436], [436, 425], [425, 426], [380, 381], [381, 252], [252, 380], [267, 269], [269, 393], [393, 267], [421, 200], [200, 428], [428, 421], [371, 266], [266, 329], [329, 371], [432, 287], [287, 422], [422, 432], [290, 250], [250, 328], [328, 290], [385, 258], [258, 384], [384, 385], [446, 265], [265, 342], [342, 446], [386, 387], [387, 257], [257, 386], [422, 424], [424, 430], [430, 422], [445, 342], [342, 276], [276, 445], [422, 273], [273, 424], [424, 422], [306, 292], [292, 307], [307, 306], [352, 366], [366, 345], [345, 352], [268, 271], [271, 302], [302, 268], [358, 423], [423, 371], [371, 358], [327, 294], [294, 460], [460, 327], [331, 279], [279, 294], [294, 331], [303, 271], [271, 304], [304, 303], [436, 432], [432, 427], [427, 436], [304, 272], [272, 408], [408, 304], [395, 394], [394, 431], [431, 395], [378, 395], [395, 400], [400, 378], [296, 334], [334, 299], [299, 296], [6, 351], [351, 168], [168, 6], [376, 352], [352, 411], [411, 376], [307, 325], [325, 320], [320, 307], [285, 295], [295, 336], [336, 285], [320, 319], [319, 404], [404, 320], [329, 330], [330, 349], [349, 329], [334, 293], [293, 333], [333, 334], [366, 323], [323, 447], [447, 366], [316, 15], [15, 315], [315, 316], [331, 358], [358, 279], [279, 331], [317, 14], [14, 316], [316, 317], [8, 285], [285, 9], [9, 8], [277, 329], [329, 350], [350, 277], [253, 374], [374, 252], [252, 253], [319, 318], [318, 403], [403, 319], [351, 6], [6, 419], [419, 351], [324, 318], [318, 325], [325, 324], [397, 367], [367, 365], [365, 397], [288, 435], [435, 397], [397, 288], [278, 344], [344, 439], [439, 278], [310, 272], [272, 311], [311, 310], [248, 195], [195, 281], [281, 248], [375, 273], [273, 291], [291, 375], [175, 396], [396, 199], [199, 175], [312, 311], [311, 268], [268, 312], [276, 283], [283, 445], [445, 276], [390, 373], [373, 339], [339, 390], [295, 282], [282, 296], [296, 295], [448, 449], [449, 346], [346, 448], [356, 264], [264, 454], [454, 356], [337, 336], [336, 299], [299, 337], [337, 338], [338, 151], [151, 337], [294, 278], [278, 455], [455, 294], [308, 292], [292, 415], [415, 308], [429, 358], [358, 355], [355, 429], [265, 340], [340, 372], [372, 265], [352, 346], [346, 280], [280, 352], [295, 442], [442, 282], [282, 295], [354, 19], [19, 370], [370, 354], [285, 441], [441, 295], [295, 285], [195, 248], [248, 197], [197, 195], [457, 440], [440, 274], [274, 457], [301, 300], [300, 368], [368, 301], [417, 351], [351, 465], [465, 417], [251, 301], [301, 389], [389, 251], [394, 395], [395, 379], [379, 394], [399, 412], [412, 419], [419, 399], [410, 436], [436, 322], [322, 410], [326, 2], [2, 393], [393, 326], [354, 370], [370, 461], [461, 354], [393, 164], [164, 267], [267, 393], [268, 302], [302, 12], [12, 268], [312, 268], [268, 13], [13, 312], [298, 293], [293, 301], [301, 298], [265, 446], [446, 340], [340, 265], [280, 330], [330, 425], [425, 280], [322, 426], [426, 391], [391, 322], [420, 429], [429, 437], [437, 420], [393, 391], [391, 326], [326, 393], [344, 440], [440, 438], [438, 344], [458, 459], [459, 461], [461, 458], [364, 434], [434, 394], [394, 364], [428, 396], [396, 262], [262, 428], [274, 354], [354, 457], [457, 274], [317, 316], [316, 402], [402, 317], [316, 315], [315, 403], [403, 316], [315, 314], [314, 404], [404, 315], [314, 313], [313, 405], [405, 314], [313, 421], [421, 406], [406, 313], [323, 366], [366, 361], [361, 323], [292, 306], [306, 407], [407, 292], [306, 291], [291, 408], [408, 306], [291, 287], [287, 409], [409, 291], [287, 432], [432, 410], [410, 287], [427, 434], [434, 411], [411, 427], [372, 264], [264, 383], [383, 372], [459, 309], [309, 457], [457, 459], [366, 352], [352, 401], [401, 366], [1, 274], [274, 4], [4, 1], [418, 421], [421, 262], [262, 418], [331, 294], [294, 358], [358, 331], [435, 433], [433, 367], [367, 435], [392, 289], [289, 439], [439, 392], [328, 462], [462, 326], [326, 328], [94, 2], [2, 370], [370, 94], [289, 305], [305, 455], [455, 289], [339, 254], [254, 448], [448, 339], [359, 255], [255, 446], [446, 359], [254, 253], [253, 449], [449, 254], [253, 252], [252, 450], [450, 253], [252, 256], [256, 451], [451, 252], [256, 341], [341, 452], [452, 256], [414, 413], [413, 463], [463, 414], [286, 441], [441, 414], [414, 286], [286, 258], [258, 441], [441, 286], [258, 257], [257, 442], [442, 258], [257, 259], [259, 443], [443, 257], [259, 260], [260, 444], [444, 259], [260, 467], [467, 445], [445, 260], [309, 459], [459, 250], [250, 309], [305, 289], [289, 290], [290, 305], [305, 290], [290, 460], [460, 305], [401, 376], [376, 435], [435, 401], [309, 250], [250, 392], [392, 309], [376, 411], [411, 433], [433, 376], [453, 341], [341, 464], [464, 453], [357, 453], [453, 465], [465, 357], [343, 357], [357, 412], [412, 343], [437, 343], [343, 399], [399, 437], [344, 360], [360, 440], [440, 344], [420, 437], [437, 456], [456, 420], [360, 420], [420, 363], [363, 360], [361, 401], [401, 288], [288, 361], [265, 372], [372, 353], [353, 265], [390, 339], [339, 249], [249, 390], [339, 448], [448, 255], [255, 339]);
  function Tc(t2) {
    t2.m = { faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] };
  }
  var kc = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "image_in", "norm_rect", false), this.m = { faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] }, this.outputFacialTransformationMatrixes = this.outputFaceBlendshapes = false, Lr(t2 = this.i = new to(), 0, 1, e2 = new Wa()), this.A = new Qa(), Lr(this.i, 0, 3, this.A), this.u = new Ya(), Lr(this.i, 0, 2, this.u), Nr(this.u, 4, 1), Mr(this.u, 2, 0.5), Mr(this.A, 2, 0.5), Mr(this.i, 4, 0.5);
    }
    D() {
      return "FaceLandmarker";
    }
    get baseOptions() {
      return br(this.i, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.i, 0, 1, t2);
    }
    C(t2) {
      return "numFaces" in t2 && Nr(this.u, 4, t2.numFaces ?? 1), "minFaceDetectionConfidence" in t2 && Mr(this.u, 2, t2.minFaceDetectionConfidence ?? 0.5), "minTrackingConfidence" in t2 && Mr(this.i, 4, t2.minTrackingConfidence ?? 0.5), "minFacePresenceConfidence" in t2 && Mr(this.A, 2, t2.minFacePresenceConfidence ?? 0.5), "outputFaceBlendshapes" in t2 && (this.outputFaceBlendshapes = !!t2.outputFaceBlendshapes), "outputFacialTransformationMatrixes" in t2 && (this.outputFacialTransformationMatrixes = !!t2.outputFacialTransformationMatrixes), this.v(t2);
    }
    G(t2, e2) {
      return Tc(this), uc(this, t2, e2), this.m;
    }
    I(t2, e2, r2) {
      return Tc(this), cc(this, t2, r2, e2), this.m;
    }
    o() {
      var t2 = new fa();
      la(t2, "image_in"), la(t2, "norm_rect"), da(t2, "face_landmarks");
      var e2 = new ea();
      ai(e2, ro, this.i);
      var r2 = new aa();
      $r(r2, 2, "mediapipe.tasks.vision.face_landmarker.FaceLandmarkerGraph"), ia(r2, "IMAGE:image_in"), ia(r2, "NORM_RECT:norm_rect"), sa(r2, "NORM_LANDMARKS:face_landmarks"), r2.C(e2), ca(t2, r2), this.h.attachProtoVectorListener("face_landmarks", (t3, e3) => {
        for (let e4 of t3) t3 = La(e4), this.m.faceLandmarks.push(Ko(t3));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("face_landmarks", (t3) => {
        nu(this, t3);
      }), this.outputFaceBlendshapes && (da(t2, "blendshapes"), sa(r2, "BLENDSHAPES:blendshapes"), this.h.attachProtoVectorListener("blendshapes", (t3, e3) => {
        if (this.outputFaceBlendshapes) for (let e4 of t3) t3 = ya(e4), this.m.faceBlendshapes.push(Ho(t3.h() ?? []));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("blendshapes", (t3) => {
        nu(this, t3);
      })), this.outputFacialTransformationMatrixes && (da(t2, "face_geometry"), sa(r2, "FACE_GEOMETRY:face_geometry"), this.h.attachProtoVectorListener("face_geometry", (t3, e3) => {
        if (this.outputFacialTransformationMatrixes) for (let e4 of t3) (t3 = br(t3 = Za(e4), xa, 2)) && this.m.facialTransformationMatrixes.push({ rows: Cr(t3, 1) ?? 0 ?? 0, columns: Cr(t3, 2) ?? 0 ?? 0, data: ur(t3, 3, Xt).slice() ?? [] });
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("face_geometry", (t3) => {
        nu(this, t3);
      })), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  kc.prototype.detectForVideo = kc.prototype.I, kc.prototype.detect = kc.prototype.G, kc.prototype.setOptions = kc.prototype.C, kc.createFromModelPath = function(t2, e2) {
    return oc(kc, t2, e2);
  }, kc.createFromModelBuffer = function(t2, e2) {
    return ac(kc, t2, e2);
  }, kc.createFromOptions = function(t2, e2) {
    return sc(kc, t2, e2);
  }, kc.FACE_LANDMARKS_LIPS = pc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_LIPS", kc.FACE_LANDMARKS_LIPS), kc.FACE_LANDMARKS_LEFT_EYE = mc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_LEFT_EYE", kc.FACE_LANDMARKS_LEFT_EYE), kc.FACE_LANDMARKS_LEFT_EYEBROW = gc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW", kc.FACE_LANDMARKS_LEFT_EYEBROW), kc.FACE_LANDMARKS_LEFT_IRIS = vc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS", kc.FACE_LANDMARKS_LEFT_IRIS), kc.FACE_LANDMARKS_RIGHT_EYE = _c, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE", kc.FACE_LANDMARKS_RIGHT_EYE), kc.FACE_LANDMARKS_RIGHT_EYEBROW = yc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW", kc.FACE_LANDMARKS_RIGHT_EYEBROW), kc.FACE_LANDMARKS_RIGHT_IRIS = Ec, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS", kc.FACE_LANDMARKS_RIGHT_IRIS), kc.FACE_LANDMARKS_FACE_OVAL = wc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_FACE_OVAL", kc.FACE_LANDMARKS_FACE_OVAL), kc.FACE_LANDMARKS_CONTOURS = Ac, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_CONTOURS", kc.FACE_LANDMARKS_CONTOURS), kc.FACE_LANDMARKS_TESSELATION = bc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$face_landmarker$face_landmarker.FaceLandmarker.FACE_LANDMARKS_TESSELATION", kc.FACE_LANDMARKS_TESSELATION);
  var Sc = tc([0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]);
  function Lc(t2) {
    t2.gestures = [], t2.landmarks = [], t2.worldLandmarks = [], t2.handedness = [];
  }
  function xc(t2) {
    return 0 === t2.gestures.length ? { gestures: [], landmarks: [], worldLandmarks: [], handedness: [], handednesses: [] } : { gestures: t2.gestures, landmarks: t2.landmarks, worldLandmarks: t2.worldLandmarks, handedness: t2.handedness, handednesses: t2.handedness };
  }
  function Fc(t2, e2 = true) {
    var r2 = [];
    for (let i2 of t2) {
      var n2 = ya(i2);
      t2 = [];
      for (let r3 of n2.h()) n2 = e2 && null != Cr(r3, 1) ? Cr(r3, 1) ?? 0 : -1, t2.push({ score: Or(r3, 2) ?? 0, index: n2, categoryName: ge(nr(r3, 3)) ?? "" ?? "", displayName: ge(nr(r3, 4)) ?? "" ?? "" });
      r2.push(t2);
    }
    return r2;
  }
  var Ic = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "image_in", "norm_rect", false), this.gestures = [], this.landmarks = [], this.worldLandmarks = [], this.handedness = [], Lr(t2 = this.m = new uo(), 0, 1, e2 = new Wa()), this.A = new ho(), Lr(this.m, 0, 2, this.A), this.G = new oo(), Lr(this.A, 0, 3, this.G), this.u = new ao(), Lr(this.A, 0, 2, this.u), this.i = new so(), Lr(this.m, 0, 3, this.i), Nr(this.u, 3, 1), Mr(this.u, 2, 0.5), Mr(this.A, 4, 0.5), Mr(this.G, 2, 0.5);
    }
    D() {
      return "GestureRecognizer";
    }
    get baseOptions() {
      return br(this.m, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.m, 0, 1, t2);
    }
    C(t2) {
      if ("numHands" in t2 && Nr(this.u, 3, t2.numHands ?? 1), "minHandDetectionConfidence" in t2 && Mr(this.u, 2, t2.minHandDetectionConfidence ?? 0.5), "minTrackingConfidence" in t2 && Mr(this.A, 4, t2.minTrackingConfidence ?? 0.5), "minHandPresenceConfidence" in t2 && Mr(this.G, 2, t2.minHandPresenceConfidence ?? 0.5), t2.cannedGesturesClassifierOptions) {
        var e2 = new no(), r2 = e2, n2 = jo(t2.cannedGesturesClassifierOptions, br(this.i, no, 3)?.i());
        Lr(r2, 0, 2, n2), Lr(this.i, 0, 3, e2);
      } else "cannedGesturesClassifierOptions" in t2 && br(this.i, no, 3)?.h();
      return t2.customGesturesClassifierOptions ? (Lr(r2 = e2 = new no(), 0, 2, n2 = jo(t2.customGesturesClassifierOptions, br(this.i, no, 4)?.i())), Lr(this.i, 0, 4, e2)) : "customGesturesClassifierOptions" in t2 && br(this.i, no, 4)?.h(), this.v(t2);
    }
    I(t2, e2) {
      return Lc(this), uc(this, t2, e2), xc(this);
    }
    M(t2, e2, r2) {
      return Lc(this), cc(this, t2, r2, e2), xc(this);
    }
    o() {
      var t2 = new fa();
      la(t2, "image_in"), la(t2, "norm_rect"), da(t2, "hand_gestures"), da(t2, "hand_landmarks"), da(t2, "world_hand_landmarks"), da(t2, "handedness");
      var e2 = new ea();
      ai(e2, mo, this.m);
      var r2 = new aa();
      $r(r2, 2, "mediapipe.tasks.vision.gesture_recognizer.GestureRecognizerGraph"), ia(r2, "IMAGE:image_in"), ia(r2, "NORM_RECT:norm_rect"), sa(r2, "HAND_GESTURES:hand_gestures"), sa(r2, "LANDMARKS:hand_landmarks"), sa(r2, "WORLD_LANDMARKS:world_hand_landmarks"), sa(r2, "HANDEDNESS:handedness"), r2.C(e2), ca(t2, r2), this.h.attachProtoVectorListener("hand_landmarks", (t3, e3) => {
        for (let e4 of t3) t3 = La(e4), this.landmarks.push(Ko(t3));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("hand_landmarks", (t3) => {
        nu(this, t3);
      }), this.h.attachProtoVectorListener("world_hand_landmarks", (t3, e3) => {
        for (let e4 of t3) t3 = ka(e4), this.worldLandmarks.push(Xo(t3));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("world_hand_landmarks", (t3) => {
        nu(this, t3);
      }), this.h.attachProtoVectorListener("hand_gestures", (t3, e3) => {
        this.gestures.push(...Fc(t3, false)), nu(this, e3);
      }), this.h.attachEmptyPacketListener("hand_gestures", (t3) => {
        nu(this, t3);
      }), this.h.attachProtoVectorListener("handedness", (t3, e3) => {
        this.handedness.push(...Fc(t3)), nu(this, e3);
      }), this.h.attachEmptyPacketListener("handedness", (t3) => {
        nu(this, t3);
      }), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  function Rc(t2) {
    return { landmarks: t2.landmarks, worldLandmarks: t2.worldLandmarks, handednesses: t2.handedness, handedness: t2.handedness };
  }
  Ic.prototype.recognizeForVideo = Ic.prototype.M, Ic.prototype.recognize = Ic.prototype.I, Ic.prototype.setOptions = Ic.prototype.C, Ic.createFromModelPath = function(t2, e2) {
    return oc(Ic, t2, e2);
  }, Ic.createFromModelBuffer = function(t2, e2) {
    return ac(Ic, t2, e2);
  }, Ic.createFromOptions = function(t2, e2) {
    return sc(Ic, t2, e2);
  }, Ic.HAND_CONNECTIONS = Sc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$gesture_recognizer$gesture_recognizer.GestureRecognizer.HAND_CONNECTIONS", Ic.HAND_CONNECTIONS);
  var Cc = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "image_in", "norm_rect", false), this.landmarks = [], this.worldLandmarks = [], this.handedness = [], Lr(t2 = this.i = new ho(), 0, 1, e2 = new Wa()), this.u = new oo(), Lr(this.i, 0, 3, this.u), this.m = new ao(), Lr(this.i, 0, 2, this.m), Nr(this.m, 3, 1), Mr(this.m, 2, 0.5), Mr(this.u, 2, 0.5), Mr(this.i, 4, 0.5);
    }
    D() {
      return "HandLandmarker";
    }
    get baseOptions() {
      return br(this.i, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.i, 0, 1, t2);
    }
    C(t2) {
      return "numHands" in t2 && Nr(this.m, 3, t2.numHands ?? 1), "minHandDetectionConfidence" in t2 && Mr(this.m, 2, t2.minHandDetectionConfidence ?? 0.5), "minTrackingConfidence" in t2 && Mr(this.i, 4, t2.minTrackingConfidence ?? 0.5), "minHandPresenceConfidence" in t2 && Mr(this.u, 2, t2.minHandPresenceConfidence ?? 0.5), this.v(t2);
    }
    A(t2, e2) {
      return this.landmarks = [], this.worldLandmarks = [], this.handedness = [], uc(this, t2, e2), Rc(this);
    }
    G(t2, e2, r2) {
      return this.landmarks = [], this.worldLandmarks = [], this.handedness = [], cc(this, t2, r2, e2), Rc(this);
    }
    o() {
      var t2 = new fa();
      la(t2, "image_in"), la(t2, "norm_rect"), da(t2, "hand_landmarks"), da(t2, "world_hand_landmarks"), da(t2, "handedness");
      var e2 = new ea();
      ai(e2, go, this.i);
      var r2 = new aa();
      $r(r2, 2, "mediapipe.tasks.vision.hand_landmarker.HandLandmarkerGraph"), ia(r2, "IMAGE:image_in"), ia(r2, "NORM_RECT:norm_rect"), sa(r2, "LANDMARKS:hand_landmarks"), sa(r2, "WORLD_LANDMARKS:world_hand_landmarks"), sa(r2, "HANDEDNESS:handedness"), r2.C(e2), ca(t2, r2), this.h.attachProtoVectorListener("hand_landmarks", (t3, e3) => {
        for (let e4 of t3) t3 = La(e4), this.landmarks.push(Ko(t3));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("hand_landmarks", (t3) => {
        nu(this, t3);
      }), this.h.attachProtoVectorListener("world_hand_landmarks", (t3, e3) => {
        for (let e4 of t3) t3 = ka(e4), this.worldLandmarks.push(Xo(t3));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("world_hand_landmarks", (t3) => {
        nu(this, t3);
      }), this.h.attachProtoVectorListener("handedness", (t3, e3) => {
        var r3 = this.handedness, n2 = r3.push, i2 = [];
        for (let e4 of t3) {
          t3 = ya(e4);
          let r4 = [];
          for (let e5 of t3.h()) r4.push({ score: Or(e5, 2) ?? 0, index: Cr(e5, 1) ?? 0 ?? -1, categoryName: ge(nr(e5, 3)) ?? "" ?? "", displayName: ge(nr(e5, 4)) ?? "" ?? "" });
          i2.push(r4);
        }
        n2.call(r3, ...i2), nu(this, e3);
      }), this.h.attachEmptyPacketListener("handedness", (t3) => {
        nu(this, t3);
      }), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  Cc.prototype.detectForVideo = Cc.prototype.G, Cc.prototype.detect = Cc.prototype.A, Cc.prototype.setOptions = Cc.prototype.C, Cc.createFromModelPath = function(t2, e2) {
    return oc(Cc, t2, e2);
  }, Cc.createFromModelBuffer = function(t2, e2) {
    return ac(Cc, t2, e2);
  }, Cc.createFromOptions = function(t2, e2) {
    return sc(Cc, t2, e2);
  }, Cc.HAND_CONNECTIONS = Sc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$hand_landmarker$hand_landmarker.HandLandmarker.HAND_CONNECTIONS", Cc.HAND_CONNECTIONS);
  var Oc = tc([0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8], [9, 10], [11, 12], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19], [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20], [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28], [27, 29], [28, 30], [29, 31], [30, 32], [27, 31], [28, 32]);
  function Pc(t2) {
    t2.i = { faceLandmarks: [], faceBlendshapes: [], poseLandmarks: [], poseWorldLandmarks: [], poseSegmentationMasks: [], leftHandLandmarks: [], leftHandWorldLandmarks: [], rightHandLandmarks: [], rightHandWorldLandmarks: [] };
  }
  function Nc(t2) {
    try {
      if (!t2.G) return t2.i;
      t2.G(t2.i);
    } finally {
      au(t2);
    }
  }
  function Dc(t2, e2) {
    t2 = La(t2), e2.push(Ko(t2));
  }
  var Mc = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "input_frames_image", null, false), this.i = { faceLandmarks: [], faceBlendshapes: [], poseLandmarks: [], poseWorldLandmarks: [], poseSegmentationMasks: [], leftHandLandmarks: [], leftHandWorldLandmarks: [], rightHandLandmarks: [], rightHandWorldLandmarks: [] }, this.outputPoseSegmentationMasks = this.outputFaceBlendshapes = false, Lr(t2 = this.m = new Eo(), 0, 1, e2 = new Wa()), this.M = new oo(), Lr(this.m, 0, 2, this.M), this.ya = new vo(), Lr(this.m, 0, 3, this.ya), this.u = new Ya(), Lr(this.m, 0, 4, this.u), this.I = new Qa(), Lr(this.m, 0, 5, this.I), this.A = new _o(), Lr(this.m, 0, 6, this.A), this.R = new yo(), Lr(this.m, 0, 7, this.R), Mr(this.u, 2, 0.5), Mr(this.u, 3, 0.3), Mr(this.I, 2, 0.5), Mr(this.A, 2, 0.5), Mr(this.A, 3, 0.3), Mr(this.R, 2, 0.5), Mr(this.M, 2, 0.5);
    }
    D() {
      return "HolisticLandmarker";
    }
    get baseOptions() {
      return br(this.m, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.m, 0, 1, t2);
    }
    C(t2) {
      return "minFaceDetectionConfidence" in t2 && Mr(this.u, 2, t2.minFaceDetectionConfidence ?? 0.5), "minFaceSuppressionThreshold" in t2 && Mr(this.u, 3, t2.minFaceSuppressionThreshold ?? 0.3), "minFacePresenceConfidence" in t2 && Mr(this.I, 2, t2.minFacePresenceConfidence ?? 0.5), "outputFaceBlendshapes" in t2 && (this.outputFaceBlendshapes = !!t2.outputFaceBlendshapes), "minPoseDetectionConfidence" in t2 && Mr(this.A, 2, t2.minPoseDetectionConfidence ?? 0.5), "minPoseSuppressionThreshold" in t2 && Mr(this.A, 3, t2.minPoseSuppressionThreshold ?? 0.3), "minPosePresenceConfidence" in t2 && Mr(this.R, 2, t2.minPosePresenceConfidence ?? 0.5), "outputPoseSegmentationMasks" in t2 && (this.outputPoseSegmentationMasks = !!t2.outputPoseSegmentationMasks), "minHandLandmarksConfidence" in t2 && Mr(this.M, 2, t2.minHandLandmarksConfidence ?? 0.5), this.v(t2);
    }
    ea(t2, e2, r2) {
      var n2 = "function" != typeof e2 ? e2 : {};
      return this.G = "function" == typeof e2 ? e2 : r2, Pc(this), uc(this, t2, n2), Nc(this);
    }
    xa(t2, e2, r2, n2) {
      var i2 = "function" != typeof r2 ? r2 : {};
      return this.G = "function" == typeof r2 ? r2 : n2, Pc(this), cc(this, t2, i2, e2), Nc(this);
    }
    o() {
      var t2 = new fa();
      la(t2, "input_frames_image"), da(t2, "pose_landmarks"), da(t2, "pose_world_landmarks"), da(t2, "face_landmarks"), da(t2, "left_hand_landmarks"), da(t2, "left_hand_world_landmarks"), da(t2, "right_hand_landmarks"), da(t2, "right_hand_world_landmarks");
      var e2 = new ea(), r2 = new Ns();
      $r(r2, 1, "type.googleapis.com/mediapipe.tasks.vision.holistic_landmarker.proto.HolisticLandmarkerGraphOptions"), (function(t3, e3) {
        if (null != e3) if (Array.isArray(e3)) sr(t3, 2, $e(e3, 0, Be));
        else {
          if (!("string" == typeof e3 || e3 instanceof F || k(e3))) throw Error("invalid value in Any.value field: " + e3 + " expected a ByteString, a base64 encoded string, a Uint8Array or a jspb array");
          mr(t3, 2, ht(e3, false), I());
        }
      })(r2, this.m.h());
      var n2 = new aa();
      $r(n2, 2, "mediapipe.tasks.vision.holistic_landmarker.HolisticLandmarkerGraph"), Rr(n2, 8, Ns, r2), ia(n2, "IMAGE:input_frames_image"), sa(n2, "POSE_LANDMARKS:pose_landmarks"), sa(n2, "POSE_WORLD_LANDMARKS:pose_world_landmarks"), sa(n2, "FACE_LANDMARKS:face_landmarks"), sa(n2, "LEFT_HAND_LANDMARKS:left_hand_landmarks"), sa(n2, "LEFT_HAND_WORLD_LANDMARKS:left_hand_world_landmarks"), sa(n2, "RIGHT_HAND_LANDMARKS:right_hand_landmarks"), sa(n2, "RIGHT_HAND_WORLD_LANDMARKS:right_hand_world_landmarks"), n2.C(e2), ca(t2, n2), iu(this, t2), this.h.attachProtoListener("pose_landmarks", (t3, e3) => {
        Dc(t3, this.i.poseLandmarks), nu(this, e3);
      }), this.h.attachEmptyPacketListener("pose_landmarks", (t3) => {
        nu(this, t3);
      }), this.h.attachProtoListener("pose_world_landmarks", (t3, e3) => {
        var r3 = this.i.poseWorldLandmarks;
        t3 = ka(t3), r3.push(Xo(t3)), nu(this, e3);
      }), this.h.attachEmptyPacketListener("pose_world_landmarks", (t3) => {
        nu(this, t3);
      }), this.outputPoseSegmentationMasks && (sa(n2, "POSE_SEGMENTATION_MASK:pose_segmentation_mask"), su(this, "pose_segmentation_mask"), this.h.sa("pose_segmentation_mask", (t3, e3) => {
        this.i.poseSegmentationMasks = [lc(this, t3, true, !this.G)], nu(this, e3);
      }), this.h.attachEmptyPacketListener("pose_segmentation_mask", (t3) => {
        this.i.poseSegmentationMasks = [], nu(this, t3);
      })), this.h.attachProtoListener("face_landmarks", (t3, e3) => {
        Dc(t3, this.i.faceLandmarks), nu(this, e3);
      }), this.h.attachEmptyPacketListener("face_landmarks", (t3) => {
        nu(this, t3);
      }), this.outputFaceBlendshapes && (da(t2, "extra_blendshapes"), sa(n2, "FACE_BLENDSHAPES:extra_blendshapes"), this.h.attachProtoListener("extra_blendshapes", (t3, e3) => {
        var r3 = this.i.faceBlendshapes;
        this.outputFaceBlendshapes && (t3 = ya(t3), r3.push(Ho(t3.h() ?? []))), nu(this, e3);
      }), this.h.attachEmptyPacketListener("extra_blendshapes", (t3) => {
        nu(this, t3);
      })), this.h.attachProtoListener("left_hand_landmarks", (t3, e3) => {
        Dc(t3, this.i.leftHandLandmarks), nu(this, e3);
      }), this.h.attachEmptyPacketListener("left_hand_landmarks", (t3) => {
        nu(this, t3);
      }), this.h.attachProtoListener("left_hand_world_landmarks", (t3, e3) => {
        var r3 = this.i.leftHandWorldLandmarks;
        t3 = ka(t3), r3.push(Xo(t3)), nu(this, e3);
      }), this.h.attachEmptyPacketListener("left_hand_world_landmarks", (t3) => {
        nu(this, t3);
      }), this.h.attachProtoListener("right_hand_landmarks", (t3, e3) => {
        Dc(t3, this.i.rightHandLandmarks), nu(this, e3);
      }), this.h.attachEmptyPacketListener("right_hand_landmarks", (t3) => {
        nu(this, t3);
      }), this.h.attachProtoListener("right_hand_world_landmarks", (t3, e3) => {
        var r3 = this.i.rightHandWorldLandmarks;
        t3 = ka(t3), r3.push(Xo(t3)), nu(this, e3);
      }), this.h.attachEmptyPacketListener("right_hand_world_landmarks", (t3) => {
        nu(this, t3);
      }), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  Mc.prototype.detectForVideo = Mc.prototype.xa, Mc.prototype.detect = Mc.prototype.ea, Mc.prototype.setOptions = Mc.prototype.C, Mc.createFromModelPath = function(t2, e2) {
    return oc(Mc, t2, e2);
  }, Mc.createFromModelBuffer = function(t2, e2) {
    return ac(Mc, t2, e2);
  }, Mc.createFromOptions = function(t2, e2) {
    return sc(Mc, t2, e2);
  }, Mc.HAND_CONNECTIONS = Sc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.HAND_CONNECTIONS", Mc.HAND_CONNECTIONS), Mc.POSE_CONNECTIONS = Oc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.POSE_CONNECTIONS", Mc.POSE_CONNECTIONS), Mc.FACE_LANDMARKS_LIPS = pc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_LIPS", Mc.FACE_LANDMARKS_LIPS), Mc.FACE_LANDMARKS_LEFT_EYE = mc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_LEFT_EYE", Mc.FACE_LANDMARKS_LEFT_EYE), Mc.FACE_LANDMARKS_LEFT_EYEBROW = gc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_LEFT_EYEBROW", Mc.FACE_LANDMARKS_LEFT_EYEBROW), Mc.FACE_LANDMARKS_LEFT_IRIS = vc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_LEFT_IRIS", Mc.FACE_LANDMARKS_LEFT_IRIS), Mc.FACE_LANDMARKS_RIGHT_EYE = _c, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_RIGHT_EYE", Mc.FACE_LANDMARKS_RIGHT_EYE), Mc.FACE_LANDMARKS_RIGHT_EYEBROW = yc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW", Mc.FACE_LANDMARKS_RIGHT_EYEBROW), Mc.FACE_LANDMARKS_RIGHT_IRIS = Ec, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_RIGHT_IRIS", Mc.FACE_LANDMARKS_RIGHT_IRIS), Mc.FACE_LANDMARKS_FACE_OVAL = wc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_FACE_OVAL", Mc.FACE_LANDMARKS_FACE_OVAL), Mc.FACE_LANDMARKS_CONTOURS = Ac, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_CONTOURS", Mc.FACE_LANDMARKS_CONTOURS), Mc.FACE_LANDMARKS_TESSELATION = bc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$holistic_landmarker$holistic_landmarker.HolisticLandmarker.FACE_LANDMARKS_TESSELATION", Mc.FACE_LANDMARKS_TESSELATION);
  var $c = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "input_image", "norm_rect", true), this.m = { classifications: [] }, Lr(t2 = this.i = new bo(), 0, 1, e2 = new Wa());
    }
    D() {
      return "ImageClassifier";
    }
    get baseOptions() {
      return br(this.i, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.i, 0, 1, t2);
    }
    C(t2) {
      return Lr(this.i, 0, 2, jo(t2, br(this.i, $a, 2))), this.v(t2);
    }
    u(t2, e2) {
      return this.m = { classifications: [] }, uc(this, t2, e2), this.m;
    }
    A(t2, e2, r2) {
      return this.m = { classifications: [] }, cc(this, t2, r2, e2), this.m;
    }
    o() {
      var t2 = new fa();
      la(t2, "input_image"), la(t2, "norm_rect"), da(t2, "classifications");
      var e2 = new ea();
      ai(e2, To, this.i);
      var r2 = new aa();
      $r(r2, 2, "mediapipe.tasks.vision.image_classifier.ImageClassifierGraph"), ia(r2, "IMAGE:input_image"), ia(r2, "NORM_RECT:norm_rect"), sa(r2, "CLASSIFICATIONS:classifications"), r2.C(e2), ca(t2, r2), this.h.attachProtoListener("classifications", (t3, e3) => {
        this.m = Vo(Ca(t3)), nu(this, e3);
      }), this.h.attachEmptyPacketListener("classifications", (t3) => {
        nu(this, t3);
      }), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  $c.prototype.classifyForVideo = $c.prototype.A, $c.prototype.classify = $c.prototype.u, $c.prototype.setOptions = $c.prototype.C, $c.createFromModelPath = function(t2, e2) {
    return oc($c, t2, e2);
  }, $c.createFromModelBuffer = function(t2, e2) {
    return ac($c, t2, e2);
  }, $c.createFromOptions = function(t2, e2) {
    return sc($c, t2, e2);
  };
  var Uc = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "image_in", "norm_rect", true), this.i = new ko(), this.embeddings = { embeddings: [] }, Lr(t2 = this.i, 0, 1, e2 = new Wa());
    }
    D() {
      return "ImageEmbedder";
    }
    get baseOptions() {
      return br(this.i, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.i, 0, 1, t2);
    }
    C(t2) {
      var e2 = this.i, r2 = br(this.i, Ba, 2);
      return r2 = r2 ? ze(r2) : new Ba(), void 0 !== t2.l2Normalize ? sr(r2, 1, zt(t2.l2Normalize)) : "l2Normalize" in t2 && sr(r2, 1), void 0 !== t2.quantize ? sr(r2, 2, zt(t2.quantize)) : "quantize" in t2 && sr(r2, 2), Lr(e2, 0, 2, r2), this.v(t2);
    }
    m(t2, e2) {
      return uc(this, t2, e2), this.embeddings;
    }
    u(t2, e2, r2) {
      return cc(this, t2, r2, e2), this.embeddings;
    }
    o() {
      var t2 = new fa();
      la(t2, "image_in"), la(t2, "norm_rect"), da(t2, "embeddings_out");
      var e2 = new ea();
      ai(e2, So, this.i);
      var r2 = new aa();
      $r(r2, 2, "mediapipe.tasks.vision.image_embedder.ImageEmbedderGraph"), ia(r2, "IMAGE:image_in"), ia(r2, "NORM_RECT:norm_rect"), sa(r2, "EMBEDDINGS:embeddings_out"), r2.C(e2), ca(t2, r2), this.h.attachProtoListener("embeddings_out", (t3, e3) => {
        t3 = Ma(t3), this.embeddings = (function(t4) {
          return { embeddings: kr(t4, Na, 1).map((t5) => {
            var e4 = { headIndex: Cr(t5, 3) ?? 0 ?? -1, headName: ge(nr(t5, 4)) ?? "" ?? "" };
            if (hr(t5, 1, Da)) t5 = ur(t5 = Pr(t5, Oa, 1, Da), 1, Xt), e4.floatEmbedding = t5.slice();
            else {
              let r3 = new Uint8Array(0);
              e4.quantizedEmbedding = Pr(t5, Pa, 2, Da)?.h()?.j() ?? r3;
            }
            return e4;
          }), timestampMs: Go(nr(t4, 2, void 0, le) ?? er) };
        })(t3), nu(this, e3);
      }), this.h.attachEmptyPacketListener("embeddings_out", (t3) => {
        nu(this, t3);
      }), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  Uc.cosineSimilarity = function(t2, e2) {
    if (t2.floatEmbedding && e2.floatEmbedding) t2 = Yo(t2.floatEmbedding, e2.floatEmbedding);
    else {
      if (!t2.quantizedEmbedding || !e2.quantizedEmbedding) throw Error("Cannot compute cosine similarity between quantized and float embeddings.");
      t2 = Yo(zo(t2.quantizedEmbedding), zo(e2.quantizedEmbedding));
    }
    return t2;
  }, Uc.prototype.embedForVideo = Uc.prototype.u, Uc.prototype.embed = Uc.prototype.m, Uc.prototype.setOptions = Uc.prototype.C, Uc.createFromModelPath = function(t2, e2) {
    return oc(Uc, t2, e2);
  }, Uc.createFromModelBuffer = function(t2, e2) {
    return ac(Uc, t2, e2);
  }, Uc.createFromOptions = function(t2, e2) {
    return sc(Uc, t2, e2);
  };
  var Bc = class {
    constructor(t2, e2, r2) {
      this.confidenceMasks = t2, this.categoryMask = e2, this.qualityScores = r2;
    }
    close() {
      this.confidenceMasks?.forEach((t2) => {
        t2.close();
      }), this.categoryMask?.close();
    }
  };
  function jc(t2) {
    var e2 = (function(t3) {
      return kr(t3, aa, 1);
    })(t2.ga()).filter((t3) => (ge(nr(t3, 1)) ?? "").includes("mediapipe.tasks.TensorsToSegmentationCalculator"));
    if (t2.u = [], e2.length > 1) throw Error("The graph has more than one mediapipe.tasks.TensorsToSegmentationCalculator.");
    1 === e2.length && (br(e2[0], ea, 7)?.v()?.h() ?? /* @__PURE__ */ new Map()).forEach((e3, r2) => {
      t2.u[Number(r2)] = ge(nr(e3, 1)) ?? "";
    });
  }
  function Gc(t2) {
    t2.categoryMask = void 0, t2.confidenceMasks = void 0, t2.qualityScores = void 0;
  }
  function Hc(t2) {
    try {
      let e2 = new Bc(t2.confidenceMasks, t2.categoryMask, t2.qualityScores);
      if (!t2.m) return e2;
      t2.m(e2);
    } finally {
      au(t2);
    }
  }
  Bc.prototype.close = Bc.prototype.close;
  var Vc = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "image_in", "norm_rect", false), this.u = [], this.outputCategoryMask = false, this.outputConfidenceMasks = true, this.i = new Ro(), this.I = new Lo(), Lr(this.i, 0, 3, this.I), Lr(t2 = this.i, 0, 1, e2 = new Wa());
    }
    D() {
      return "ImageSegmenter";
    }
    get baseOptions() {
      return br(this.i, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.i, 0, 1, t2);
    }
    C(t2) {
      return void 0 !== t2.displayNamesLocale ? sr(this.i, 2, me(t2.displayNamesLocale)) : "displayNamesLocale" in t2 && sr(this.i, 2), "outputCategoryMask" in t2 && (this.outputCategoryMask = t2.outputCategoryMask ?? false), "outputConfidenceMasks" in t2 && (this.outputConfidenceMasks = t2.outputConfidenceMasks ?? true), super.v(t2);
    }
    J() {
      jc(this);
    }
    segment(t2, e2, r2) {
      var n2 = "function" != typeof e2 ? e2 : {};
      return this.m = "function" == typeof e2 ? e2 : r2, Gc(this), uc(this, t2, n2), Hc(this);
    }
    G(t2, e2, r2, n2) {
      var i2 = "function" != typeof r2 ? r2 : {};
      return this.m = "function" == typeof r2 ? r2 : n2, Gc(this), cc(this, t2, i2, e2), Hc(this);
    }
    A() {
      return this.u;
    }
    o() {
      var t2 = new fa();
      la(t2, "image_in"), la(t2, "norm_rect");
      var e2 = new ea();
      ai(e2, Co, this.i);
      var r2 = new aa();
      $r(r2, 2, "mediapipe.tasks.vision.image_segmenter.ImageSegmenterGraph"), ia(r2, "IMAGE:image_in"), ia(r2, "NORM_RECT:norm_rect"), r2.C(e2), ca(t2, r2), iu(this, t2), this.outputConfidenceMasks && (da(t2, "confidence_masks"), sa(r2, "CONFIDENCE_MASKS:confidence_masks"), su(this, "confidence_masks"), this.h.ta("confidence_masks", (t3, e3) => {
        this.confidenceMasks = t3.map((t4) => lc(this, t4, true, !this.m)), nu(this, e3);
      }), this.h.attachEmptyPacketListener("confidence_masks", (t3) => {
        this.confidenceMasks = [], nu(this, t3);
      })), this.outputCategoryMask && (da(t2, "category_mask"), sa(r2, "CATEGORY_MASK:category_mask"), su(this, "category_mask"), this.h.sa("category_mask", (t3, e3) => {
        this.categoryMask = lc(this, t3, false, !this.m), nu(this, e3);
      }), this.h.attachEmptyPacketListener("category_mask", (t3) => {
        this.categoryMask = void 0, nu(this, t3);
      })), da(t2, "quality_scores"), sa(r2, "QUALITY_SCORES:quality_scores"), this.h.attachFloatVectorListener("quality_scores", (t3, e3) => {
        this.qualityScores = t3, nu(this, e3);
      }), this.h.attachEmptyPacketListener("quality_scores", (t3) => {
        this.categoryMask = void 0, nu(this, t3);
      }), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  Vc.prototype.getLabels = Vc.prototype.A, Vc.prototype.segmentForVideo = Vc.prototype.G, Vc.prototype.segment = Vc.prototype.segment, Vc.prototype.setOptions = Vc.prototype.C, Vc.createFromModelPath = function(t2, e2) {
    return oc(Vc, t2, e2);
  }, Vc.createFromModelBuffer = function(t2, e2) {
    return ac(Vc, t2, e2);
  }, Vc.createFromOptions = function(t2, e2) {
    return sc(Vc, t2, e2);
  };
  var Wc = { 0: 0, 1: 1, 2: 2, 3: 3 };
  function Kc() {
    return $h() ? void 0 : document.createElement("canvas");
  }
  var Xc = class extends ou {
    constructor(t2, e2) {
      super(new Jh(t2, e2)), this.u = new Eu(), this.delegate = "CPU", this.i = 0, this.baseOptions = new Wa(), this.A = this.m = 0;
    }
    D() {
      return "InteractiveSegmenter";
    }
    get l() {
      return this.h.l;
    }
    C(t2) {
      return this.delegate = t2.baseOptions?.delegate ?? "CPU", super.v(t2);
    }
    G(t2) {
      if (0 === this.i) throw Error("Segmenter is not initialized.");
      var e2;
      if (0 !== this.m && (this.l._free(this.m), this.m = 0), !(e2 = "undefined" != typeof ImageData && t2 instanceof ImageData)) if ("object" != typeof t2 || null === t2) e2 = false;
      else {
        e2 = t2.data;
        var r2 = t2.width, n2 = t2.height;
        e2 = Number.isInteger(r2) && r2 > 0 && Number.isInteger(n2) && n2 > 0 && (e2 instanceof Uint8ClampedArray || e2 instanceof Uint8Array);
      }
      if (e2) e2 = t2.width, r2 = t2.height, t2 = t2.data;
      else {
        if ([e2, r2] = Bh(t2), "undefined" != typeof OffscreenCanvas) n2 = new OffscreenCanvas(e2, r2);
        else {
          if ("undefined" == typeof document) throw Error("Canvas is not supported in this environment.");
          n2 = document.createElement("canvas");
        }
        if (n2.width = e2, n2.height = r2, !(n2 = n2.getContext("2d"))) throw Error("Canvas 2D context is not supported in this environment.");
        n2.drawImage(t2, 0, 0), t2 = n2.getImageData(0, 0, e2, r2).data;
      }
      if (!t2) throw Error("Unsupported image source or failed to extract image pixels.");
      n2 = (function({ Ga: t3, width: e3, height: r3 }) {
        if (e3 <= 0 || r3 <= 0) throw Error(`Invalid image dimensions: ${e3}x${r3}. Dimensions must be positive.`);
        if (t3 % (e3 * r3) !== 0) throw Error(`Invalid image dimensions or pixel data length. Pixel data length ${t3} is not a multiple of the number of pixels (${e3 * r3}).`);
        if (4 !== (t3 /= e3 * r3) && 3 !== t3 && 1 !== t3) throw Error(`Invalid image dimensions or pixel data length. Calculated channels: ${t3}. Expected 1, 3, or 4.`);
        return t3;
      })({ Ga: t2.length, width: e2, height: r2 });
      var i2 = this.l._malloc(t2.length);
      if (this.l.HEAPU8.set(t2, i2), this.m = i2, !this.l._interactive_segmenter_set_image(this.i, i2, e2, r2, n2)) throw Error("Failed to set image on native engine.");
    }
    segment(t2) {
      if (0 === this.i) throw Error("Segmenter is not initialized.");
      var e2 = (function(t3) {
        t3 = t3.map(({ isCompleted: t4, brushMode: e4, point: r3 }) => {
          e4 = Wc[e4] ?? 0, r3 = r3.map(({ x: t5, y: e5 }) => {
            var r4 = new Oo();
            return mr(r4, 1, null == t5 ? t5 : Kt(t5), 0), mr(r4, 2, null == e5 ? e5 : Kt(e5), 0), r4;
          });
          var n3 = new Po();
          return mr(n3, 3, zt(t4), false), mr(n3, 1, Jt(e4), 0), Fr(n3, 2, r3), n3;
        });
        var e3 = new No();
        return Fr(e3, 1, t3), Do(e3);
      })(t2);
      t2 = this.l._malloc(e2.length), this.l.HEAPU8.set(e2, t2);
      var r2 = this.l._malloc(12), n2 = r2 + 4, i2 = r2 + 8, s2 = 0, a2 = this.A++;
      try {
        if (this.j && ("GPU" === this.delegate ? this.j.la(a2) : this.j.ka(a2)), 0 === (s2 = this.l._interactive_segmenter_segment(this.i, t2, e2.length, r2, n2, i2))) throw Error("Segmentation failed.");
        this.j?.ma(a2);
        let h2 = this.l.HEAPU32[r2 / 4], u2 = this.l.HEAPU32[n2 / 4];
        var o2 = new Float32Array(this.l.HEAPU8.buffer, s2, this.l.HEAPU32[i2 / 4] / 4);
        let c2 = new Float32Array(o2);
        if (o2 = h2 * u2, (c2 instanceof Uint8Array || c2 instanceof Float32Array) && c2.length !== o2) throw Error("Unsupported channel count: " + c2.length / o2);
        return new Cu([c2], true, false, this.h.l.canvas ?? void 0, this.u, h2, u2);
      } finally {
        0 !== t2 && this.l._free(t2), 0 !== r2 && this.l._free(r2), 0 !== s2 && this.l._free(s2);
      }
    }
    o() {
      0 !== this.i && (this.j?.ia(), this.l._interactive_segmenter_close(this.i), this.i = 0), 0 !== this.m && (this.l._free(this.m), this.m = 0);
      var t2 = new Ga();
      if ("GPU" === this.delegate) {
        var e2 = new Vs();
        xr(t2, 2, Ha, e2);
      } else Nr(e2 = new Qs(), 1, 4), xr(t2, 1, Ha, e2);
      if (Lr(this.baseOptions, 0, 3, t2), t2 = za(this.baseOptions), e2 = this.l._malloc(t2.length), this.l.HEAPU8.set(t2, e2), this.i = this.l._interactive_segmenter_create(e2, t2.length), this.l._free(e2), 0 === this.i) throw Error("Failed to create native InteractiveSegmenter engine.");
      this.j?.ja();
    }
    close() {
      0 !== this.i && (this.l._interactive_segmenter_close(this.i), this.i = 0), 0 !== this.m && (this.l._free(this.m), this.m = 0), this.u.close(), super.close();
    }
  };
  async function zc(t2) {
    var e2 = t2.modelAssetBuffer;
    if (t2 = t2.modelAssetPath, e2 && t2) throw Error("Cannot set both baseOptions.modelAssetPath and baseOptions.modelAssetBuffer.");
    if (e2 instanceof Uint8Array) return e2;
    if (e2) return (async function(t3) {
      for (var e3 = [], r2 = 0; ; ) {
        let { done: n2, value: i2 } = await t3.read();
        if (n2) break;
        e3.push(i2), r2 += i2.byteLength;
      }
      t3 = new Uint8Array(r2), r2 = 0;
      for (let n2 of e3) t3.set(n2, r2), r2 += n2.byteLength;
      return t3;
    })(e2);
    if (!t2) throw Error("Specify either baseOptions.modelAssetPath or modelAssetBuffer.");
    if (!(e2 = await fetch(t2.toString())).ok) throw Error(`Failed to fetch model (${e2.status}): ${t2}`);
    return new Uint8Array(await e2.arrayBuffer());
  }
  function Yc(t2, e2) {
    if (!Number.isInteger(e2) || e2 <= 0 || e2 > 2 ** 31 - 1) throw Error(`Cannot allocate ${e2} bytes of Wasm memory.`);
    if (!(t2 = t2._malloc(e2))) throw Error(`Failed to allocate ${e2} bytes of Wasm memory.`);
    return t2;
  }
  function qc(t2) {
    if (!Number.isInteger(t2) || t2 < -(2 ** 31) || t2 > 2 ** 31 - 1) throw Error(`The object id must be a 32-bit integer, got ${t2}.`);
  }
  async function Jc(t2, e2) {
    var r2 = e2.baseOptions ?? {}, n2 = (function(t3) {
      if ("CPU" !== (t3 = t3 ?? "GPU") && "GPU" !== t3) throw Error(`Unsupported delegate: ${String(t3)}`);
      return t3;
    })(r2.delegate), i2 = e2.gpuOptions?.device, s2 = (function(t3) {
      switch (t3) {
        case "NONE":
          return 0;
        case "OBJECT_MASKS":
          return 1;
        case "CATEGORY_MASK":
          return 2;
        default:
          throw Error(`Unsupported maskType: ${t3}`);
      }
    })(e2.maskType ?? "OBJECT_MASKS"), a2 = e2.maskColors ?? [];
    for (var o2 of a2) if (4 !== o2.length) throw Error("Each maskColors entry must be [r, g, b, a].");
    if (0 === (r2 = await zc(r2)).byteLength) throw Error("The model asset is empty.");
    (o2 = await Xh(sl, t2.wasmLoaderPath, null, null, { locateFile: (e3) => e3.endsWith(".wasm") ? t2.wasmBinaryPath.toString() : e3 })).delegate = n2, o2.i = Rh("MaskTracker", "VIDEO", o2.ha());
    var h2 = o2.h, u2 = 0, c2 = 0;
    try {
      if ("GPU" === n2 && i2) h2.preinitializedWebGPUDevice = i2;
      else if ("GPU" === n2) {
        let t4 = void 0 !== h2.preinitializedWebGPUDevice;
        if (!await cu(h2)) throw Error("The GPU delegate needs WebGPU on a hardware GPU, which is not available.");
        t4 || (o2.u = h2.preinitializedWebGPUDevice ?? null);
      }
      if (u2 = Yc(h2, r2.byteLength), h2.HEAPU8.set(r2, u2), a2.length > 0) for (c2 = Yc(h2, 4 * a2.length * 4), i2 = 0; i2 < a2.length; ++i2) h2.HEAPF32.set(a2[i2], (c2 >> 2) + 4 * i2);
      let t3 = await h2.ccall("mask_tracker_create", "number", "number number number number number number number".split(" "), [u2, r2.byteLength, "GPU" === n2 ? 1 : 0, s2, false === e2.enableRoiTracking ? 0 : 1, c2, a2.length], { async: true });
      if (!t3) throw Error(`MaskTracker.create failed: ${Zc(o2)}`);
      return o2.handle = t3, o2.i.ja(), o2;
    } catch (t3) {
      try {
        o2.i.close();
      } finally {
        Qc(o2);
      }
      throw t3;
    } finally {
      u2 && h2._free(u2), c2 && h2._free(c2);
    }
  }
  function Zc(t2, e2 = 0) {
    return t2.D.splice(e2).join(" ") || "Unknown error";
  }
  function Qc(t2) {
    var e2 = t2.u;
    e2 && (t2.u = null, (t2 = t2.h).preinitializedWebGPUDevice === e2 && (t2.preinitializedWebGPUDevice = void 0), t2 = "object" == typeof (t2 = globalThis.Module) && null !== t2 ? t2 : null, t2?.preinitializedWebGPUDevice === e2 && (t2.preinitializedWebGPUDevice = void 0), e2.destroy());
  }
  function tl(t2, e2, r2, n2, i2) {
    var s2 = t2.D.length;
    if (r2 = t2.h.ccall(r2, "number", n2, i2), t2 = Zc(t2, s2), !r2) throw Error(`${e2} failed: ${t2}`);
  }
  function el(t2) {
    if (!t2.handle || t2.m) throw Error("MaskTracker is closed.");
  }
  function rl(t2, e2, r2, n2, i2) {
    var s2 = i2.positivePoints ?? [], a2 = i2.negativePoints ?? [], o2 = s2.length + a2.length, h2 = 0;
    try {
      if (o2 > 0) {
        let e3 = (h2 = Yc(t2.h, 3 * o2 * 4)) >> 2;
        for (let r3 = 0; r3 < s2.length; ++r3) t2.h.HEAPF32[e3] = s2[r3].x, t2.h.HEAPF32[e3 + 1] = s2[r3].y, t2.h.HEAPF32[e3 + 2] = 1, e3 += 3;
        for (s2 = 0; s2 < a2.length; ++s2) t2.h.HEAPF32[e3] = a2[s2].x, t2.h.HEAPF32[e3 + 1] = a2[s2].y, t2.h.HEAPF32[e3 + 2] = 0, e3 += 3;
      }
      let u2 = i2.box;
      tl(t2, e2, r2, "number number number number number number number number number".split(" "), [t2.handle, n2, h2, o2, u2 ? 1 : 0, u2 ? u2.left : 0, u2 ? u2.top : 0, u2 ? u2.right : 0, u2 ? u2.bottom : 0]);
    } finally {
      h2 && t2.h._free(h2);
    }
  }
  function nl(t2, e2, r2, n2, i2) {
    var s2 = i2.positiveStrokes ?? [];
    i2 = i2.negativeStrokes ?? [];
    var a2 = [...s2, ...i2], o2 = 0;
    for (var h2 of a2) o2 += h2.points.length;
    var u2 = h2 = 0;
    try {
      a2.length > 0 && (h2 = Yc(t2.h, 4 * a2.length)), o2 > 0 && (u2 = Yc(t2.h, 2 * o2 * 4)), o2 = u2 >> 2;
      for (let e3 = 0; e3 < a2.length; ++e3) {
        let r3 = a2[e3].points;
        t2.h.HEAP32[(h2 >> 2) + e3] = r3.length;
        for (let e4 of r3) t2.h.HEAPF32[o2] = e4.x, t2.h.HEAPF32[o2 + 1] = e4.y, o2 += 2;
      }
      tl(t2, e2, r2, "number number number number number number".split(" "), [t2.handle, n2, u2, h2, s2.length, i2.length]);
    } finally {
      h2 && t2.h._free(h2), u2 && t2.h._free(u2);
    }
  }
  function il(t2) {
    if (!t2.H) {
      t2.H = true;
      try {
        if (t2.j && (t2.h._free(t2.j), t2.j = 0, t2.F = 0), t2.handle) {
          let e2 = t2.handle;
          t2.handle = 0, t2.h.ccall("mask_tracker_close", null, ["number"], [e2]);
        }
      } finally {
        try {
          t2.i?.ia(), t2.i?.close();
        } finally {
          Qc(t2);
        }
      }
    }
  }
  Xc.prototype.close = Xc.prototype.close, Xc.prototype.segment = Xc.prototype.segment, Xc.prototype.setImage = Xc.prototype.G, Xc.prototype.setOptions = Xc.prototype.C, Xc.createFromModelPath = async function(t2, e2) {
    var { O: r2, value: n2 } = await eh(t2, e2, () => Qo());
    return Qh(Xc, Kc(), r2, { baseOptions: { modelAssetPath: n2 } });
  }, Xc.createFromModelBuffer = async function(t2, e2) {
    var { O: r2, value: n2 } = await eh(t2, e2, () => Qo());
    return Qh(Xc, Kc(), r2, { baseOptions: { modelAssetBuffer: n2 } });
  }, Xc.createFromOptions = async function(t2, e2) {
    var { O: r2, value: n2 } = await eh(t2, e2, () => Qo());
    return t2 = n2.canvas ?? Kc(), Qh(Xc, t2, r2, n2);
  };
  var sl = class {
    constructor(t2) {
      this.handle = 0, this.delegate = "GPU", this.J = 0, this.u = null, this.U = new Jo(), this.H = this.m = this.A = false, this.F = this.j = 0, this.v = this.o = null, this.D = [], this.h = t2, this.h.errorListener = (t3, e2) => {
        this.D.push(e2);
      };
    }
    G(t2, e2) {
      el(this), qc(t2), rl(this, `addObject(${t2})`, "mask_tracker_add_object", t2, e2);
    }
    L(t2, e2) {
      el(this), qc(t2), nl(this, `addObjectFromStrokes(${t2})`, "mask_tracker_add_object_from_strokes", t2, e2);
    }
    ca(t2, e2) {
      el(this), qc(t2), rl(this, `updateObject(${t2})`, "mask_tracker_update_object", t2, e2);
    }
    ea(t2, e2) {
      el(this), qc(t2), nl(this, `updateObjectFromStrokes(${t2})`, "mask_tracker_update_object_from_strokes", t2, e2);
    }
    M() {
      return el(this), 0 !== this.h.ccall("mask_tracker_supports_strokes", "number", ["number"], [this.handle]);
    }
    I(t2) {
      el(this), qc(t2), tl(this, `removeObject(${t2})`, "mask_tracker_remove_object", ["number", "number"], [this.handle, t2]);
    }
    K() {
      el(this), tl(this, "reset()", "mask_tracker_reset", ["number"], [this.handle]);
    }
    async R(t2, e2) {
      if (el(this), !Number.isFinite(e2) || Math.abs(e2) > Number.MAX_SAFE_INTEGER) throw Error(`timestampMs must be a finite number, got ${e2}.`);
      var r2 = (function(t3, e3) {
        if ("undefined" != typeof ImageData ? e3 instanceof ImageData : "data" in e3) return e3;
        var r3 = "undefined" != typeof HTMLVideoElement && e3 instanceof HTMLVideoElement ? e3.videoWidth : e3.width, n3 = "undefined" != typeof HTMLVideoElement && e3 instanceof HTMLVideoElement ? e3.videoHeight : e3.height;
        if (r3 <= 0 || n3 <= 0) throw Error("Input video/canvas has zero dimensions.");
        if (!t3.o) if ("undefined" != typeof document) {
          var i3 = document.createElement("canvas");
          t3.o = i3, t3.v = i3.getContext("2d", { willReadFrequently: true });
        } else {
          if ("undefined" == typeof OffscreenCanvas) throw Error("Canvas is not supported in this environment.");
          i3 = new OffscreenCanvas(r3, n3), t3.o = i3, t3.v = i3.getContext("2d", { willReadFrequently: true });
        }
        if (t3.o.width === r3 && t3.o.height === n3 || (t3.o.width = r3, t3.o.height = n3), !t3.v) throw Error("Failed to obtain 2D canvas context.");
        return t3.v.clearRect(0, 0, r3, n3), t3.v.drawImage(e3, 0, 0, r3, n3), t3.v.getImageData(0, 0, r3, n3);
      })(this, t2);
      t2 = r2.width;
      var n2 = r2.height, i2 = r2.data, s2 = i2.byteLength;
      if (!(i2 instanceof Uint8ClampedArray) || t2 <= 0 || n2 <= 0 || s2 !== t2 * n2 * 4) throw Error("The input image must hold 8-bit RGBA pixels.");
      return await (async function(t3, e3) {
        return new Promise((r3, n3) => {
          t3.j.push(() => {
            e3().then(r3, n3).finally(() => {
              t3.h = false, qo(t3);
            });
          }), qo(t3);
        });
      })(this.U, () => (async function(t3, e3, r3) {
        el(t3);
        var n3 = e3.width, i3 = e3.height, s3 = (e3 = e3.data).byteLength;
        s3 > t3.F && (t3.j && (t3.h._free(t3.j), t3.j = 0, t3.F = 0), t3.j = Yc(t3.h, s3), t3.F = s3), t3.h.HEAPU8.set(e3, t3.j), t3.A = true;
        try {
          var a2 = t3.J++;
          "GPU" === t3.delegate ? t3.i?.la(a2) : t3.i?.ka(a2);
          try {
            var o2 = await t3.h.ccall("mask_tracker_track_for_video", "number", "number number number number number number".split(" "), [t3.handle, t3.j, s3, n3, i3, r3], { async: true });
          } catch (e5) {
            throw t3.D.length = 0, e5;
          }
          if (!o2) throw Error(`trackForVideo() failed: ${Zc(t3)}`);
          t3.D.length = 0, t3.i?.ma(a2);
          let e4 = t3.h.ccall("mask_tracker_result_object_count", "number", ["number"], [t3.handle]), h2 = t3.h.ccall("mask_tracker_result_mask_width", "number", ["number"], [t3.handle]), u2 = t3.h.ccall("mask_tracker_result_mask_height", "number", ["number"], [t3.handle]), c2 = Yc(t3.h, 28);
          n3 = c2 + 4, i3 = [];
          try {
            for (a2 = 0; a2 < e4; ++a2) {
              if (!t3.h.ccall("mask_tracker_result_object_meta", "number", ["number", "number", "number", "number"], [t3.handle, a2, c2, n3])) throw Error(`trackForVideo() failed to read object ${a2}.`);
              o2 = n3 >> 2;
              let e5, r4 = t3.h.ccall("mask_tracker_result_object_mask_ptr", "number", ["number", "number"], [t3.handle, a2]);
              if (r4 && h2 > 0 && u2 > 0) {
                let n4 = new Uint8ClampedArray(h2 * u2 * 4);
                n4.set(t3.h.HEAPU8.subarray(r4, r4 + n4.length)), e5 = new ImageData(n4, h2, u2);
              }
              i3.push({ id: t3.h.HEAP32[c2 >> 2], score: t3.h.HEAPF32[o2], iouPrediction: t3.h.HEAPF32[o2 + 1], boundingBox: { left: t3.h.HEAPF32[o2 + 2], top: t3.h.HEAPF32[o2 + 3], right: t3.h.HEAPF32[o2 + 4], bottom: t3.h.HEAPF32[o2 + 5] }, mask: e5 });
            }
          } finally {
            t3.h._free(c2);
          }
          let l2, d2 = t3.h.ccall("mask_tracker_result_category_mask_ptr", "number", ["number"], [t3.handle]);
          if (d2 && h2 > 0 && u2 > 0) {
            let e5 = new Uint8ClampedArray(h2 * u2 * 4);
            e5.set(t3.h.HEAPU8.subarray(d2, d2 + e5.length)), l2 = new ImageData(e5, h2, u2);
          }
          return { objects: i3, categoryMask: l2, timestampMs: r3 };
        } finally {
          if (t3.A = false, t3.m) try {
            il(t3);
          } catch (t4) {
            console.error("MaskTracker.close() failed:", t4);
          }
        }
      })(this, r2, e2));
    }
    close() {
      this.m || (this.m = true, this.A || il(this));
    }
    ha() {
      if ("function" == typeof this.h._mediapipeLoggerGetEncodedApiKey) try {
        let t2 = this.h._mediapipeLoggerGetEncodedApiKey();
        return t2 ? atob(this.h.UTF8ToString(t2)) : void 0;
      } catch {
      }
    }
  };
  sl.prototype.close = sl.prototype.close, sl.prototype.trackForVideo = sl.prototype.R, sl.prototype.reset = sl.prototype.K, sl.prototype.removeObject = sl.prototype.I, sl.prototype.supportsStrokes = sl.prototype.M, sl.prototype.updateObjectFromStrokes = sl.prototype.ea, sl.prototype.updateObject = sl.prototype.ca, sl.prototype.addObjectFromStrokes = sl.prototype.L, sl.prototype.addObject = sl.prototype.G, sl.createFromModelBuffer = function(t2, e2, r2 = "GPU") {
    return Jc(t2, { baseOptions: { modelAssetBuffer: e2, delegate: r2 } });
  }, sl.createFromModelPath = function(t2, e2, r2 = "GPU") {
    return Jc(t2, { baseOptions: { modelAssetPath: e2, delegate: r2 } });
  }, sl.createFromOptions = Jc;
  var al = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "input_frame_gpu", "norm_rect", false), this.m = { detections: [] }, Lr(t2 = this.i = new Mo(), 0, 1, e2 = new Wa());
    }
    D() {
      return "ObjectDetector";
    }
    get baseOptions() {
      return br(this.i, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.i, 0, 1, t2);
    }
    C(t2) {
      return void 0 !== t2.displayNamesLocale ? sr(this.i, 2, me(t2.displayNamesLocale)) : "displayNamesLocale" in t2 && sr(this.i, 2), void 0 !== t2.maxResults ? Nr(this.i, 3, t2.maxResults) : "maxResults" in t2 && sr(this.i, 3), void 0 !== t2.scoreThreshold ? Mr(this.i, 4, t2.scoreThreshold) : "scoreThreshold" in t2 && sr(this.i, 4), void 0 !== t2.categoryAllowlist ? Ur(this.i, 5, t2.categoryAllowlist) : "categoryAllowlist" in t2 && sr(this.i, 5), void 0 !== t2.categoryDenylist ? Ur(this.i, 6, t2.categoryDenylist) : "categoryDenylist" in t2 && sr(this.i, 6), this.v(t2);
    }
    u(t2, e2) {
      return this.m = { detections: [] }, uc(this, t2, e2), this.m;
    }
    A(t2, e2, r2) {
      return this.m = { detections: [] }, cc(this, t2, r2, e2), this.m;
    }
    o() {
      var t2 = new fa();
      la(t2, "input_frame_gpu"), la(t2, "norm_rect"), da(t2, "detections");
      var e2 = new ea();
      ai(e2, $o, this.i);
      var r2 = new aa();
      $r(r2, 2, "mediapipe.tasks.vision.ObjectDetectorGraph"), ia(r2, "IMAGE:input_frame_gpu"), ia(r2, "NORM_RECT:norm_rect"), sa(r2, "DETECTIONS:detections"), r2.C(e2), ca(t2, r2), this.h.attachProtoVectorListener("detections", (t3, e3) => {
        for (let e4 of t3) t3 = ba(e4), this.m.detections.push(Wo(t3));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("detections", (t3) => {
        nu(this, t3);
      }), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  al.prototype.detectForVideo = al.prototype.A, al.prototype.detect = al.prototype.u, al.prototype.setOptions = al.prototype.C, al.createFromModelPath = function(t2, e2) {
    return oc(al, t2, e2);
  }, al.createFromModelBuffer = function(t2, e2) {
    return ac(al, t2, e2);
  }, al.createFromOptions = function(t2, e2) {
    return sc(al, t2, e2);
  };
  var ol = class {
    constructor(t2, e2, r2) {
      this.landmarks = t2, this.worldLandmarks = e2, this.segmentationMasks = r2;
    }
    close() {
      this.segmentationMasks?.forEach((t2) => {
        t2.close();
      });
    }
  };
  function hl(t2) {
    t2.landmarks = [], t2.worldLandmarks = [], t2.segmentationMasks = void 0;
  }
  function ul(t2) {
    try {
      let e2 = new ol(t2.landmarks, t2.worldLandmarks, t2.segmentationMasks);
      if (!t2.u) return e2;
      t2.u(e2);
    } finally {
      au(t2);
    }
  }
  ol.prototype.close = ol.prototype.close;
  var cl = class extends dc {
    constructor(t2, e2) {
      super(new nc(t2, e2), "image_in", "norm_rect", false), this.landmarks = [], this.worldLandmarks = [], this.outputSegmentationMasks = false, Lr(t2 = this.i = new Uo(), 0, 1, e2 = new Wa()), this.A = new yo(), Lr(this.i, 0, 3, this.A), this.m = new _o(), Lr(this.i, 0, 2, this.m), Nr(this.m, 4, 1), Mr(this.m, 2, 0.5), Mr(this.A, 2, 0.5), Mr(this.i, 4, 0.5);
    }
    D() {
      return "PoseLandmarker";
    }
    get baseOptions() {
      return br(this.i, Wa, 1);
    }
    set baseOptions(t2) {
      Lr(this.i, 0, 1, t2);
    }
    C(t2) {
      return "numPoses" in t2 && Nr(this.m, 4, t2.numPoses ?? 1), "minPoseDetectionConfidence" in t2 && Mr(this.m, 2, t2.minPoseDetectionConfidence ?? 0.5), "minTrackingConfidence" in t2 && Mr(this.i, 4, t2.minTrackingConfidence ?? 0.5), "minPosePresenceConfidence" in t2 && Mr(this.A, 2, t2.minPosePresenceConfidence ?? 0.5), "outputSegmentationMasks" in t2 && (this.outputSegmentationMasks = t2.outputSegmentationMasks ?? false), this.v(t2);
    }
    G(t2, e2, r2) {
      var n2 = "function" != typeof e2 ? e2 : {};
      return this.u = "function" == typeof e2 ? e2 : r2, hl(this), uc(this, t2, n2), ul(this);
    }
    I(t2, e2, r2, n2) {
      var i2 = "function" != typeof r2 ? r2 : {};
      return this.u = "function" == typeof r2 ? r2 : n2, hl(this), cc(this, t2, i2, e2), ul(this);
    }
    o() {
      var t2 = new fa();
      la(t2, "image_in"), la(t2, "norm_rect"), da(t2, "normalized_landmarks"), da(t2, "world_landmarks"), da(t2, "segmentation_masks");
      var e2 = new ea();
      ai(e2, Bo, this.i);
      var r2 = new aa();
      $r(r2, 2, "mediapipe.tasks.vision.pose_landmarker.PoseLandmarkerGraph"), ia(r2, "IMAGE:image_in"), ia(r2, "NORM_RECT:norm_rect"), sa(r2, "NORM_LANDMARKS:normalized_landmarks"), sa(r2, "WORLD_LANDMARKS:world_landmarks"), r2.C(e2), ca(t2, r2), iu(this, t2), this.h.attachProtoVectorListener("normalized_landmarks", (t3, e3) => {
        this.landmarks = [];
        for (let e4 of t3) t3 = La(e4), this.landmarks.push(Ko(t3));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("normalized_landmarks", (t3) => {
        this.landmarks = [], nu(this, t3);
      }), this.h.attachProtoVectorListener("world_landmarks", (t3, e3) => {
        this.worldLandmarks = [];
        for (let e4 of t3) t3 = ka(e4), this.worldLandmarks.push(Xo(t3));
        nu(this, e3);
      }), this.h.attachEmptyPacketListener("world_landmarks", (t3) => {
        this.worldLandmarks = [], nu(this, t3);
      }), this.outputSegmentationMasks && (sa(r2, "SEGMENTATION_MASK:segmentation_masks"), su(this, "segmentation_masks"), this.h.ta("segmentation_masks", (t3, e3) => {
        this.segmentationMasks = t3.map((t4) => lc(this, t4, true, !this.u)), nu(this, e3);
      }), this.h.attachEmptyPacketListener("segmentation_masks", (t3) => {
        this.segmentationMasks = [], nu(this, t3);
      })), t2 = t2.h(), this.setGraph(new Uint8Array(t2), true);
    }
  };
  cl.prototype.detectForVideo = cl.prototype.I, cl.prototype.detect = cl.prototype.G, cl.prototype.setOptions = cl.prototype.C, cl.createFromModelPath = function(t2, e2) {
    return oc(cl, t2, e2);
  }, cl.createFromModelBuffer = function(t2, e2) {
    return ac(cl, t2, e2);
  }, cl.createFromOptions = function(t2, e2) {
    return sc(cl, t2, e2);
  }, cl.POSE_CONNECTIONS = Oc, r("module$exports$google3$third_party$mediapipe$tasks$web$vision$pose_landmarker$pose_landmarker.PoseLandmarker.POSE_CONNECTIONS", cl.POSE_CONNECTIONS);

  // src/offscreen/HandDetector.js
  var HandDetector = class {
    constructor(baseUrl = chrome.runtime.getURL("models/mediapipe/")) {
      this.baseUrl = baseUrl;
    }
    async detect(canvas) {
      if (this.failed) return [];
      try {
        this.ready ??= Cc.createFromOptions({
          wasmLoaderPath: this.baseUrl + "vision_wasm_internal.js",
          wasmBinaryPath: this.baseUrl + "vision_wasm_internal.wasm"
        }, {
          baseOptions: { modelAssetPath: this.baseUrl + "hand_landmarker.task", delegate: "CPU" },
          runningMode: "IMAGE",
          numHands: 2,
          minHandDetectionConfidence: 0.38,
          minHandPresenceConfidence: 0.45
        });
        const model = await this.ready;
        return model.detect(canvas).landmarks.map((hand) => hand.map(({ x: x2, y: y2 }) => [x2, y2]));
      } catch (error) {
        console.warn("Iris Shield: handdetectie niet beschikbaar", error);
        this.failed = true;
        return [];
      }
    }
  };

  // src/offscreen/hand-worker.js
  var detector = new HandDetector(new URL("../models/mediapipe/", self.location.href).href);
  self.onmessage = async ({ data: bitmap }) => {
    try {
      const hands = await detector.detect(bitmap);
      self.postMessage({ hands, failed: Boolean(detector.failed) });
    } finally {
      bitmap.close();
    }
  };
})();
