import { create, get, remove, update } from "./api.js";
import { escapeHtml, showEmpty, showNotice } from "./ui.js";

export async function mountClientes() {
    const form = document.getElementById("client-form");
    const idField = document.getElementById("client-id");
    const title = document.getElementById("client-form-title");
    const saveButton = document.getElementById("save-client");
    const cancelButton = document.getElementById("cancel-client-edit");
    const manageAddressesButton = document.getElementById("manage-client-addresses");
    const addressEditor = document.getElementById("address-editor");
    const addressEditorTitle = document.getElementById("address-editor-title");
    const addressForm = document.getElementById("address-form");
    const addressIdField = document.getElementById("address-id");
    const addressSaveButton = document.getElementById("save-address");
    const addressCancelButton = document.getElementById("cancel-address-edit");
    const addressPrincipal = document.getElementById("address-principal");
    const addressesTable = document.getElementById("addresses-table");
    const refresh = document.getElementById("refresh-clients");
    const tbody = document.getElementById("clients-table");
    let clients = [];
    let addresses = [];
    let currentClientId = null;
    let currentClientName = "";

    function resetAddressForm() {
        addressForm.reset();
        addressIdField.value = "";
        addressSaveButton.textContent = "Guardar dirección";
        addressCancelButton.hidden = true;
    }

    function resetClientForm() {
        form.reset();
        idField.value = "";
        currentClientId = null;
        currentClientName = "";
        title.textContent = "Nuevo cliente";
        saveButton.textContent = "Guardar cliente";
        cancelButton.hidden = true;
        manageAddressesButton.hidden = true;
        addressEditor.hidden = true;
        addresses = [];
        resetAddressForm();
    }

    function renderClients(relations) {
        if (!clients.length) {
            showEmpty(tbody, 8, "No hay clientes registrados.");
            return;
        }
        tbody.innerHTML = clients.map(client => {
            const clientAddresses = relations
                .filter(relation => relation.clienteId === client.id)
                .map(relation =>
                    `${relation.direccionDescripcion} (${relation.principal})`)
                .filter(Boolean)
                .join(" | ");
            return `
                <tr>
                    <td>${escapeHtml(client.id)}</td>
                    <td>${escapeHtml(client.nombre)}</td>
                    <td>${escapeHtml(client.aliasName)}</td>
                    <td>${escapeHtml(client.rfc)}</td>
                    <td>${escapeHtml(clientAddresses || "Sin dirección")}</td>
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

    function renderAddresses() {
        if (!addresses.length) {
            showEmpty(addressesTable, 9, "Este cliente no tiene direcciones.");
            return;
        }
        addressesTable.innerHTML = addresses.map(address => `
            <tr>
                <td>${escapeHtml(address.id)}</td>
                <td>${escapeHtml(address.calle)}</td>
                <td>${escapeHtml(address.numero)}</td>
                <td>${escapeHtml(address.colonia)}</td>
                <td>${escapeHtml(address.ciudad)}</td>
                <td>${escapeHtml(address.estado)}</td>
                <td>${escapeHtml(address.pais)}</td>
                <td>${escapeHtml(address.principal)}</td>
                <td class="actions-cell">
                    <button class="button small" type="button" data-edit-address="${escapeHtml(address.id)}">Editar</button>
                    <button class="button small danger" type="button" data-delete-address="${escapeHtml(address.id)}">Eliminar</button>
                </td>
            </tr>`).join("");
    }

    async function loadAddresses() {
        if (currentClientId === null) return;
        try {
            addresses = await get(`/direcciones/cliente/${currentClientId}`);
            renderAddresses();
        } catch (error) {
            showNotice(`No se pudieron cargar las direcciones: ${error.message}`);
        }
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

    async function refreshAll() {
        await load();
        if (!addressEditor.hidden && currentClientId !== null) {
            await loadAddresses();
        }
    }

    async function openAddressEditor(client) {
        currentClientId = client.id;
        currentClientName = client.nombre;
        addressEditorTitle.textContent = `Direcciones de ${client.nombre}`;
        addressEditor.hidden = false;
        resetAddressForm();
        await loadAddresses();
        addressEditor.scrollIntoView({ behavior: "smooth", block: "start" });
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
            if (id) {
                await update(`/clientes/${id}`, payload);
                currentClientName = payload.nombre;
                if (!addressEditor.hidden) {
                    addressEditorTitle.textContent = `Direcciones de ${currentClientName}`;
                }
            } else {
                await create("/clientes", payload);
            }
            showNotice(id ? "Cliente actualizado." : "Cliente creado.", "success");
            if (!id) resetClientForm();
            await refreshAll();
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
        currentClientId = client.id;
        currentClientName = client.nombre;
        document.getElementById("client-name").value = client.nombre || "";
        document.getElementById("client-alias").value = client.aliasName || "";
        document.getElementById("client-rfc").value = client.rfc || "";
        title.textContent = `Editar cliente #${client.id}`;
        saveButton.textContent = "Actualizar cliente";
        cancelButton.hidden = false;
        manageAddressesButton.hidden = false;
        addressEditor.hidden = true;
        resetAddressForm();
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
            if (idField.value === String(client.id)) resetClientForm();
            showNotice("Cliente eliminado.", "success");
            await refreshAll();
        } catch (error) {
            showNotice(`No se pudo eliminar el cliente: ${error.message}`);
        } finally {
            button.disabled = false;
        }
    });

    manageAddressesButton.addEventListener("click", async () => {
        const client = clients.find(item => item.id === currentClientId);
        if (!client) {
            showNotice("Actualiza la lista de clientes antes de editar sus direcciones.");
            return;
        }
        await openAddressEditor(client);
    });

    addressForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (currentClientId === null) {
            showNotice("Selecciona primero un cliente.");
            return;
        }
        addressSaveButton.disabled = true;
        const id = addressIdField.value;
        const payload = {
            clienteId: Number(currentClientId),
            calle: document.getElementById("address-street").value.trim(),
            numero: document.getElementById("address-number").value.trim(),
            colonia: document.getElementById("address-neighborhood").value.trim(),
            ciudad: document.getElementById("address-city").value.trim(),
            estado: document.getElementById("address-state").value.trim(),
            pais: document.getElementById("address-country").value.trim(),
            principal: addressPrincipal.value.trim().toUpperCase()
        };
        try {
            if (id) await update(`/direcciones/${id}`, payload);
            else await create("/direcciones", payload);
            showNotice(id ? "Dirección actualizada." : "Dirección creada.", "success");
            resetAddressForm();
            await refreshAll();
        } catch (error) {
            showNotice(`No se pudo guardar la dirección: ${error.message}`);
        } finally {
            addressSaveButton.disabled = false;
        }
    });

    addressesTable.addEventListener("click", event => {
        const button = event.target.closest("[data-edit-address]");
        if (!button) return;
        const address = addresses.find(item => String(item.id) === button.dataset.editAddress);
        if (!address) {
            showNotice("La dirección seleccionada ya no está en la lista. Actualízala e intenta de nuevo.");
            return;
        }
        addressIdField.value = address.id;
        document.getElementById("address-street").value = address.calle || "";
        document.getElementById("address-number").value = address.numero || "";
        document.getElementById("address-neighborhood").value = address.colonia || "";
        document.getElementById("address-city").value = address.ciudad || "";
        document.getElementById("address-state").value = address.estado || "";
        document.getElementById("address-country").value = address.pais || "";
        addressPrincipal.value = address.principal || "";
        addressSaveButton.textContent = "Actualizar dirección";
        addressCancelButton.hidden = false;
        document.getElementById("address-street").focus();
    });

    addressesTable.addEventListener("click", async event => {
        const button = event.target.closest("[data-delete-address]");
        if (!button) return;
        const address = addresses.find(item => String(item.id) === button.dataset.deleteAddress);
        if (!address) {
            showNotice("La dirección seleccionada ya no está en la lista. Actualízala e intenta de nuevo.");
            return;
        }
        if (!window.confirm(`¿Eliminar la dirección "${address.calle} ${address.numero}"?`)) return;
        button.disabled = true;
        try {
            await remove(`/direcciones/${address.id}`);
            if (addressIdField.value === String(address.id)) resetAddressForm();
            showNotice("Dirección eliminada.", "success");
            await refreshAll();
        } catch (error) {
            showNotice(`No se pudo eliminar la dirección: ${error.message}`);
        } finally {
            button.disabled = false;
        }
    });

    addressPrincipal.addEventListener("input", () => {
        addressPrincipal.value = addressPrincipal.value.slice(0, 1).toUpperCase();
    });
    cancelButton.addEventListener("click", resetClientForm);
    addressCancelButton.addEventListener("click", resetAddressForm);
    refresh.addEventListener("click", refreshAll);
    await load();
}
