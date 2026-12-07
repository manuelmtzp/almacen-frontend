export function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

export function showEmpty(tbody, columns, message) {
    tbody.innerHTML = `<tr><td class="empty" colspan="${columns}">${escapeHtml(message)}</td></tr>`;
}

export function showNotice(message, type = "error") {
    const notice = document.getElementById("notice");
    notice.textContent = message;
    notice.className = `notice ${type}`;
}

export function clearNotice() {
    const notice = document.getElementById("notice");
    notice.textContent = "";
    notice.className = "notice";
}
