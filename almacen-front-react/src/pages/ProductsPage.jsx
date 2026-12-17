import { useCallback, useEffect, useState } from "react";
import { create, get, remove, update } from "../api.js";

const emptyProduct = {
  nombre: "",
  sku: "",
  categoria: "",
  cantidad: "",
  ubicacion: "",
};

function ProductsPage({ setNotice, canWrite }) {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyProduct);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const columnCount = canWrite ? 7 : 6;

  const loadProducts = useCallback(async () => {
    try {
      setProducts(await get("/productos"));
    } catch (error) {
      setNotice({
        message: `No se pudieron cargar los productos: ${error.message}`,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [setNotice]);

  useEffect(() => {
    Promise.resolve().then(loadProducts);
  }, [loadProducts]);

  async function refreshProducts() {
    setLoading(true);
    await loadProducts();
  }

  function resetForm() {
    setForm(emptyProduct);
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const payload = {
      nombre: form.nombre.trim(),
      sku: form.sku.trim(),
      categoria: form.categoria.trim() || null,
      cantidad: Number(form.cantidad),
      ubicacion: form.ubicacion.trim() || null,
    };
    try {
      if (editingId === null) {
        await create("/productos", payload);
      } else {
        await update(`/productos/${editingId}`, payload);
      }
      setNotice({
        message: editingId === null ? "Producto creado." : "Producto actualizado.",
        type: "success",
      });
      resetForm();
      await loadProducts();
    } catch (error) {
      setNotice({
        message: `No se pudo guardar el producto: ${error.message}`,
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  function editProduct(product) {
    setEditingId(product.id);
    setForm({
      nombre: product.nombre || "",
      sku: product.sku || "",
      categoria: product.categoria || "",
      cantidad: product.cantidad,
      ubicacion: product.ubicacion || "",
    });
  }

  async function deleteProduct(product) {
    if (
      !window.confirm(
        `¿Eliminar el producto "${product.nombre}"? Si tiene movimientos asociados, la API puede impedirlo.`,
      )
    ) {
      return;
    }
    setDeletingId(product.id);
    try {
      await remove(`/productos/${product.id}`);
      if (String(editingId) === String(product.id)) resetForm();
      setNotice({ message: "Producto eliminado.", type: "success" });
      await loadProducts();
    } catch (error) {
      setNotice({
        message: `No se pudo eliminar el producto: ${error.message}`,
        type: "error",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      {canWrite && (
        <section className="card">
          <h2>{editingId === null ? "Nuevo producto" : `Editar producto #${editingId}`}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>
                Nombre
                <input
                  maxLength={200}
                  required
                  value={form.nombre}
                  onChange={(event) =>
                    setForm({ ...form, nombre: event.target.value })
                  }
                />
              </label>
              <label>
                SKU
                <input
                  maxLength={50}
                  required
                  value={form.sku}
                  onChange={(event) => setForm({ ...form, sku: event.target.value })}
                />
              </label>
              <label>
                Categoría
                <input
                  maxLength={100}
                  value={form.categoria}
                  onChange={(event) =>
                    setForm({ ...form, categoria: event.target.value })
                  }
                />
              </label>
              <label>
                Cantidad inicial
                <input
                  min="0"
                  required
                  step="1"
                  type="number"
                  value={form.cantidad}
                  onChange={(event) =>
                    setForm({ ...form, cantidad: event.target.value })
                  }
                />
              </label>
              <label>
                Ubicación
                <input
                  maxLength={50}
                  value={form.ubicacion}
                  onChange={(event) =>
                    setForm({ ...form, ubicacion: event.target.value })
                  }
                />
              </label>
            </div>
            <div className="actions">
              <button className="button primary" disabled={saving} type="submit">
                {saving
                  ? "Guardando…"
                  : editingId === null
                    ? "Guardar producto"
                    : "Actualizar producto"}
              </button>
              {editingId !== null && (
                <button className="button" onClick={resetForm} type="button">
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <div className="toolbar">
          <h2>Productos registrados</h2>
          <button
            className="button"
            disabled={loading}
            onClick={refreshProducts}
            type="button"
          >
            Actualizar lista
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Producto</th>
                <th>SKU</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Ubicación</th>
                {canWrite && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <EmptyRow columns={columnCount} message="Cargando productos…" />
              ) : products.length === 0 ? (
                <EmptyRow
                  columns={columnCount}
                  message="No hay productos registrados."
                />
              ) : (
                products.map((product) => (
                  <tr key={product.id}>
                    <td>{product.id}</td>
                    <td>{product.nombre}</td>
                    <td>{product.sku}</td>
                    <td>{product.categoria || "—"}</td>
                    <td>{product.cantidad}</td>
                    <td>{product.ubicacion || "—"}</td>
                    {canWrite && (
                      <td className="actions-cell">
                        <button
                          className="button small"
                          onClick={() => editProduct(product)}
                          type="button"
                        >
                          Editar
                        </button>
                        <button
                          className="button small danger"
                          disabled={deletingId === product.id}
                          onClick={() => deleteProduct(product)}
                          type="button"
                        >
                          Eliminar
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function EmptyRow({ columns, message }) {
  return (
    <tr>
      <td className="empty" colSpan={columns}>
        {message}
      </td>
    </tr>
  );
}

export default ProductsPage;
