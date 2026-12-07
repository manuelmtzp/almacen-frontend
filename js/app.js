import { restoreSession, login, logout } from "./auth.js";
import { ApiError } from "./api.js";
import { clearNotice, showNotice } from "./ui.js";

const pageContent = document.getElementById("page-content");
const dataMenu = document.getElementById("data-menu");
const loginLink = document.getElementById("login-link");
const logoutButton = document.getElementById("logout-button");
const currentUserLabel = document.getElementById("current-user");
const views = {
    productos: { file: "productos.html", module: "./productos.js", mount: "mountProductos" },
    clientes: { file: "clientes.html", module: "./clientes.js", mount: "mountClientes" },
    movimientos: { file: "movimientos.html", module: "./movimientos.js", mount: "mountMovimientos" },
    login: { file: "login.html" }
};

let currentUser = null;
let viewSequence = 0;

function renderAccountMenu() {
    const authenticated = currentUser !== null;
    dataMenu.hidden = !authenticated;
    loginLink.hidden = authenticated;
    logoutButton.hidden = !authenticated;
    currentUserLabel.hidden = !authenticated;
    currentUserLabel.textContent = authenticated
        ? `${currentUser.nombre} (${currentUser.username})`
        : "";
}

function setCurrentView(view) {
    for (const link of dataMenu.querySelectorAll("[data-view]")) {
        if (link.dataset.view === view) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    }
}

async function renderView(requestedView) {
    const view = currentUser && views[requestedView] && requestedView !== "login"
        ? requestedView
        : currentUser ? "productos" : "login";
    const sequence = ++viewSequence;
    clearNotice();

    try {
        const response = await fetch(`pages/${views[view].file}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`No se pudo cargar la pantalla (${response.status}).`);
        const markup = await response.text();
        if (sequence !== viewSequence) return;
        pageContent.innerHTML = markup;
        setCurrentView(view);
        history.replaceState(null, "", `#${view}`);

        if (view === "login") {
            bindLoginForm();
            return;
        }
        const module = await import(views[view].module);
        if (sequence === viewSequence) await module[views[view].mount]();
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
            currentUser = null;
            renderAccountMenu();
            await renderView("login");
            return;
        }
        showNotice(error.message);
    }
}

function bindLoginForm() {
    const form = document.getElementById("login-form");
    const errorElement = document.getElementById("login-error");
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        errorElement.hidden = true;
        errorElement.textContent = "";
        try {
            currentUser = await login(
                document.getElementById("login-username").value.trim(),
                document.getElementById("login-password").value
            );
            renderAccountMenu();
            await renderView("productos");
        } catch (error) {
            errorElement.textContent = error.message;
            errorElement.hidden = false;
        } finally {
            submitButton.disabled = false;
        }
    });
}

dataMenu.addEventListener("click", event => {
    const link = event.target.closest("[data-view]");
    if (!link) return;
    event.preventDefault();
    location.hash = link.dataset.view;
    renderView(link.dataset.view);
});

loginLink.addEventListener("click", event => {
    event.preventDefault();
    location.hash = "login";
    renderView("login");
});

logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    try {
        await logout();
        currentUser = null;
        renderAccountMenu();
        await renderView("login");
    } catch (error) {
        showNotice(`No se pudo cerrar la sesión: ${error.message}`);
    } finally {
        logoutButton.disabled = false;
    }
});

window.addEventListener("auth:expired", () => {
    if (!currentUser) return;
    currentUser = null;
    renderAccountMenu();
    pageContent.replaceChildren();
    renderView("login").then(() => showNotice("La sesión expiró. Inicia sesión nuevamente."));
});

window.addEventListener("hashchange", () => {
    const requestedView = location.hash.slice(1);
    renderView(views[requestedView] ? requestedView : currentUser ? "productos" : "login");
});

async function start() {
    renderAccountMenu();
    try {
        currentUser = await restoreSession();
        renderAccountMenu();
        const requestedView = location.hash.slice(1);
        await renderView(views[requestedView] ? requestedView : currentUser ? "productos" : "login");
    } catch (error) {
        showNotice(`No se pudo comprobar la sesión: ${error.message}`);
        await renderView("login");
    }
}

start();
