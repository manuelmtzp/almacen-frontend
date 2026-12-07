import { create, get, remove, update } from "./api.js";
import { escapeHtml, showEmpty, showNotice } from "./ui.js";

export async function mountClientes() {
    const form = document.getElementById("client-form");
    const idField = document.getElementById("client-id");
    const title = document.getElementById("client-form-title");
    const saveButton = document.getElementById("save-client");
    const cancelButton = document.getElementById("cancel-client-edit");
    const refresh = document.getElementById("refresh-clients");
    const tbody = document.getElementById("clients-table");
    let clients = [];

    function resetForm() {
        form.reset();
        idField.value = "";
        title.textContent = "Nuevo cliente";
        saveButton.textContent = "Guardar cliente";
        cancelButton.hidden = true;
    }

    function renderClients(relations) {
        if (!clients.length) {
            showEmpty(tbody, 8, "No hay clientes registrados.");
            return;
        }
        tbody.innerHTML = clients.map(client => {
            const addresses = relations
                .filter(relation => relation.clienteId === client.id)
                .map(relation => relation.direccionDescripcion)
                .filter(Boolean)
                .join(" | ");
            return `
                <tr>
                    <td>${escapeHtml(client.id)}</td>
                    <td>${escapeHtml(client.nombre)}</td>
                    <td>${escapeHtml(client.aliasName)}</td>
                    <td>${escapeHtml(client.rfc)}</td>
                    <td>${escapeHtml(addresses || "Sin dirección")}</td>
                    <td>${escapeHtml(client.fechaAlta
                        ? new Date(client.fechaAlta).toLocaleDateString("es-MX")
                        : "—")}</td>
                    <td>${client.activo ? "Sí" : "No"}</td>
                    <td class="actions-cell">
                        <button class="button small" type="button" data-edit-client="${escapeHtml(client.id)}">Editar</button>
                        <button class="button small danger" type="button" data-delete-client="${escapeHtml(client.id)}">Eliminar</button>
                    </td>
                </tr>`;
        }).join("");
    }

    async function load() {
        refresh.disabled = true;
        try {
            const [clientData, relations] = await Promise.all([
                get("/clientes"),
                get("/clientes-direcciones")
            ]);
            clients = clientData;
            renderClients(relations);
        } catch (error) {
            showNotice(`No se pudieron cargar los clientes: ${error.message}`);
        } finally {
            refresh.disabled = false;
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        saveButton.disabled = true;
        const id = idField.value;
        const payload = {
            nombre: document.getElementById("client-name").value.trim(),
            aliasName: document.getElementById("client-alias").value.trim(),
            rfc: document.getElementById("client-rfc").value.trim()
        };
        try {
            if (id) await update(`/clientes/${id}`, payload);
            else await create("/clientes", payload);
            showNotice(id ? "Cliente actualizado." : "Cliente creado.", "success");
            resetForm();
            await load();
        } catch (error) {
            showNotice(`No se pudo guardar el cliente: ${error.message}`);
        } finally {
            saveButton.disabled = false;
        }
    });

    tbody.addEventListener("click", event => {
        const button = event.target.closest("[data-edit-client]");
        if (!button) return;
        const client = clients.find(item => String(item.id) === button.dataset.editClient);
        if (!client) {
            showNotice("El cliente seleccionado ya no está en la lista. Actualízala e intenta de nuevo.");
            return;
        }
        idField.value = client.id;
        document.getElementById("client-name").value = client.nombre || "";
        document.getElementById("client-alias").value = client.aliasName || "";
        document.getElementById("client-rfc").value = client.rfc || "";
        title.textContent = `Editar cliente #${client.id}`;
        saveButton.textContent = "Actualizar cliente";
        cancelButton.hidden = false;
        document.getElementById("client-name").focus();
    });

    tbody.addEventListener("click", async event => {
        const button = event.target.closest("[data-delete-client]");
        if (!button) return;
        const client = clients.find(item => String(item.id) === button.dataset.deleteClient);
        if (!client) {
            showNotice("El cliente seleccionado ya no está en la lista. Actualízala e intenta de nuevo.");
            return;
        }
        if (!window.confirm(`¿Eliminar al cliente "${client.nombre}"? Primero debe quedar sin direcciones asociadas.`)) {
            return;
        }
        button.disabled = true;
        try {
            await remove(`/clientes/${client.id}`);
            if (idField.value === String(client.id)) resetForm();
            showNotice("Cliente eliminado.", "success");
            await load();
        } catch (error) {
            showNotice(`No se pudo eliminar el cliente: ${error.message}`);
        } finally {
            button.disabled = false;
        }
    });

    cancelButton.addEventListener("click", resetForm);
    refresh.addEventListener("click", load);
    await load();
}
