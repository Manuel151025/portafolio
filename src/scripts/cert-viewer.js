/**
 * cert-viewer.js — Visor de certificados en grande.
 * Responsabilidad única: al tocar la imagen de una certificación, cargar su
 * versión grande en el <dialog> de Formación y abrirlo; cerrarlo con ×,
 * Escape o un clic fuera. Usa el <dialog> nativo (devuelve el foco solo).
 * Los datos llegan del botón: data-cert-src, -title, -ancho, -alto y
 * -verify (enlace de verificación, opcional). Ver CLAUDE.md §4.
 */

const dialog = document.getElementById("cert-dialog");

if (dialog && typeof dialog.showModal === "function") {
  const img = dialog.querySelector(".cert-dialog__img");
  const title = dialog.querySelector(".cert-dialog__title");
  const verify = dialog.querySelector(".cert-dialog__verify");
  const closeBtn = dialog.querySelector(".tech-dialog__close");

  document.querySelectorAll("[data-cert-open]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const data = trigger.dataset;
      img.width = Number(data.certAncho);
      img.height = Number(data.certAlto);
      img.alt = `Certificado: ${data.certTitle}`;
      img.src = data.certSrc;
      title.textContent = data.certTitle;
      verify.hidden = !data.certVerify;
      if (data.certVerify) verify.href = data.certVerify;
      dialog.showModal();
    });
  });

  if (closeBtn) closeBtn.addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}
