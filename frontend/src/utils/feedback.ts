import Swal from "sweetalert2";

const toast = Swal.mixin({
  toast: true, position: "top-end", showConfirmButton: false,
  timer: 3000, timerProgressBar: true,
  customClass: { popup: "ledger-toast" }
});
export const notify = {
  success: (message: string) => toast.fire({ icon: "success", title: message }),
  error: (message: string) => toast.fire({ icon: "error", title: message }),
  warning: (message: string) => toast.fire({ icon: "warning", title: message }),
  info: (message: string) => toast.fire({ icon: "info", title: message }),
};
export async function confirmAction(title: string, text: string, confirmButtonText = "Yes, continue") {
  const actionText = `${title} ${confirmButtonText}`.toLowerCase();
  const action = /delete|remove|reverse|reversal/.test(actionText)
    ? "delete"
    : /update|edit|change|mark|status/.test(actionText)
      ? "update"
      : "save";
  const actionColor = action === "delete" ? "#c93636" : action === "update" ? "#2866bd" : "#238052";
  const iconSvg = action === "delete"
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m3 4v5m6-5v5"/></svg>`
    : action === "update"
      ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15zM12.5 6.5l5 5"/></svg>`
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h12l4 4v14H3V3zm3 0v6h8V3M7 21v-8h10v8"/></svg>`;

  const result = await Swal.fire({
    title,
    text,
    iconHtml: iconSvg,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: "Cancel",
    reverseButtons: true,
    focusCancel: true,
    buttonsStyling: false,
    customClass: {
      popup: "ledger-swal",
      title: "ledger-swal-title",
      htmlContainer: "ledger-swal-message",
      icon: `ledger-swal-icon ledger-swal-action-icon ledger-swal-action-icon--${action}`,
      actions: "ledger-swal-actions",
      confirmButton: `ledger-swal-confirm ledger-swal-confirm--${action}`,
      cancelButton: "ledger-swal-cancel",
    },
    didOpen: (popup) => {
      const confirm = popup.querySelector<HTMLButtonElement>(".ledger-swal-confirm");
      if (confirm) confirm.style.setProperty("background-color", actionColor, "important");
    },
  });
  return result.isConfirmed;
}
export async function confirmForm(action: "save" | "update", item: string) {
  return confirmAction(`${action === "save" ? "Save" : "Update"} ${item}?`,
    `Are you sure you want to ${action} this ${item.toLowerCase()}?`,
    action === "save" ? "Yes, save" : "Yes, update");
}
