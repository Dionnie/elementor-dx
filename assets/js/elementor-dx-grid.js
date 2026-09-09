class ElementorDXGridOverlay {
  constructor() {
    this.gridId = "dx-blueprint-grid";
    this.tooltipId = "dx-grid-tooltip";
    this.highlightBoxId = "dx-grid-highlight-box";
    this.cellHighlightId = "dx-grid-cell-highlight";

    this.storageKey = "dx_grid_active";
    this.isActive = localStorage.getItem(this.storageKey) === "true";

    // Selection State
    this.isSelecting = false;
    this.startPos = { x: 0, y: 0 };
    this.stepPx = 16; // 16px (4 x 4pt base step)

    const init = () => {
      if (this.isActive) this.showGrid();
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
      init();
    }
  }

  getState() {
    return this.isActive;
  }

  toggle() {
    this.isActive = !this.isActive;
    localStorage.setItem(this.storageKey, String(this.isActive));
    this.isActive ? this.showGrid() : this.hideGrid();
  }

  getTargetDocument() {
    const iframe = document.getElementById("elementor-preview-iframe");
    return iframe?.contentDocument || document;
  }

  showGrid() {
    const doc = this.getTargetDocument();
    let grid = doc.getElementById(this.gridId);

    if (grid) {
      grid.style.setProperty("display", "block", "important");
      return;
    }

    // Main Grid Container
    grid = doc.createElement("div");
    grid.id = this.gridId;

    // Pointer events are enabled on container so mouse interaction works for selection
    grid.style.cssText = `
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      pointer-events: auto !important;
      z-index: 99901 !important;
      
      --grid-size: 0.25rem; /* 4px base */
      --visible-minor: round(calc(var(--grid-size) * 4), 16px);
      --visible-major: round(calc(var(--grid-size) * 16), 64px);

      background-image: 
        linear-gradient(rgba(242, 173, 243, 0.12) 1px, transparent 1px),
        linear-gradient(90deg, rgba(242, 173, 243, 0.12) 1px, transparent 1px),
        linear-gradient(rgba(242, 173, 243, 0.4) 1px, transparent 1px),
        linear-gradient(90deg, rgba(242, 173, 243, 0.4) 1px, transparent 1px) !important;
        
      background-size: 
        var(--visible-minor) var(--visible-minor),
        var(--visible-minor) var(--visible-minor),
        var(--visible-major) var(--visible-major),
        var(--visible-major) var(--visible-major) !important;
        
      background-position: center top !important;
    `;

    doc.body.appendChild(grid);
    this.createElements(doc);
    this.attachMouseEvents(doc);
  }

  hideGrid() {
    const doc = this.getTargetDocument();
    doc
      .getElementById(this.gridId)
      ?.style.setProperty("display", "none", "important");
    doc
      .getElementById(this.tooltipId)
      ?.style.setProperty("display", "none", "important");
    doc
      .getElementById(this.highlightBoxId)
      ?.style.setProperty("display", "none", "important");
    doc
      .getElementById(this.cellHighlightId)
      ?.style.setProperty("display", "none", "important");
    this.detachMouseEvents(doc);
  }

  createElements(doc) {
    if (!doc.getElementById(this.tooltipId)) {
      const tooltip = doc.createElement("div");
      tooltip.id = this.tooltipId;
      tooltip.style.cssText = `
        position: fixed !important;
        display: none !important;
        pointer-events: none !important;
        z-index: 99905 !important;
        background: rgba(18, 18, 24, 0.94) !important;
        color: #f2adf3 !important;
        border: 1px solid rgba(242, 173, 243, 0.6) !important;
        border-radius: 4px !important;
        padding: 6px 10px !important;
        font-family: monospace, monospace !important;
        font-size: 11px !important;
        line-height: 1.3 !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4) !important;
        backdrop-filter: blur(4px) !important;
        white-space: nowrap !important;
        transform: translate(12px, 12px) !important;
      `;
      doc.body.appendChild(tooltip);
    }

    // Multi-cell Highlight Box (Drag Selection)
    if (!doc.getElementById(this.highlightBoxId)) {
      const box = doc.createElement("div");
      box.id = this.highlightBoxId;
      box.style.cssText = `
        position: fixed !important;
        display: none !important;
        pointer-events: none !important;
        z-index: 99903 !important;
        background: rgba(242, 173, 243, 0.22) !important;
        border: 1px solid rgba(242, 173, 243, 0.8) !important;
        box-shadow: inset 0 0 8px rgba(242, 173, 243, 0.3) !important;
      `;
      doc.body.appendChild(box);
    }

    // Single Cell Hover Highlight
    if (!doc.getElementById(this.cellHighlightId)) {
      const cell = doc.createElement("div");
      cell.id = this.cellHighlightId;
      cell.style.cssText = `
        position: fixed !important;
        display: none !important;
        pointer-events: none !important;
        z-index: 99902 !important;
        width: ${this.stepPx}px !important;
        height: ${this.stepPx}px !important;
        background: rgba(242, 173, 243, 0.15) !important;
        border: 1px stroke rgba(242, 173, 243, 0.4) !important;
      `;
      doc.body.appendChild(cell);
    }
  }

  attachMouseEvents(doc) {
    const gridEl = doc.getElementById(this.gridId);

    this.handleMouseDown = (e) => {
      if (e.button !== 0) return; // Only left click
      this.isSelecting = true;

      // Snap start position to nearest 16px grid step
      this.startPos = {
        x: Math.floor(e.clientX / this.stepPx) * this.stepPx,
        y: Math.floor(e.clientY / this.stepPx) * this.stepPx,
      };

      const box = doc.getElementById(this.highlightBoxId);
      if (box) {
        box.style.left = `${this.startPos.x}px`;
        box.style.top = `${this.startPos.y}px`;
        box.style.width = `${this.stepPx}px`;
        box.style.height = `${this.stepPx}px`;
        box.style.setProperty("display", "block", "important");
      }
    };

    this.handleMouseMove = (e) => {
      const tooltip = doc.getElementById(this.tooltipId);
      const cellHighlight = doc.getElementById(this.cellHighlightId);
      const box = doc.getElementById(this.highlightBoxId);

      if (!tooltip || !this.isActive) return;

      const rootFontSize =
        parseFloat(getComputedStyle(doc.documentElement).fontSize) || 16;

      // Current mouse snapped grid cell
      const currentSnapX = Math.floor(e.clientX / this.stepPx) * this.stepPx;
      const currentSnapY = Math.floor(e.clientY / this.stepPx) * this.stepPx;

      // Position Hover Cell Highlight
      if (cellHighlight && !this.isSelecting) {
        cellHighlight.style.left = `${currentSnapX}px`;
        cellHighlight.style.top = `${currentSnapY}px`;
        cellHighlight.style.setProperty("display", "block", "important");
      }

      // Position Tooltip
      tooltip.style.left = `${e.clientX}px`;
      tooltip.style.top = `${e.clientY}px`;
      tooltip.style.setProperty("display", "block", "important");

      if (this.isSelecting && box) {
        // Calculate Dragged Selection Bounding Box
        const minX = Math.min(this.startPos.x, currentSnapX);
        const minY = Math.min(this.startPos.y, currentSnapY);
        const maxX = Math.max(this.startPos.x, currentSnapX) + this.stepPx;
        const maxY = Math.max(this.startPos.y, currentSnapY) + this.stepPx;

        const widthPx = maxX - minX;
        const heightPx = maxY - minY;

        const widthRem = (widthPx / rootFontSize).toFixed(3);
        const heightRem = (heightPx / rootFontSize).toFixed(3);

        box.style.left = `${minX}px`;
        box.style.top = `${minY}px`;
        box.style.width = `${widthPx}px`;
        box.style.height = `${heightPx}px`;

        tooltip.innerHTML = `
          <strong>Selected Block:</strong><br>
          <strong>W:</strong> ${widthPx}px (${widthRem}rem)<br>
          <strong>H:</strong> ${heightPx}px (${heightRem}rem)<br>
          <span style="color: #fff; opacity: 0.7;">Grid Cells: ${widthPx / this.stepPx} x ${heightPx / this.stepPx}</span>
        `;
      } else {
        // Single Hover Cell Info
        const stepRem = (this.stepPx / rootFontSize).toFixed(3);
        tooltip.innerHTML = `
          <strong>Cell:</strong> ${this.stepPx}px (${stepRem}rem)<br>
          <strong>Snap:</strong> X: ${currentSnapX}px / Y: ${currentSnapY}px<br>
          <span style="color: #fff; opacity: 0.7;">Click & Drag to select block</span>
        `;
      }
    };

    this.handleMouseUp = () => {
      this.isSelecting = false;
    };

    this.handleKeyDown = (e) => {
      // Clear selection box on Escape key
      if (e.key === "Escape") {
        doc
          .getElementById(this.highlightBoxId)
          ?.style.setProperty("display", "none", "important");
      }
    };

    gridEl.addEventListener("mousedown", this.handleMouseDown);
    doc.addEventListener("mousemove", this.handleMouseMove);
    doc.addEventListener("mouseup", this.handleMouseUp);
    doc.addEventListener("keydown", this.handleKeyDown);
  }

  detachMouseEvents(doc) {
    const gridEl = doc.getElementById(this.gridId);
    if (gridEl && this.handleMouseDown)
      gridEl.removeEventListener("mousedown", this.handleMouseDown);
    if (this.handleMouseMove)
      doc.removeEventListener("mousemove", this.handleMouseMove);
    if (this.handleMouseUp)
      doc.removeEventListener("mouseup", this.handleMouseUp);
    if (this.handleKeyDown)
      doc.removeEventListener("keydown", this.handleKeyDown);
  }
}
