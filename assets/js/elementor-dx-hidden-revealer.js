class ElementorDXHiddenRevealer {
  constructor() {
    this.isActive = false;
    this.isSelecting = false;
    this.styleId = "dx-revealer-styles";
    this.highlightStyleId = "dx-revealer-crosshair-styles";
    this.revealedTargets = [];

    // Bind methods to maintain context
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleClick = this.handleClick.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  getState() {
    return this.isActive || this.isSelecting;
  }

  getDocuments() {
    const docs = [document];
    const iframe = document.getElementById("elementor-preview-iframe");
    if (iframe && iframe.contentDocument) {
      docs.push(iframe.contentDocument);
    }
    return docs;
  }

  toggle() {
    if (this.isActive || this.isSelecting) {
      this.disable();
    } else {
      this.enableCrosshair();
    }
  }

  enableCrosshair() {
    this.isSelecting = true;
    const docs = this.getDocuments();

    docs.forEach((doc) => {
      // 1. Inject the Crosshair UI
      if (!doc.getElementById(this.highlightStyleId)) {
        const styles = doc.createElement("style");
        styles.id = this.highlightStyleId;
        styles.innerHTML = `
          body.dx-reveal-selecting * {
            cursor: crosshair !important;
          }
          .dx-reveal-target {
            outline: 2px solid #F2ADF3 !important;
            outline-offset: -2px !important;
            box-shadow: inset 0 0 15px rgba(242, 173, 243, 0.4) !important;
            transition: outline 0.1s, box-shadow 0.1s;
          }
          /* CRITICAL: Hide Elementor's invisible drag/drop overlays during selection so we can target the container */
          body.dx-reveal-selecting .elementor-element-overlay {
            display: none !important;
            pointer-events: none !important;
          }
        `;
        doc.head.appendChild(styles);
      }

      // 2. Inject the Global Override Rules
      if (!doc.getElementById(this.styleId)) {
        const revealStyles = doc.createElement("style");
        revealStyles.id = this.styleId;
        revealStyles.innerHTML = `
          .dx-revealed-container {
            outline: 2px dashed #39b54a !important;
            outline-offset: -2px !important;
          }
          
          /* =======================================================
             THE NUCLEAR OPTION (Modified to preserve Elementor UI logic)
             ======================================================= */
          .dx-revealed-container,
          .dx-revealed-container * {
            visibility: visible !important;
            opacity: 1 !important;
            clip-path: none !important;
            -webkit-clip-path: none !important;
            mask: none !important;
            -webkit-mask: none !important;
            filter: none !important;
            transform: none !important;
            animation: none !important;
            transition: none !important;
            content-visibility: visible !important;
            backface-visibility: visible !important;
            /* Removed pointer-events & z-index overrides so Elementor handles clicks */
          }
          
          /* Force Display Block on specific hidden classes & attributes */
          .dx-revealed-container .elementor-invisible,
          .dx-revealed-container.elementor-invisible,
          .dx-revealed-container .elementor-hidden-desktop,
          .dx-revealed-container .elementor-hidden-tablet,
          .dx-revealed-container .elementor-hidden-mobile,
          .dx-revealed-container.elementor-hidden-desktop,
          .dx-revealed-container.elementor-hidden-tablet,
          .dx-revealed-container.elementor-hidden-mobile,
          .dx-revealed-container [style*="display: none"],
          .dx-revealed-container [style*="display:none"],
          .dx-revealed-container [hidden],
          .dx-revealed-container[style*="display: none"],
          .dx-revealed-container[style*="display:none"],
          .dx-revealed-container[hidden] {
            display: block !important; 
            outline: 2px dashed #F2ADF3 !important;
            background: rgba(242, 173, 243, 0.2) !important;
            min-height: 30px !important;
            min-width: 30px !important;
          }

          /* Override zero-dimension hiding hacks */
          .dx-revealed-container [style*="height: 0"],
          .dx-revealed-container [style*="height:0"],
          .dx-revealed-container [style*="width: 0"],
          .dx-revealed-container [style*="width:0"] {
            min-height: 30px !important;
            min-width: 30px !important;
            overflow: visible !important;
          }
        `;
        doc.head.appendChild(revealStyles);
      }

      doc.body.classList.add("dx-reveal-selecting");
      doc.addEventListener("mousemove", this.handleMouseMove, true);
      doc.addEventListener("click", this.handleClick, true);
      doc.addEventListener("keydown", this.handleKeyDown, true);
    });

    if (window.dxGridMenu)
      window.dxGridMenu.showToast("SELECT CONTAINER TO REVEAL");
  }

  handleMouseMove(e) {
    if (!this.isSelecting) return;

    // Ignore clicks on our DX Menu
    if (e.target.closest('[id^="dx-"]')) return;

    this.getDocuments().forEach((doc) => {
      const previous = doc.querySelector(".dx-reveal-target");
      if (previous) previous.classList.remove("dx-reveal-target");
    });

    e.target.classList.add("dx-reveal-target");
  }

  handleKeyDown(e) {
    if (e.key === "Escape") {
      this.disable();
      if (window.dxGridMenu) window.dxGridMenu.showToast("REVEAL CANCELED");
    }
  }

  handleClick(e) {
    if (!this.isSelecting) return;
    if (e.target.closest('[id^="dx-"]')) return;

    e.preventDefault();
    e.stopPropagation();

    this.isSelecting = false;
    this.isActive = true;
    const target = e.target;
    this.revealedTargets.push(target);

    // Clean up crosshair UI
    this.getDocuments().forEach((doc) => {
      doc.body.classList.remove("dx-reveal-selecting");
      doc.removeEventListener("mousemove", this.handleMouseMove, true);
      doc.removeEventListener("click", this.handleClick, true);
      doc.removeEventListener("keydown", this.handleKeyDown, true);

      const previous = doc.querySelector(".dx-reveal-target");
      if (previous) previous.classList.remove("dx-reveal-target");
    });

    // Apply the magic reveal class to the clicked container
    target.classList.add("dx-revealed-container");

    if (window.dxGridMenu)
      window.dxGridMenu.showToast("GHOSTS REVEALED IN CONTAINER");
  }

  disable() {
    this.isActive = false;
    this.isSelecting = false;

    this.getDocuments().forEach((doc) => {
      doc.body.classList.remove("dx-reveal-selecting");
      doc.removeEventListener("mousemove", this.handleMouseMove, true);
      doc.removeEventListener("click", this.handleClick, true);
      doc.removeEventListener("keydown", this.handleKeyDown, true);

      const hoverTargets = doc.querySelectorAll(".dx-reveal-target");
      hoverTargets.forEach((el) => el.classList.remove("dx-reveal-target"));

      const revealedElements = doc.querySelectorAll(".dx-revealed-container");
      revealedElements.forEach((el) =>
        el.classList.remove("dx-revealed-container"),
      );

      const highlightStyles = doc.getElementById(this.highlightStyleId);
      if (highlightStyles) highlightStyles.remove();

      const mainStyles = doc.getElementById(this.styleId);
      if (mainStyles) mainStyles.remove();
    });

    this.revealedTargets = [];

    if (window.dxGridMenu) window.dxGridMenu.showToast("REVEALER DISABLED");
  }
}
