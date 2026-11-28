function tr(key) {
  return window.koskuI18n ? window.koskuI18n.t(key) : key;
}

function getClientId() {
  return window.KosKuUtils?.getClientId() || crypto.randomUUID();
}

async function requestApi(path, body) {
  try {
    const response = await fetch(path, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-Kosku-Client": getClientId()
      },
      body: JSON.stringify({ ...body, clientId: getClientId() })
    });
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      throw new Error("KosKu PHP API tidak tersedia.");
    }
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error || "Permintaan ke server gagal.");
      error.status = response.status;
      throw error;
    }
    return result;
  } catch (error) {
    if (error.status) throw error;
    if (!path.includes("api.php")) throw error;
    const action = new URL(path, window.location.href).searchParams.get("action");
    if (action === "password-reset-request" || action === "password-reset-confirm") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!body.password || body.password.length < 8) throw new Error("Kata sandi baru minimal 8 karakter.");
      const accounts = JSON.parse(localStorage.getItem("kosku-static-accounts") || "[]");
      const item = Array.isArray(accounts) ? accounts.find(account => account.email === email) : null;
      const recoveryCode = String(body.recoveryCode || "").replaceAll("-", "").toUpperCase();
      if (!item?.recoverySalt || !item.recoveryHash ||
        !await verifyStoredAccount({ passwordSalt: item.recoverySalt, passwordHash: item.recoveryHash }, recoveryCode)) {
        throw new Error("Email atau kode pemulihan salah. Kode hanya dapat digunakan satu kali.");
      }
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(body.password), "PBKDF2", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits({
        name: "PBKDF2",
        salt,
        iterations: 120000,
        hash: "SHA-256"
      }, key, 256);
      item.passwordSalt = btoa(String.fromCharCode(...salt));
      item.passwordHash = btoa(String.fromCharCode(...new Uint8Array(bits)));
      delete item.recoverySalt;
      delete item.recoveryHash;
      localStorage.setItem("kosku-static-accounts", JSON.stringify(accounts));
      return { reset: true };
    }
    if (action === "register") {
      const accounts = JSON.parse(localStorage.getItem("kosku-static-accounts") || "[]");
      if (!Array.isArray(accounts)) throw new Error(tr("auth.storageError"));
      if (accounts.some(account => account.email === body.email)) throw new Error("Email sudah digunakan.");
      if (!crypto.subtle) throw new Error(tr("auth.storageError"));
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(body.password), "PBKDF2", false, ["deriveBits"]);
      const bits = await crypto.subtle.deriveBits({
        name: "PBKDF2",
        salt,
        iterations: 120000,
        hash: "SHA-256"
      }, key, 256);
      const recoveryCode = window.KosKuUtils.generateRecoveryCode();
      const recoveryCredential = await window.KosKuUtils.createRecoveryCredential(recoveryCode);
      const account = {
        id: accounts.length + 1,
        name: body.name,
        email: body.email,
        role: body.role,
        passwordSalt: btoa(String.fromCharCode(...salt)),
        passwordHash: btoa(String.fromCharCode(...new Uint8Array(bits))),
        ...recoveryCredential
      };
      accounts.push(account);
      localStorage.setItem("kosku-static-accounts", JSON.stringify(accounts));
      localStorage.setItem("kosku-static-account", JSON.stringify({
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        hasRecoveryCode: true
      }));
      return { ok: true, recoveryCode };
    }
    if (action === "login") {
      const account = await verifyLegacyAccount(body.email, body.password);
      if (!account) {
        const accounts = JSON.parse(localStorage.getItem("kosku-static-accounts") || "[]");
        const item = Array.isArray(accounts)
          ? accounts.find(candidate => candidate.email === body.email && candidate.passwordSalt && candidate.passwordHash)
          : null;
        if (!item) {
          const loginError = new Error("Email atau kata sandi salah.");
          loginError.status = 401;
          throw loginError;
        }
        const valid = await verifyStoredAccount(item, body.password);
        if (!valid) {
          const loginError = new Error("Email atau kata sandi salah.");
          loginError.status = 401;
          throw loginError;
        }
        localStorage.setItem("kosku-static-account", JSON.stringify({
          id: item.id,
          name: item.name,
          email: item.email,
          role: item.role,
          hasRecoveryCode: Boolean(item.recoverySalt && item.recoveryHash)
        }));
        return { ok: true };
      }
      localStorage.setItem("kosku-static-account", JSON.stringify({
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        hasRecoveryCode: Boolean(account.recoverySalt && account.recoveryHash)
      }));
      return { ok: true };
    }
    throw error;
  }
}

