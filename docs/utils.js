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

  function generateRecoveryCode() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const code = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
    return code.match(/.{1,4}/g).join("-");
  }

  async function createRecoveryCredential(code) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(code.replaceAll("-", "")),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits({
      name: "PBKDF2",
      salt,
      iterations: 120000,
      hash: "SHA-256"
    }, key, 256);
    return {
      recoverySalt: btoa(String.fromCharCode(...salt)),
      recoveryHash: btoa(String.fromCharCode(...new Uint8Array(bits)))
    };
  }

  global.KosKuUtils = {
    getClientId,
    escapeHtml,
    escapeAttribute,
    generateRecoveryCode,
    createRecoveryCredential
  };
})(window);
