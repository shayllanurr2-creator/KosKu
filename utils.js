(function (global) {
  function getClientId() {
    let clientId = localStorage.getItem("kosku-client-id");
    if (!clientId) {
      clientId = crypto.randomUUID();
      localStorage.setItem("kosku-client-id", clientId);
    }
    return clientId;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function escapeAttribute(value) {
    return escapeHtml(value);
  }

  global.KosKuUtils = { getClientId, escapeHtml, escapeAttribute };
})(window);
