import { create, get, remove, update } from "./api.js";
import { escapeHtml, showEmpty, showNotice } from "./ui.js";

export async function mountMovimientos() {
    const form = document.getElementById("movement-form");
    const idField = document.getElementById("movement-id");
    const title = document.getElementById("movement-form-title");
    const saveButton = document.getElementById("save-movement");
    const cancelButton = document.getElementById("cancel-movement-edit");
    const productSelect = document.getElementById("movement-product");
    const filter = document.getElementById("movement-filter");
    const refresh = document.getElementById("refresh-movements");
    const tbody = document.getElementById("movements-table");
    let movements = [];

    function resetForm() {
        form.reset();
        idField.value = "";
        title.textContent = "Registrar movimiento";
        saveButton.textContent = "Guardar movimiento";
        cancelButton.hidden = true;
    }

    function renderMovements() {
        const productId = filter.value;
        const filtered = productId
            ? movements.filter(item => String(item.productoId) === productId)
            : movements;
        if (!filtered.length) {
            showEmpty(tbody, 7, "No hay movimientos para mostrar.");
            return;
        }
        tbody.innerHTML = filtered.map(movement => `
            <tr>
                <td>${escapeHtml(movement.id)}</td>
                <td>${escapeHtml(movement.fecha
                    ? new Date(movement.fecha).toLocaleString("es-MX")
                    : "—")}</td>
                <td>${escapeHtml(movement.productoNombre)}
                    <span class="muted">(${escapeHtml(movement.productoSku)})</span></td>
                <td><span class="badge ${escapeHtml(movement.tipo)}">${escapeHtml(movement.tipo)}</span></td>
                <td>${escapeHtml(movement.cantidad)}</td>
                <td>${escapeHtml(movement.motivo || "—")}</td>
                <td class="actions-cell">
                    <button class="button small" type="button" data-edit-movement="${escapeHtml(movement.id)}">Editar</button>
                    <button class="button small danger" type="button" data-delete-movement="${escapeHtml(movement.id)}">Eliminar</button>
                </td>
            </tr>`).join("");
    }

    function populateProducts(products) {
        const options = products.map(product =>
            `<option value="${escapeHtml(product.id)}">${escapeHtml(product.nombre)} (${escapeHtml(product.sku)})</option>`
        ).join("");
        productSelect.innerHTML = `<option value="">Selecciona un producto</option>${options}`;
        filter.innerHTML = `<option value="">Todos los productos</option>${options}`;
        productSelect.disabled = products.length === 0;
        saveButton.disabled = products.length === 0;
    }

    async function load() {
        refresh.disabled = true;
        try {
            const selectedFilter = filter.value;
            const [products, data] = await Promise.all([
                get("/productos"),
                get("/movimientos")
            ]);
            movements = data;
            populateProducts(products);
            if (products.some(product => String(product.id) === selectedFilter)) {
                filter.value = selectedFilter;
            }
            renderMovements();
        } catch (error) {
            showNotice(`No se pudieron cargar los movimientos: ${error.message}`);
        } finally {
            refresh.disabled = false;
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        saveButton.disabled = true;
        const id = idField.value;
        const payload = {
            productoId: Number(productSelect.value),
            tipo: document.getElementById("movement-type").value,
            cantidad: Number(document.getElementById("movement-quantity").value),
            motivo: document.getElementById("movement-reason").value.trim() || null
        };
        try {
            if (id) await update(`/movimientos/${id}`, payload);
            else await create("/movimientos", payload);
            showNotice(id
                ? "Movimiento actualizado; el stock se ajustó automáticamente."
                : "Movimiento registrado; el stock se ajustó automáticamente.", "success");
            resetForm();
            await load();
        } catch (error) {
            showNotice(`No se pudo guardar el movimiento: ${error.message}`);
        } finally {
            saveButton.disabled = productSelect.disabled;
        }
    });

    tbody.addEventListener("click", event => {
        const button = event.target.closest("[data-edit-movement]");
        if (!button) return;
        const movement = movements.find(item => String(item.id) === button.dataset.editMovement);
        if (!movement) {
            showNotice("El movimiento seleccionado ya no está en la lista. Actualízala e intenta de nuevo.");
            return;
        }
        idField.value = movement.id;
        productSelect.value = String(movement.productoId);
        document.getElementById("movement-type").value = movement.tipo;
        document.getElementById("movement-quantity").value = movement.cantidad;
        document.getElementById("movement-reason").value = movement.motivo || "";
        title.textContent = `Editar movimiento #${movement.id}`;
        saveButton.textContent = "Actualizar movimiento";
        cancelButton.hidden = false;
        document.getElementById("movement-product").focus();
    });

    tbody.addEventListener("click", async event => {
        const button = event.target.closest("[data-delete-movement]");
        if (!button) return;
        const movement = movements.find(item => String(item.id) === button.dataset.deleteMovement);
        if (!movement) {
            showNotice("El movimiento seleccionado ya no está en la lista. Actualízala e intenta de nuevo.");
            return;
        }
        if (!window.confirm(`¿Eliminar el movimiento #${movement.id}? El stock se revertirá automáticamente.`)) {
            return;
        }
        button.disabled = true;
        try {
            await remove(`/movimientos/${movement.id}`);
            if (idField.value === String(movement.id)) resetForm();
            showNotice("Movimiento eliminado; el stock se ajustó automáticamente.", "success");
            await load();
        } catch (error) {
            showNotice(`No se pudo eliminar el movimiento: ${error.message}`);
        } finally {
            button.disabled = false;
        }
    });

    filter.addEventListener("change", renderMovements);
    cancelButton.addEventListener("click", resetForm);
    refresh.addEventListener("click", load);
    await load();
}
