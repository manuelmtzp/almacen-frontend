import { useCallback, useEffect, useState } from "react";
import { create, get, remove, update } from "../api.js";

const emptyMovement = {
  productoId: "",
  tipo: "ENTRADA",
  cantidad: "",
  motivo: "",
};

function MovementsPage({ setNotice, canWrite }) {
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [form, setForm] = useState(emptyMovement);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const columnCount = canWrite ? 7 : 6;

  const loadMovements = useCallback(async () => {
    try {
      const [productData, movementData] = await Promise.all([
        get("/productos"),
        get("/movimientos"),
      ]);
      setProducts(productData);
      setMovements(movementData);
      setFilter((currentFilter) =>
        productData.some((product) => String(product.id) === currentFilter)
          ? currentFilter
          : "",
      );
    } catch (error) {
      setNotice({
        message: `No se pudieron cargar los movimientos: ${error.message}`,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [setNotice]);

  useEffect(() => {
    Promise.resolve().then(loadMovements);
  }, [loadMovements]);

  async function refreshMovements() {
    setLoading(true);
    await loadMovements();
  }

  function resetForm() {
    setForm(emptyMovement);
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const payload = {
      productoId: Number(form.productoId),
      tipo: form.tipo,
      cantidad: Number(form.cantidad),
      motivo: form.motivo.trim() || null,
    };
    try {
      if (editingId === null) {
        await create("/movimientos", payload);
      } else {
        await update(`/movimientos/${editingId}`, payload);
      }
      setNotice({
        message:
          editingId === null
            ? "Movimiento registrado; el stock se ajustó automáticamente."
            : "Movimiento actualizado; el stock se ajustó automáticamente.",
        type: "success",
      });
      resetForm();
      await loadMovements();
    } catch (error) {
      setNotice({
        message: `No se pudo guardar el movimiento: ${error.message}`,
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  function editMovement(movement) {
    setEditingId(movement.id);
    setForm({
      productoId: String(movement.productoId),
      tipo: movement.tipo,
      cantidad: movement.cantidad,
      motivo: movement.motivo || "",
    });
  }

  async function deleteMovement(movement) {
    if (
      !window.confirm(
        `¿Eliminar el movimiento #${movement.id}? El stock se revertirá automáticamente.`,
      )
    ) {
      return;
    }
    setDeletingId(movement.id);
    try {
      await remove(`/movimientos/${movement.id}`);
      if (String(editingId) === String(movement.id)) resetForm();
      setNotice({
        message: "Movimiento eliminado; el stock se ajustó automáticamente.",
        type: "success",
      });
      await loadMovements();
    } catch (error) {
      setNotice({
        message: `No se pudo eliminar el movimiento: ${error.message}`,
        type: "error",
      });
    } finally {
      setDeletingId(null);
    }
  }

  const visibleMovements = filter
    ? movements.filter((movement) => String(movement.productoId) === filter)
    : movements;

  return (
    <>
      {canWrite && (
        <section className="card">
          <h2>
            {editingId === null
              ? "Registrar movimiento"
              : `Editar movimiento #${editingId}`}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>
                Producto
                <select
                  disabled={products.length === 0}
                  required
                  value={form.productoId}
                  onChange={(event) =>
                    setForm({ ...form, productoId: event.target.value })
                  }
                >
                  <option value="">Selecciona un producto</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.nombre} ({product.sku})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Tipo
                <select
                  required
                  value={form.tipo}
                  onChange={(event) => setForm({ ...form, tipo: event.target.value })}
                >
                  <option value="ENTRADA">Entrada</option>
                  <option value="SALIDA">Salida</option>
                </select>
              </label>
              <label>
                Cantidad
                <input
                  min="1"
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
                Motivo
                <input
                  maxLength={255}
                  value={form.motivo}
                  onChange={(event) =>
                    setForm({ ...form, motivo: event.target.value })
                  }
                />
              </label>
            </div>
            <p className="muted">
              Al registrar o actualizar un movimiento, el stock se ajusta automáticamente.
            </p>
            <div className="actions">
              <button
                className="button primary"
                disabled={saving || products.length === 0}
                type="submit"
              >
                {saving
                  ? "Guardando…"
                  : editingId === null
                    ? "Guardar movimiento"
                    : "Actualizar movimiento"}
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
        <div className="toolbar movement-toolbar">
          <h2>Movimientos registrados</h2>
          <div className="movement-tools">
            <label>
              Filtrar por producto
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="">Todos los productos</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.nombre} ({product.sku})
                  </option>
                ))}
              </select>
            </label>
            <button
              className="button"
              disabled={loading}
              onClick={refreshMovements}
              type="button"
            >
              Actualizar lista
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Producto</th>
                <th>Tipo</th>
                <th>Cantidad</th>
                <th>Motivo</th>
                {canWrite && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <EmptyRow
                  columns={columnCount}
                  message="Cargando movimientos…"
                />
              ) : visibleMovements.length === 0 ? (
                <EmptyRow
                  columns={columnCount}
                  message="No hay movimientos para mostrar."
                />
              ) : (
                visibleMovements.map((movement) => (
                  <tr key={movement.id}>
                    <td>{movement.id}</td>
                    <td>
                      {movement.fecha
                        ? new Date(movement.fecha).toLocaleString("es-MX")
                        : "—"}
                    </td>
                    <td>
                      {movement.productoNombre}{" "}
                      <span className="muted">({movement.productoSku})</span>
                    </td>
                    <td>
                      <span className={`badge ${movement.tipo}`}>
                        {movement.tipo}
                      </span>
                    </td>
                    <td>{movement.cantidad}</td>
                    <td>{movement.motivo || "—"}</td>
                    {canWrite && (
                      <td className="actions-cell">
                        <button
                          className="button small"
                          onClick={() => editMovement(movement)}
                          type="button"
                        >
                          Editar
                        </button>
                        <button
                          className="button small danger"
                          disabled={deletingId === movement.id}
                          onClick={() => deleteMovement(movement)}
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

export default MovementsPage;