function decodeBase64(value) {
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

async function verifyLegacyAccount(email, password) {
  const accounts = JSON.parse(localStorage.getItem("kosku-accounts") || "[]");
  if (!Array.isArray(accounts)) return null;
  const account = accounts.find(item => item.email === email && item.passwordSalt && item.passwordHash);
  if (!account || !crypto.subtle) return null;
  if (!await verifyStoredAccount(account, password)) return null;
  return account;
}

async function verifyStoredAccount(account, password) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: decodeBase64(account.passwordSalt),
    iterations: 120000,
    hash: "SHA-256"
  }, key, 256);
  const submittedHash = new Uint8Array(bits);
  const storedHash = decodeBase64(account.passwordHash);
  return submittedHash.length === storedHash.length &&
    submittedHash.every((byte, index) => byte === storedHash[index]);
}

function showAuthMessage(message) {
  const element = document.querySelector("#auth-message");
  element.textContent = message;
  element.classList.add("visible");
}

document.querySelectorAll("[data-password-toggle]").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.passwordToggle);
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    button.textContent = tr(reveal ? "auth.hide" : "auth.show");
    button.setAttribute("aria-label", tr(reveal ? "auth.hidePassword" : "auth.showPassword"));
  });
});

function showResetMessage(message) {
  const element = document.querySelector("#reset-message");
  if (!element) return;
  element.textContent = message;
  element.classList.add("visible");
}

const forgotButton = document.querySelector("#forgot-password-button");
const forgotForm = document.querySelector("#forgot-password-form");
const forgotClose = document.querySelector("#forgot-password-close");

if (forgotButton && forgotForm) {
  forgotButton.addEventListener("click", () => {
    forgotForm.hidden = false;
    document.querySelector("#login-form").hidden = true;
    document.querySelector("#reset-email").value =
      document.querySelector("#login-email").value || "";
    document.querySelector("#reset-recovery-code").focus();
  });
  forgotClose?.addEventListener("click", () => {
    forgotForm.hidden = true;
    document.querySelector("#login-form").hidden = false;
  });

  forgotForm.addEventListener("submit", async event => {
    event.preventDefault();
    const email = String(forgotForm.elements.email.value).trim().toLowerCase();
    const recoveryCode = String(forgotForm.elements.recoveryCode.value).trim().toUpperCase();
    const password = forgotForm.elements.password.value;
    const confirmPassword = forgotForm.elements.confirmPassword.value;
    if (password.length < 8) {
      showResetMessage("Kata sandi baru minimal 8 karakter.");
      forgotForm.elements.password.focus();
      return;
    }
    if (password !== confirmPassword) {
      showResetMessage("Konfirmasi kata sandi tidak sama.");
      forgotForm.elements.confirmPassword.focus();
      return;
    }
    const confirmButton = document.querySelector("#confirm-reset-button");
    confirmButton.disabled = true;
    try {
      await requestApi("api.php?action=password-reset-confirm", { email, recoveryCode, password });
      showResetMessage(tr("auth.resetSuccess"));
      forgotForm.reset();
      document.querySelector("#login-email").value = email;
      document.querySelector("#login-password").value = "";
      forgotForm.hidden = true;
      document.querySelector("#login-form").hidden = false;
    } catch (error) {
      showResetMessage(error instanceof Error ? error.message : tr("auth.recoveryCodeInvalid"));
    } finally {
      confirmButton.disabled = false;
    }
  });
}

