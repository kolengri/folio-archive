(() => {
  const form = document.querySelector("form");
  const input = form.querySelector("input");
  const eye = form.querySelector('[type="button"]');
  const submit = form.querySelector('[type="submit"]');
  const status = form.querySelector(".status");
  eye.onclick = () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    eye.setAttribute("aria-pressed", String(show));
    eye.setAttribute("aria-label", show ? "Скрыть пароль" : "Показать пароль");
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    const pass = input.value.trim();
    input.value = "";
    input.type = "password";
    eye.setAttribute("aria-pressed", "false");
    eye.setAttribute("aria-label", "Показать пароль");
    status.textContent = "Загружаем зашифрованный архив…";
    try {
      const response = await fetch("archive.bin", {cache:"no-cache",credentials:"omit"});
      if (!response.ok) throw Error();
      const bytes = new Uint8Array(await response.arrayBuffer());
      status.textContent = "Проверяем пароль…";
      const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
      const key = await crypto.subtle.deriveKey({name:"PBKDF2",salt:bytes.subarray(0,32),iterations:2000000,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["decrypt"]);
      const clear = await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.subarray(32,48)},key,bytes.subarray(48));
      const parsed = new DOMParser().parseFromString(new TextDecoder().decode(clear),"text/html");
      const source = parsed.querySelector("script#reader");
      const script = document.createElement("script");
      script.textContent = source.textContent;
      source.remove();
      document.body.replaceWith(parsed.body);
      document.body.append(script);
      script.remove();
      window.addEventListener("pagehide", () => {document.body.replaceChildren();});
      window.addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
    } catch (e) {
      status.textContent = e.name==="OperationError" ? "Неверный пароль или файл повреждён." : "Не удалось открыть архив. Обновите страницу и попробуйте снова.";
      submit.disabled = false;
      input.focus();
    }
  };
})();
