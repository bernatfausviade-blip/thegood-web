/* Motor mínimo para las páginas de The Good: plantillas con {{ }}, <sc-if>, <sc-for> y eventos. */
(function () {
  'use strict';
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;

  function lookup(scope, path) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var v = scope;
    var parts = path.split('.');
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = lookup(scope, p); return v == null ? '' : String(v); });
  }
  function eventName(attr, el) {
    var n = attr.slice(2).toLowerCase();
    if (n === 'change') {
      var t = (el.getAttribute('type') || '').toLowerCase();
      if (el.tagName === 'SELECT' || t === 'checkbox' || t === 'radio') return 'change';
      return 'input';
    }
    return n;
  }

  // Devuelve { nodes, update(scope) } para la lista de hijos de un nodo plantilla
  function buildChildren(parentTpl, scope) {
    var nodes = [], ups = [];
    for (var c = parentTpl.firstChild; c; c = c.nextSibling) {
      var b = buildNode(c, scope);
      if (!b) continue;
      for (var k = 0; k < b.nodes.length; k++) nodes.push(b.nodes[k]);
      if (b.update) ups.push(b.update);
    }
    return { nodes: nodes, update: function (s) { for (var i = 0; i < ups.length; i++) ups[i](s); } };
  }

  function buildNode(t, scope) {
    if (t.nodeType === 3) {
      var txt = t.nodeValue;
      var tn = document.createTextNode('');
      if (!HOLE.test(txt)) { tn.nodeValue = txt; return { nodes: [tn] }; }
      HOLE.lastIndex = 0;
      var u = function (s) { var v = interp(txt, s); if (tn.nodeValue !== v) tn.nodeValue = v; };
      u(scope);
      return { nodes: [tn], update: u };
    }
    if (t.nodeType !== 1) return null;
    var tag = t.tagName.toLowerCase();

    if (tag === 'sc-if') {
      var condPath = (t.getAttribute('value') || '').replace(WHOLE, '$1');
      var anchor = document.createComment('if');
      var block = null;
      var upd = function (s) {
        if (!anchor.parentNode) return;
        var on = !!lookup(s, condPath);
        if (on && !block) {
          block = buildChildren(t, s);
          var p = anchor.parentNode;
          for (var i = 0; i < block.nodes.length; i++) p.insertBefore(block.nodes[i], anchor);
          block.update(s);
        } else if (!on && block) {
          block.nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
          block = null;
        } else if (block) block.update(s);
      };
      return { nodes: [anchor], update: upd };
    }

    if (tag === 'sc-for') {
      var listPath = (t.getAttribute('list') || '').replace(WHOLE, '$1');
      var as = t.getAttribute('as') || 'item';
      var anc = document.createComment('for');
      var blocks = [];
      var updFor = function (s) {
        var list = lookup(s, listPath) || [];
        var p = anc.parentNode;
        if (!p) return;
        for (var i = 0; i < list.length; i++) {
          var sc = Object.create(s); sc[as] = list[i]; sc.$index = i;
          if (blocks[i]) blocks[i].update(sc);
          else {
            var b = buildChildren(t, sc);
            for (var j = 0; j < b.nodes.length; j++) p.insertBefore(b.nodes[j], anc);
            b.update(sc);
            blocks[i] = b;
          }
        }
        while (blocks.length > list.length) {
          blocks.pop().nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        }
      };
      return { nodes: [anc], update: updFor };
    }

    var el = t.namespaceURI === 'http://www.w3.org/2000/svg'
      ? document.createElementNS(t.namespaceURI, t.tagName)
      : document.createElement(tag);
    var dyn = [];
    for (var a = 0; a < t.attributes.length; a++) {
      var at = t.attributes[a];
      if (at.value.indexOf('{{') === -1) { el.setAttribute(at.name, at.value); continue; }
      dyn.push({ name: at.name, value: at.value });
    }
    var handlers = {};
    dyn.forEach(function (d) {
      if (/^on[a-z]/i.test(d.name)) {
        var ev = eventName(d.name, t);
        el.addEventListener(ev, function (e) { var h = handlers[d.name]; if (typeof h === 'function') h(e); });
      }
    });
    var updAttrs = function (s) {
      dyn.forEach(function (d) {
        var m = d.value.match(WHOLE);
        if (/^on[a-z]/i.test(d.name)) { handlers[d.name] = m ? lookup(s, m[1]) : null; return; }
        var v = m ? lookup(s, m[1]) : interp(d.value, s);
        if (d.name === 'value') { if (document.activeElement !== el && el.value !== String(v == null ? '' : v)) el.value = v == null ? '' : v; return; }
        if (d.name === 'checked') { el.checked = !!v; return; }
        if (v === false || v == null) el.removeAttribute(d.name);
        else el.setAttribute(d.name, String(v));
      });
    };
    updAttrs(scope);
    var kids = buildChildren(t.content || t, scope);
    kids.nodes.forEach(function (n) { el.appendChild(n); });
    return { nodes: [el], update: function (s) { updAttrs(s); kids.update(s); } };
  }

  window.DCLogic = function DCLogic(props) { this.props = props || {}; this.state = {}; };
  window.DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    this.state = Object.assign({}, this.state, p);
    if (this.__render) this.__render();
  };
  window.DCLogic.prototype.forceUpdate = function () { if (this.__render) this.__render(); };

  window.mountDC = function (Component, tplId, hostId, props) {
    var tpl = document.getElementById(tplId);
    var host = document.getElementById(hostId);
    var comp = new Component(props || {});
    if (!comp.props) comp.props = props || {};
    var root = buildChildren(tpl.content, comp.renderVals());
    root.nodes.forEach(function (n) { host.appendChild(n); });
    // segundo paso: ahora que los anclas están en el DOM, pinta los <sc-if>/<sc-for>
    comp.__render = function () { root.update(comp.renderVals()); };
    comp.__render();
    if (typeof comp.componentDidMount === 'function') comp.componentDidMount();
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  };
})();