const recoveryCodePanel = document.querySelector("#recovery-code-panel");
const recoveryCodeValue = document.querySelector("#recovery-code-value");
if (recoveryCodePanel) {
  const acknowledgeRecoveryCode = document.querySelector("#recovery-code-acknowledge");
  const continueButton = document.querySelector("#continue-after-recovery");
  acknowledgeRecoveryCode.addEventListener("change", () => {
    continueButton.disabled = !acknowledgeRecoveryCode.checked;
  });
  document.querySelector("#copy-recovery-code").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(recoveryCodeValue.textContent);
      document.querySelector("#recovery-code-message").textContent = tr("auth.recoveryCodeCopied");
    } catch (error) {
      console.error("Could not copy the recovery code.", error);
      document.querySelector("#recovery-code-message").textContent = tr("auth.recoveryCodeCopyFailed");
    }
  });
  continueButton.addEventListener("click", () => {
    window.location.href = "index.html";
  });
}

const registrationForm = document.querySelector("#register-form");
if (registrationForm) {
  registrationForm.addEventListener("submit", async event => {
    event.preventDefault();
    const password = registrationForm.elements.password;
    const confirmPassword = registrationForm.elements.confirmPassword;
    if (password.value !== confirmPassword.value) {
      confirmPassword.setCustomValidity(tr("auth.passwordMismatch"));
      confirmPassword.reportValidity();
      confirmPassword.addEventListener("input", () => confirmPassword.setCustomValidity(""), { once: true });
      return;
    }

    const email = String(registrationForm.elements.email.value).trim().toLocaleLowerCase("id-ID");
    const role = String(registrationForm.elements.role.value);
    if (!["pencari", "pemilik"].includes(role)) {
      showAuthMessage(tr("auth.invalidRole"));
      return;
    }
    const submitButton = registrationForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    try {
      const result = await requestApi("api.php?action=register", {
        name: String(registrationForm.elements.name.value).trim(),
        email,
        role,
        password: password.value
      });
      if (result.recoveryCode) {
        recoveryCodeValue.textContent = result.recoveryCode;
        registrationForm.hidden = true;
        recoveryCodePanel.hidden = false;
        document.querySelector("#copy-recovery-code").focus();
        return;
      }
      window.location.href = "index.html";
    } catch (error) {
      console.error("Could not create the KosKu account in the local SQL database.", error);
      showAuthMessage(error instanceof Error ? error.message : tr("auth.storageError"));
    } finally {
      submitButton.disabled = false;
    }
  });
}

const loginForm = document.querySelector("#login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const email = String(loginForm.elements.email.value).trim().toLocaleLowerCase("id-ID");
    const password = String(loginForm.elements.password.value);
    const submitButton = loginForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    try {
      await requestApi("api.php?action=login", { email, password });
      window.location.href = "index.html";
    } catch (error) {
      if (error.status === 401) {
        try {
          const legacyAccount = await verifyLegacyAccount(email, password);
          if (legacyAccount) {
            const migratedAccount = await requestApi("api.php?action=register", {
              name: legacyAccount.name,
              email: legacyAccount.email,
              role: legacyAccount.role,
              password
            });
            if (migratedAccount.recoveryCode) {
              window.alert(`${tr("auth.recoveryCodeAlert")}\n\n${migratedAccount.recoveryCode}`);
            }
            const accounts = JSON.parse(localStorage.getItem("kosku-accounts") || "[]");
            const remainingAccounts = accounts.filter(account => account.email !== email);
            if (remainingAccounts.length) localStorage.setItem("kosku-accounts", JSON.stringify(remainingAccounts));
            else localStorage.removeItem("kosku-accounts");
            window.location.href = "index.html";
            return;
          }
        } catch (migrationError) {
          error = migrationError;
        }
      }
      console.error("Could not sign in to the KosKu account using the local SQL database.", error);
      showAuthMessage(error instanceof Error ? error.message : tr("auth.loginError"));
    } finally {
      submitButton.disabled = false;
    }
  });
}
