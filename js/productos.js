import { create, get, remove, update } from "./api.js";
import { escapeHtml, showEmpty, showNotice } from "./ui.js";

export async function mountProductos() {
    const form = document.getElementById("product-form");
    const idField = document.getElementById("product-id");
    const title = document.getElementById("product-form-title");
    const saveButton = document.getElementById("save-product");
    const cancelButton = document.getElementById("cancel-product-edit");
    const refresh = document.getElementById("refresh-products");
    const tbody = document.getElementById("products-table");
    let products = [];

    function resetForm() {
        form.reset();
        idField.value = "";
        title.textContent = "Nuevo producto";
        saveButton.textContent = "Guardar producto";
        cancelButton.hidden = true;
    }

    function renderProducts() {
        if (!products.length) {
            showEmpty(tbody, 7, "No hay productos registrados.");
            return;
        }
        tbody.innerHTML = products.map(product => `
            <tr>
                <td>${escapeHtml(product.id)}</td>
                <td>${escapeHtml(product.nombre)}</td>
                <td>${escapeHtml(product.sku)}</td>
                <td>${escapeHtml(product.categoria || "—")}</td>
                <td>${escapeHtml(product.cantidad)}</td>
                <td>${escapeHtml(product.ubicacion || "—")}</td>
                <td class="actions-cell">
                    <button class="button small" type="button" data-edit-product="${escapeHtml(product.id)}">Editar</button>
                    <button class="button small danger" type="button" data-delete-product="${escapeHtml(product.id)}">Eliminar</button>
                </td>
            </tr>`).join("");
    }

    async function load() {
        refresh.disabled = true;
        try {
            products = await get("/productos");
            renderProducts();
        } catch (error) {
            showNotice(`No se pudieron cargar los productos: ${error.message}`);
        } finally {
            refresh.disabled = false;
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        saveButton.disabled = true;
        const id = idField.value;
        const payload = {
            nombre: document.getElementById("product-name").value.trim(),
            sku: document.getElementById("product-sku").value.trim(),
            categoria: document.getElementById("product-category").value.trim() || null,
            cantidad: Number(document.getElementById("product-quantity").value),
            ubicacion: document.getElementById("product-location").value.trim() || null
        };
        try {
            if (id) await update(`/productos/${id}`, payload);
            else await create("/productos", payload);
            showNotice(id ? "Producto actualizado." : "Producto creado.", "success");
            resetForm();
            await load();
        } catch (error) {
            showNotice(`No se pudo guardar el producto: ${error.message}`);
        } finally {
            saveButton.disabled = false;
        }
    });

    tbody.addEventListener("click", event => {
        const button = event.target.closest("[data-edit-product]");
        if (!button) return;
        const product = products.find(item => String(item.id) === button.dataset.editProduct);
        if (!product) {
            showNotice("El producto seleccionado ya no está en la lista. Actualízala e intenta de nuevo.");
            return;
        }
        idField.value = product.id;
        document.getElementById("product-name").value = product.nombre || "";
        document.getElementById("product-sku").value = product.sku || "";
        document.getElementById("product-category").value = product.categoria || "";
        document.getElementById("product-quantity").value = product.cantidad;
        document.getElementById("product-location").value = product.ubicacion || "";
        title.textContent = `Editar producto #${product.id}`;
        saveButton.textContent = "Actualizar producto";
        cancelButton.hidden = false;
        document.getElementById("product-name").focus();
    });

    tbody.addEventListener("click", async event => {
        const button = event.target.closest("[data-delete-product]");
        if (!button) return;
        const product = products.find(item => String(item.id) === button.dataset.deleteProduct);
        if (!product) {
            showNotice("El producto seleccionado ya no está en la lista. Actualízala e intenta de nuevo.");
            return;
        }
        if (!window.confirm(`¿Eliminar el producto "${product.nombre}"? Si tiene movimientos asociados, la API puede impedirlo.`)) {
            return;
        }
        button.disabled = true;
        try {
            await remove(`/productos/${product.id}`);
            if (idField.value === String(product.id)) resetForm();
            showNotice("Producto eliminado.", "success");
            await load();
        } catch (error) {
            showNotice(`No se pudo eliminar el producto: ${error.message}`);
        } finally {
            button.disabled = false;
        }
    });

    cancelButton.addEventListener("click", resetForm);
    refresh.addEventListener("click", load);
    await load();
}
