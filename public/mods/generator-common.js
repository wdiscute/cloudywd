/*
 * Helpers shared by the datapack generators (Starcatcher, Artisan Machines, WD's Selling Bin).
 * Only code that is the same in every generator lives here; each generator's own script
 * takes what it needs from window.GenCommon. Load this before the generator's script.
 */
(function () {
  "use strict";

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // Builds an element: attrs may hold "text", "class", "on<event>" handlers or plain attributes.
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var v = attrs[key];
        if (v === undefined || v === null || v === false) return;
        if (key === "text") node.textContent = v;
        else if (key === "class") node.className = v;
        else if (key.slice(0, 2) === "on") node.addEventListener(key.slice(2), v);
        else node.setAttribute(key, v === true ? "" : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  // Help text where `backticks` mark code, e.g. "use `minecraft:emerald`" -> text + <code>.
  function withCode(text) {
    return String(text).split("`").map(function (part, i) {
      return i % 2 ? el("code", { text: part }) : part;
    });
  }

  // Small inline SVG icons (drawn with the button's text colour).
  var ICONS = {
    clone: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">' +
      '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
    // six dots, the usual "drag me" handle
    grip: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">' +
      '<circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/>' +
      '<circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>'
  };

  function iconButton(icon, cls, label, onclick) {
    var b = el("button", { type: "button", class: cls, "aria-label": label, title: label.split(" ")[0], onclick: onclick });
    b.innerHTML = ICONS[icon];
    return b;
  }

  function removeButton(onRemove, what) {
    var b = el("button", { type: "button", class: "ghost danger icon", "aria-label": "Remove " + what, title: "Remove", onclick: onRemove });
    b.innerHTML = ICONS.trash;
    return b;
  }

  function addButton(label, onclick) {
    return el("div", { class: "add-row" }, [el("button", { type: "button", class: "ghost small", text: "+ " + label, onclick: onclick })]);
  }

  // Empty spot next to a field label where renderPreview puts that field's "!" bubble.
  function alertSlot(field) {
    return el("span", { class: "alert-slot", "data-alert": field });
  }

  // Briefly swaps a button's text (e.g. "Copied!"), keeping its width.
  function flash(btn, text) {
    var old = btn.textContent;
    btn.style.minWidth = btn.offsetWidth + "px"; // never smaller than before, but longer text can still widen it
    btn.textContent = text;
    setTimeout(function () { btn.textContent = old; btn.style.minWidth = ""; }, 1200);
  }

  // Drag-to-reorder for the "Entries in this pack" list.
  // makeRowDraggable(listEl, row, i, onMove) makes one row draggable; when it is dropped,
  // onMove(from, to) gets the old index and the index it should end up at.
  // Rows need the .dragging / .drop-before / .drop-after styles from the page.
  var dragFrom = -1;
  var dragList = null; // the list the row being dragged is in: rows only drop into their own list
  function clearDropMarks(listEl) {
    Array.prototype.forEach.call(listEl.querySelectorAll(".drop-before, .drop-after"), function (r) {
      r.classList.remove("drop-before", "drop-after");
    });
  }
  function isAfter(row, ev) {
    var r = row.getBoundingClientRect();
    return ev.clientY > r.top + r.height / 2;
  }
  function makeRowDraggable(listEl, row, i, onMove) {
    row.setAttribute("draggable", "true");
    row.addEventListener("dragstart", function (ev) {
      dragFrom = i;
      dragList = listEl;
      ev.dataTransfer.effectAllowed = "move";
      ev.dataTransfer.setData("text/plain", String(i));
      row.classList.add("dragging");
    });
    row.addEventListener("dragend", function () {
      dragFrom = -1;
      dragList = null;
      row.classList.remove("dragging");
      clearDropMarks(listEl);
    });
    row.addEventListener("dragover", function (ev) {
      if (dragFrom < 0 || dragList !== listEl) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = "move";
      clearDropMarks(listEl);
      row.classList.add(isAfter(row, ev) ? "drop-after" : "drop-before");
    });
    row.addEventListener("drop", function (ev) {
      if (dragFrom < 0 || dragList !== listEl) return;
      ev.preventDefault();
      var to = i + (isAfter(row, ev) ? 1 : 0);
      if (dragFrom < to) to--;
      var from = dragFrom;
      dragFrom = -1;
      clearDropMarks(listEl);
      if (to !== from) onMove(from, to);
    });
  }

  window.GenCommon = {
    clone: clone, el: el, withCode: withCode, ICONS: ICONS, iconButton: iconButton, removeButton: removeButton,
    addButton: addButton, alertSlot: alertSlot, flash: flash, makeRowDraggable: makeRowDraggable
  };
})();
