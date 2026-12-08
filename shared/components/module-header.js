/* Shared LINGUA module header component.
   The component owns the complete three-slot header DOM; module pages only configure its label and optional right control. */
(() => {
  class LinguaModuleHeader extends HTMLElement {
    connectedCallback() {
      if (this.dataset.ready === "true") return;
      this.dataset.ready = "true";
      const label = (this.getAttribute("label") || "").toUpperCase();
      const isPathway = this.getAttribute("variant") === "pathway";
      const rightControl = this.getAttribute("right-control") === "lesson-badge";
      const left = isPathway
        ? '<button type="button" id="homeNav" class="module-name-button pathway-header-side-control" aria-label="Seviyeler ana ekranına dön">PATHWAY</button>'
        : '<span class="module-name-button" aria-label="' + label + '">' + label + '</span>';
      const right = rightControl
        ? '<span id="activeLessonBadge" class="module-name-button module-header-control active-lesson-badge pathway-header-side-control" hidden></span>'
        : '';
      this.innerHTML =
        '<nav class="module-top-wrap" aria-label="Module navigation">' +
          '<div class="module-top-grid">' +
            '<div class="module-slot-left">' + left + '</div>' +
            '<a class="platform-home-link module-center-home" href="../" aria-label="LINGUA ana sayfa">' +
              '<img class="module-brand-image" src="../lingua-logo.jpg" alt="LINGUA English Learning Platform">' +
            '</a>' +
            '<div class="module-slot-right">' + right + '</div>' +
          '</div>' +
        '</nav>';
    }
  }
  if (!customElements.get("lingua-module-header")) {
    customElements.define("lingua-module-header", LinguaModuleHeader);
  }
})();